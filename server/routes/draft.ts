import type { Express, Request, Response } from "express";
import { storage } from "../storage";
import { insertDraftSchema, type DraftPick, type DraftTeam } from "@shared/schema";
import { assignTeamStrategy, makeStrategicPick } from "../lib/aiDraftStrategies";
import { getSnakeTeamIndex, generateRoomCode, TOTAL_PICKS } from "../lib/draftUtils";
import { 
  calculateDraftGrade, 
  analyzeTeamStacks, 
  detectAllBadges,
  findBestPicks,
  findQuestionablePicks,
  calculateRosterConstruction,
  generateImprovementAreas,
  generateMissedOpportunities
} from "../lib/draftAnalysis";
import { z } from "zod";

export function registerDraftRoutes(app: Express) {
  // Get completed drafts for user
  app.get("/api/drafts/completed", async (req: Request, res: Response) => {
    try {
      const userId = req.query.userId as string || 'user';
      const userDrafts = await storage.getDraftsByUserId(userId);
      
      // Filter for actual completed drafts with substantial picks
      const completedDrafts = userDrafts.filter(draft => 
        draft.status === 'completed' && 
        Array.isArray(draft.picks) && 
        draft.picks.length >= 10 // Minimum 10 picks to be considered valid
      );
      
      const draftsWithDetails = completedDrafts.map(draft => {
        const allPicks = draft.picks || [];
        const userTeam = (draft.teams as any[])?.find(t => t.isUser);
        const userPicks = userTeam ? allPicks.filter((p: any) => p.team === userTeam.id) : [];
        
        return {
          id: draft.id,
          sessionId: draft.sessionId,
          grade: draft.grade || 'N/A',
          completedAt: draft.completedAt || draft.createdAt,
          draftPosition: draft.draftPosition,
          totalPicks: allPicks.length,
          isGuided: draft.isGuided,
          userPicks: userPicks.map((pick: any) => ({
            playerName: pick.playerName,
            position: pick.position,
            team: pick.playerTeam,
            round: pick.round,
            pick: pick.pick,
            adp: 0 // Would need to join with players table for actual ADP
          }))
        };
      });
      
      res.json(draftsWithDetails);
    } catch (error) {
      console.error("Error fetching completed drafts:", error);
      res.status(500).json({ error: "Failed to fetch completed drafts" });
    }
  });

  // Start a new draft
  app.post("/api/draft/start", async (req: Request, res: Response) => {
    try {
      const { draftPosition, userId = 'user', strategies = [], teamStacks = [], w17Matchups = [], draftcasterToken } = req.body;
      
      if (!draftPosition || draftPosition < 1 || draftPosition > 12) {
        return res.status(400).json({ error: "Invalid draft position. Must be 1-12." });
      }

      const roomCode = generateRoomCode();
      
      // Create teams with AI strategies
      const teams: DraftTeam[] = [];
      for (let i = 1; i <= 12; i++) {
        const isUser = i === draftPosition;
        teams.push({
          id: i,
          name: isUser ? "Your Team" : `Team ${i}`,
          isUser,
          userId: isUser ? userId : undefined,
          picks: [],
          strategy: isUser ? 'User' : assignTeamStrategy(i, draftPosition),
          draftPosition: i
        });
      }

      const draftRoom = await storage.createDraftRoom({
        roomCode,
        userId,
        draftPosition,
        teams: [...teams],
        picks: [],
        status: 'active'
      });

      console.log(`🎯 New draft created: ${roomCode} (Position ${draftPosition})`);
      res.json({ 
        sessionId: roomCode, // Frontend expects sessionId
        roomCode, 
        draftPosition, 
        teams,
        userTeamIndex: teams.findIndex(t => t.isUser),
        status: 'active',
        allPicks: []
      });
    } catch (error) {
      console.error("Error starting draft:", error);
      res.status(500).json({ error: "Failed to start draft" });
    }
  });

  // Get draft room details
  app.get("/api/draft/rooms/:roomCode", async (req: Request, res: Response) => {
    try {
      const { roomCode } = req.params;
      const room = await storage.getDraftRoomByCode(roomCode);
      
      if (!room) {
        return res.status(404).json({ error: "Draft room not found" });
      }

      // Calculate current pick information
      const totalPicks = room.picks?.length || 0;
      const currentPickNumber = totalPicks + 1;
      const isComplete = totalPicks >= TOTAL_PICKS;
      
      let currentTeam = null;
      if (!isComplete) {
        const currentTeamId = getSnakeTeamIndex(currentPickNumber, 12);
        currentTeam = currentTeamId;
      }

      res.json({
        ...room,
        currentPick: currentPickNumber,
        currentTeam,
        isComplete,
        totalPicks: TOTAL_PICKS
      });
    } catch (error) {
      console.error("Error fetching draft room:", error);
      res.status(500).json({ error: "Failed to fetch draft room" });
    }
  });

  // Make a draft pick
  app.post("/api/draft/pick", async (req: Request, res: Response) => {
    try {
      const { roomCode, playerId, userId } = req.body;
      
      if (!roomCode || !playerId || !userId) {
        return res.status(400).json({ error: "Missing required fields: roomCode, playerId, userId" });
      }

      const room = await storage.getDraftRoomByCode(roomCode);
      const player = await storage.getPlayerById(playerId);
      
      if (!room) {
        return res.status(404).json({ error: "Draft room not found" });
      }
      
      if (!player) {
        return res.status(404).json({ error: "Player not found" });
      }

      // Prevent duplicate player picks
      const draftedIds = new Set(room.picks.map((p: any) => p.playerId));
      if (draftedIds.has(player.id)) {
        return res.status(400).json({ error: "Player already drafted" });
      }

      // Enforce correct team (snake logic)
      const pickNumber = room.picks.length + 1;
      const currentTeamNumber = getSnakeTeamIndex(pickNumber, 12);
      
      // Verify it's actually this user's turn
      const userTeam = room.teams.find((t: any) => t.isUser && t.userId === userId);
      if (!userTeam || currentTeamNumber !== userTeam.id) {
        return res.status(400).json({ error: "Not your turn to pick" });
      }
      
      const pick = {
        round: Math.ceil(pickNumber / 12),
        pick: pickNumber,
        team: currentTeamNumber,
        playerId: player.id,
        playerName: player.name,
        position: player.position,
        playerTeam: player.team,
        timestamp: new Date().toISOString()
      };
      
      const updatedPicks = [...room.picks, pick];
      const status = updatedPicks.length >= TOTAL_PICKS ? 'completed' : 'active';

      await storage.updateDraftRoom(room.id, {
        picks: updatedPicks,
        status,
      });

      console.log(`🎯 Pick ${pick.pick}: ${player.name} → Team ${pick.team}`);
      
      // Trigger AI auto-picks if it's not the user's turn next
      if (status === 'active') {
        const nextPickNumber = updatedPicks.length + 1;
        const nextTeamNumber = getSnakeTeamIndex(nextPickNumber, 12);
        const nextTeam = room.teams.find((t: any) => t.id === nextTeamNumber);
        
        console.log(`🔍 Next pick ${nextPickNumber}: Team ${nextTeamNumber}, isUser: ${nextTeam?.isUser}`);
        
        if (nextTeam && !nextTeam.isUser) {
          // Start AI auto-picking chain
          console.log(`🤖 Starting AI auto-pick chain for room ${roomCode}`);
          setTimeout(() => triggerAIAutoPick(roomCode), 500);
        }
      }
      
      res.json({ success: true, pick });
    } catch (error) {
      console.error("Error making draft pick:", error);
      res.status(500).json({ error: "Failed to make draft pick" });
    }
  });

  // Test endpoint to manually trigger AI auto-pick
  app.post("/api/draft/trigger-ai", async (req: Request, res: Response) => {
    try {
      const { roomCode } = req.body;
      if (!roomCode) {
        return res.status(400).json({ error: "Room code required" });
      }
      
      console.log(`🔧 Manually triggering AI auto-pick for room: ${roomCode}`);
      triggerAIAutoPick(roomCode);
      res.json({ success: true, message: "AI auto-pick triggered" });
    } catch (error) {
      console.error("Error triggering AI:", error);
      res.status(500).json({ error: "Failed to trigger AI" });
    }
  });

  // Save completed draft
  app.post("/api/draft/save", async (req: Request, res: Response) => {
    try {
      const { sessionId, userId, draftData, grade, isGuided, draftcasterToken } = req.body;
      
      if (!sessionId || !userId || !draftData) {
        return res.status(400).json({ error: "Missing required fields: sessionId, userId, draftData" });
      }

      const draft = {
        sessionId,
        userId,
        draftPosition: draftData.draftPosition || 1,
        picks: Array.isArray(draftData.picks) ? [...draftData.picks] : [],
        teams: Array.isArray(draftData.teams) ? [...draftData.teams] : [],
        strategies: Array.isArray(draftData.strategies) ? [...draftData.strategies] : [],
        teamStacks: Array.isArray(draftData.teamStacks) ? [...draftData.teamStacks] : [],
        matchupStacks: Array.isArray(draftData.matchupStacks) ? [...draftData.matchupStacks] : [],
        grade: grade || null,
        status: "completed",
        isGuided: isGuided || false,
        draftcasterToken: draftcasterToken || null,
        currentRound: draftData.currentRound || 20,
        currentPick: draftData.currentPick || 240,
        currentTeam: draftData.currentTeam || 12,
        timeRemaining: 0,
        completedAt: new Date()
      };

      const savedDraft = await storage.createDraft(draft);
      console.log(`💾 Draft saved: ${sessionId} with grade ${grade}`);

      res.json({ success: true, draftId: savedDraft.id, message: "Draft saved successfully" });
    } catch (error) {
      console.error("Error saving draft:", error);
      res.status(500).json({ error: "Failed to save draft" });
    }
  });

  // Get draft summary
  app.get("/api/draft/summary/:sessionId", async (req: Request, res: Response) => {
    try {
      const { sessionId } = req.params;
      
      const room = await storage.getDraftRoomByCode(sessionId);
      if (!room) {
        return res.status(404).json({ error: "Draft room not found" });
      }

      const userTeam = room.teams.find((t: any) => t.isUser);
      if (!userTeam) {
        return res.status(404).json({ error: "User team not found" });
      }

      const userPicks = room.picks.filter((p: any) => p.team === userTeam.id);
      
      // Calculate grade and analysis
      const gradeData = calculateDraftGrade(userPicks, await storage.getAllPlayers());
      const stackAnalysis = analyzeTeamStacks(userPicks, new Map((await storage.getAllPlayers()).map(p => [p.name, p])));
      const badges = detectAllBadges(userPicks, new Map((await storage.getAllPlayers()).map(p => [p.name, p])));
      const bestPicks = findBestPicks(userPicks, new Map((await storage.getAllPlayers()).map(p => [p.name, p])));
      const questionablePicks = findQuestionablePicks(userPicks, new Map((await storage.getAllPlayers()).map(p => [p.name, p])));
      const rosterConstruction = calculateRosterConstruction(userPicks);
      const improvementAreas = generateImprovementAreas(gradeData, rosterConstruction, stackAnalysis, userPicks);
      const missedOpportunities = generateMissedOpportunities(userPicks, room.picks, new Map((await storage.getAllPlayers()).map(p => [p.name, p])));
      
      res.json({
        sessionId,
        draftPosition: userTeam.draftPosition || userTeam.id,
        userPicks,
        teamStacks: stackAnalysis,
        badges,
        gradeData,
        bestPicks,
        questionablePicks,
        rosterConstruction,
        improvementAreas,
        missedOpportunities,
        totalPicks: userPicks.length
      });
    } catch (error) {
      console.error("Error fetching draft summary:", error);
      res.status(500).json({ error: "Failed to fetch draft summary" });
    }
  });

  // Exit/delete draft
  app.post("/api/draft/exit", async (req: Request, res: Response) => {
    try {
      const { sessionId } = req.body;
      
      if (!sessionId) {
        return res.status(400).json({ error: "Session ID required" });
      }

      // Find and delete the draft room
      const room = await storage.getDraftRoomByCode(sessionId);
      if (room) {
        await storage.deleteDraftRoom(room.id);
        console.log(`🗑️ Draft room deleted: ${sessionId}`);
      }

      res.json({ success: true, message: "Draft exited successfully" });
    } catch (error) {
      console.error("Error exiting draft:", error);
      res.status(500).json({ error: "Failed to exit draft" });
    }
  });
}

// AI auto-pick function for REST API
async function triggerAIAutoPick(roomCode: string) {
  try {
    const room = await storage.getDraftRoomByCode(roomCode);
    if (!room || room.picks.length >= TOTAL_PICKS) return;

    const pickNumber = room.picks.length + 1;
    const currentTeamNumber = getSnakeTeamIndex(pickNumber, 12);
    const currentTeam = room.teams.find((t: any) => t.id === currentTeamNumber);
    
    if (!currentTeam || currentTeam.isUser) return;

    // Get available players
    const allPlayers = await storage.getAllPlayers();
    const draftedIds = new Set(room.picks.map((p: any) => p.playerId));
    const availablePlayers = allPlayers.filter(p => !draftedIds.has(p.id));

    if (availablePlayers.length === 0) return;

    // Get current roster for this team
    const currentRoster = room.picks
      .filter((p: any) => p.team === currentTeamNumber)
      .map((p: any) => {
        const player = allPlayers.find(pl => pl.id === p.playerId);
        return player || { id: p.playerId, name: p.playerName, position: p.position };
      });

    // Make strategic pick
    const selectedPlayer = makeStrategicPick(
      currentTeamNumber,
      1, // draftPosition (not used in current logic)
      pickNumber,
      Math.ceil(pickNumber / 12),
      currentRoster,
      availablePlayers,
      currentTeam.strategy || 'Balanced'
    );

    if (selectedPlayer) {
      // Create AI pick
      const aiPick = {
        round: Math.ceil(pickNumber / 12),
        pick: pickNumber,
        team: currentTeamNumber,
        playerId: selectedPlayer.id,
        playerName: selectedPlayer.name,
        position: selectedPlayer.position,
        playerTeam: selectedPlayer.team,
        timestamp: new Date().toISOString()
      };
      
      const updatedPicks = [...room.picks, aiPick];
      const status = updatedPicks.length >= TOTAL_PICKS ? 'completed' : 'active';

      await storage.updateDraftRoom(room.id, {
        picks: updatedPicks,
        status,
      });

      console.log(`🤖 AI Pick ${aiPick.pick}: ${selectedPlayer.name} → Team ${aiPick.team} (${currentTeam.strategy})`);
      
      // Continue AI chain if needed
      if (status === 'active') {
        const nextPickNumber = updatedPicks.length + 1;
        const nextTeamNumber = getSnakeTeamIndex(nextPickNumber, 12);
        const nextTeam = room.teams.find((t: any) => t.id === nextTeamNumber);
        
        if (nextTeam && !nextTeam.isUser) {
          setTimeout(() => triggerAIAutoPick(roomCode), 1000);
        }
      }
    }
  } catch (error) {
    console.error('Error in AI auto-pick:', error);
  }
}

function generateRoomCode(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  return Array.from({ length: 8 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
}