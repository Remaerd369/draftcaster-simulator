import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { insertDraftSchema, insertPlayerSchema, type DraftPick, type DraftTeam } from "@shared/schema";
import { validateStackCorrelation, validatePlayerTeam } from "./roster-validator";
import { analyzeTeamStacks, calculateDraftGrade, findBestPicks, findQuestionablePicks, calculateRosterConstruction, generateImprovementAreas, generateMissedOpportunities } from "./lib/draftAnalysis";
import { makeStrategicPick, assignTeamStrategy } from "./lib/aiDraftStrategies";
import { z } from "zod";

const DEBUG = !!process.env.DEBUG;

interface WebSocketClient extends WebSocket {
  roomCode?: string;
  userId?: string;
}

const NUM_TEAMS = 12;
const NUM_ROUNDS = 20;
const TOTAL_PICKS = NUM_TEAMS * NUM_ROUNDS;

export async function registerRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });

  // --- Core Utility: Get Team Index for a Pick (Snake) ---
  function getSnakeTeamIndex(pickNumber: number, teams = 12): number {
    // pickNumber is 1-based (1–240)
    const round = Math.floor((pickNumber - 1) / teams);
    const posInRound = (pickNumber - 1) % teams;
    return round % 2 === 0
      ? posInRound + 1        // left to right
      : teams - posInRound;   // right to left
  }

  function getCurrentPickTeam(room: any): number {
    const nextPickNumber = room.picks.length + 1; // 1-based pick number
    return getSnakeTeamIndex(nextPickNumber, 12);
  }

  // --- WebSocket Real-time Broadcast ---
  function broadcastToRoom(roomCode: string, message: any) {
    wss.clients.forEach((client: WebSocketClient) => {
      if (client.roomCode === roomCode && client.readyState === WebSocket.OPEN) {
        client.send(JSON.stringify(message));
      }
    });
  }

  // --- Core: Make a Draft Pick (AI or User) ---
  async function handleDraftPick(roomCode: string, playerId: number, userId: string) {
    const room = await storage.getDraftRoomByCode(roomCode);
    const player = await storage.getPlayerById(playerId);
    if (!room || !player) return;

    // Prevent duplicate player picks
    const draftedIds = new Set(room.picks.map((p: any) => p.playerId));
    if (draftedIds.has(player.id)) return;

    // Enforce correct team (snake logic) - use 1-based pick number
    const pickNumber = room.picks.length + 1; // 1-based pick number
    const currentTeamNumber = getSnakeTeamIndex(pickNumber, 12); // Returns 1-12
    const team = room.teams[currentTeamNumber - 1]; // Convert to 0-based index

    const pick: DraftPick = {
      round: Math.ceil(pickNumber / NUM_TEAMS),
      pick: pickNumber,
      team: currentTeamNumber,
      playerId: player.id,
      playerName: player.name,
      position: player.position,
      playerTeam: player.team,
      timestamp: new Date().toISOString(),
    };

    const updatedPicks = [...room.picks, pick];

    // Update draft status
    const status = updatedPicks.length >= TOTAL_PICKS ? 'completed' : 'active';

    await storage.updateDraftRoom(room.id, {
      picks: updatedPicks,
      status,
    });

    // If draft is complete, save to drafts table for permanent record
    if (status === 'completed') {
      console.log('🎉 Draft completed! Saving permanent record...');
      
      // Find user team and their picks
      const userTeam = room.teams.find(t => t.isUser);
      if (userTeam) {
        const userPicks = updatedPicks.filter((p: any) => p.team === userTeam.id);
        console.log(`💾 Saving completed draft with ${userPicks.length} user picks`);
        
        try {
          // Find the user's actual draft position from team data
          const userDraftPosition = userTeam.id || room.draftPosition || 1;
          console.log(`📍 User draft position: ${userDraftPosition} (from team ID: ${userTeam.id}, room position: ${room.draftPosition})`);
          
          // Always use the room's userId, not the passed userId (which could be "AI" for final pick)
          const actualUserId = room.userId || 'user';
          console.log(`👤 Using user ID: ${actualUserId} (from room, not parameter: ${userId})`);
          
          // Calculate final grade
          const allPlayers = await storage.getAllPlayers();
          const gradeData = calculateDraftGrade(userPicks, allPlayers);
          
          // Create permanent draft record
          await storage.createDraft({
            sessionId: roomCode,
            draftPosition: userDraftPosition,
            userId: actualUserId,
            teams: room.teams,
            picks: updatedPicks,
            status: 'completed',
            grade: gradeData.overall,
            isGuided: !!userTokens.get(actualUserId), // Track if user has DraftCaster token
            draftcasterToken: userTokens.get(actualUserId) || undefined,
            completedAt: new Date()
          });
          console.log('✅ Completed draft saved successfully');
          
          // Send draft data to draftcaster.com dashboard (async, non-blocking)
          sendDraftToDashboard(roomCode, room, updatedPicks, gradeData, actualUserId).catch(err => 
            console.error('Dashboard sync failed:', err)
          );
          
          // Trigger cleanup of old drafts for this user (async, non-blocking)
          cleanupOldDrafts(actualUserId).catch(err => 
            console.error('Cleanup failed:', err)
          );
        } catch (error) {
          console.error('❌ Failed to save completed draft:', error);
        }
      }
    }

    const updatedRoom = await storage.getDraftRoomByCode(roomCode);
    broadcastToRoom(roomCode, { type: 'room_state', ...updatedRoom });

    console.log(`🎯 Pick ${pick.pick}: ${player.name} → Team ${pick.team}`);

    // Continue AI drafting only if next pick is not user's turn
    if (updatedRoom && updatedPicks.length < TOTAL_PICKS && updatedRoom.status === 'active') {
      const nextPickNumber = updatedPicks.length + 1; // 1-based pick number
      const nextTeamNumber = getSnakeTeamIndex(nextPickNumber, 12);
      const userTeam = updatedRoom.teams.find(t => t.isUser);
      
      if (userTeam && nextTeamNumber === userTeam.id) {
        console.log(`🛑 Pick ${nextPickNumber} is Team ${nextTeamNumber} (USER) - stopping auto-draft`);
        // Update to show user's turn
        await storage.updateDraftRoom(room.id, {
          currentPick: nextPickNumber,
          currentTeam: nextTeamNumber,
          status: 'active'
        });
      } else {
        console.log(`📋 Pick ${nextPickNumber} is Team ${nextTeamNumber} (AI) - continuing auto-draft`);
        setTimeout(() => handleAIAutoPick(roomCode), 800);
      }
    }
  }

  // --- AI Auto-pick Logic ---
  async function handleAIAutoPick(roomCode: string) {
    try {
      const room = await storage.getDraftRoomByCode(roomCode);
      if (!room || room.status !== 'active') {
        console.log(`🛑 AI auto-pick stopped - room status: ${room?.status || 'not found'}`);
        return;
      }
      
      // Check if current pick is user's turn - if so, STOP
      const currentPickNumber = room.picks.length + 1;
      
      // Check if draft is complete
      if (currentPickNumber > 240) {
        console.log(`🏁 Draft complete - ${room.picks.length} picks made`);
        await storage.updateDraftRoom(room.id, { status: 'completed' });
        
        // Save to completed drafts table
        const userTeam = room.teams.find(t => t.isUser);
        if (userTeam && userTeam.picks && userTeam.picks.length >= 10) {
          const allPlayers = await storage.getAllPlayers();
          const playerMap = new Map(allPlayers.map(p => [p.id, p]));
          
          const userPicks = userTeam.picks.map((pick: any) => {
            const player = playerMap.get(pick.playerId);
            return {
              round: Math.ceil(pick.pick / 12),
              pick: pick.pick,
              team: pick.team,
              playerId: pick.playerId,
              playerName: pick.playerName,
              position: pick.position,
              playerTeam: pick.playerTeam,
              timestamp: pick.timestamp
            };
          });
          
          // Calculate final grade
          const gradeData = calculateDraftGrade(userPicks, allPlayers);
          
          // Create completed draft entry
          await storage.createDraft({
            sessionId: room.roomCode,
            userId: room.userId || 'user',
            status: 'completed',
            draftPosition: room.draftPosition || userTeam.id,
            currentRound: 20,
            currentPick: 240,
            grade: gradeData.overall,
            picks: userPicks,
            teams: room.teams,
            isGuided: !!userTokens.get(room.userId || 'user'), // Track if user has DraftCaster token
            draftcasterToken: userTokens.get(room.userId || 'user') || undefined,
            completedAt: new Date()
          });
          
          console.log(`✅ Completed draft saved with grade ${gradeData.overall}`);
          
          // Send draft data to draftcaster.com dashboard (async, non-blocking)
          sendDraftToDashboard(room.roomCode, room, room.picks, gradeData, room.userId || 'user').catch(err => 
            console.error('Dashboard sync failed:', err)
          );
        }
        return;
      }
      
      const currentTeamNumber = getSnakeTeamIndex(currentPickNumber, 12);
      const userTeam = room.teams.find(t => t.isUser);
      
      if (userTeam && currentTeamNumber === userTeam.id) {
        console.log(`🛑 AI auto-pick stopped - Pick ${currentPickNumber} is USER team ${userTeam.id}`);
        return;
      }
      
      const draftedIds = new Set(room.picks.map((p: any) => p.playerId));
      const allPlayers = await storage.getAllPlayers();
      const available = allPlayers.filter(p => !draftedIds.has(p.id));
      
      if (!available.length) {
        console.log(`❌ No players available for pick ${currentPickNumber}`);
        return;
      }
      
      // Sort available players by ADP for strategic AI
      available.sort((a, b) => {
        if (a.adp === 0 && b.adp > 0) return 1;
        if (a.adp > 0 && b.adp === 0) return -1;
        if (a.adp === 0 && b.adp === 0) return a.name.localeCompare(b.name);
        return a.adp - b.adp;
      });
      
      // Get current team's roster for strategic decision
      const currentTeam = room.teams.find((t: DraftTeam) => t.id === currentTeamNumber);
      const currentRoster = room.picks
        .filter((p: DraftPick) => p.team === currentTeamNumber)
        .map((p: DraftPick) => {
          const player = allPlayers.find(pl => pl.id === p.playerId);
          return player;
        })
        .filter(Boolean);
      
      // Calculate current round
      const round = Math.ceil(currentPickNumber / 12);
      
      // Get team's draft position (1-12)
      const draftPosition = currentTeam?.draftPosition || currentTeamNumber;
      
      // Assign a strategy if not already assigned (store in memory for consistency)
      if (!currentTeam?.strategy) {
        const strategy = assignTeamStrategy(currentTeamNumber, draftPosition);
        console.log(`🎮 Team ${currentTeamNumber} assigned strategy: ${strategy}`);
        if (currentTeam) {
          currentTeam.strategy = strategy;
        }
      }
      
      // Make strategic pick based on team's strategy
      const strategicPick = makeStrategicPick(
        currentTeamNumber,
        draftPosition,
        currentPickNumber,
        round,
        currentRoster,
        available,
        currentTeam?.strategy
      );
      
      console.log(`🤖 AI Team ${currentTeamNumber} (${currentTeam?.strategy || 'BALANCED'}) drafting pick ${currentPickNumber}: ${strategicPick.name} (ADP ${strategicPick.adp})`);
      await handleDraftPick(roomCode, strategicPick.id, 'AI');
      
    } catch (error) {
      console.error('❌ AI auto-pick error:', error);
    }
  }

  // --- WebSocket Connections ---
  wss.on('connection', (ws: WebSocketClient) => {
    ws.on('message', async (data) => {
      try {
        const message = JSON.parse(data.toString());
        if (message.type === 'join_room') {
          ws.roomCode = message.roomCode;
          ws.userId = message.userId;
          const room = await storage.getDraftRoomByCode(message.roomCode);
          if (room) ws.send(JSON.stringify({ type: 'room_state', data: room }));
        } else if (message.type === 'make_pick') {
          await handleDraftPick(message.roomCode, message.playerId, message.userId);
        }
      } catch (e) {
        console.error("WebSocket error:", e);
      }
    });
  });

  // CSV Export endpoint
  app.get("/api/draft/export/:sessionId", async (req, res) => {
    try {
      const { sessionId } = req.params;
      const room = await storage.getDraftRoomByCode(sessionId);
      
      if (!room) {
        return res.status(404).json({ error: "Draft not found" });
      }

      // Get all players for ADP lookup
      const allPlayers = await storage.getAllPlayers();
      
      // Generate CSV data
      const csvHeader = "Round,Pick,Team,Player,Position,NFL Team,ADP,Timestamp\n";
      const csvRows = room.picks.map((pick: any) => {
        const player = allPlayers.find((p: any) => p.id === pick.playerId);
        return [
          pick.round,
          pick.pick,
          pick.team,
          `"${pick.playerName}"`,
          pick.position,
          pick.playerTeam,
          player?.adp || 'N/A',
          pick.timestamp
        ].join(',');
      }).join('\n');

      const csvContent = csvHeader + csvRows;
      
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="draft_${sessionId}.csv"`);
      res.send(csvContent);
    } catch (error) {
      console.error('Export error:', error);
      res.status(500).json({ error: "Export failed" });
    }
  });

  // Draft grading endpoint
  app.get("/api/draft/grade/:sessionId", async (req, res) => {
    try {
      const { sessionId } = req.params;
      const room = await storage.getDraftRoomByCode(sessionId);
      
      if (!room) {
        return res.status(404).json({ error: "Draft not found" });
      }

      // Find user team
      const userTeam = room.teams.find((t: any) => t.isUser);
      if (!userTeam) {
        return res.status(404).json({ error: "User team not found" });
      }

      // Get user picks
      const userPicks = room.picks.filter((pick: any) => pick.team === userTeam.id);
      
      // Get all players for grading
      const allPlayers = await storage.getAllPlayers();
      
      // Calculate grade based on strategy and value
      const grade = calculateDraftGrade(userPicks, allPlayers);
      
      res.json(grade);
    } catch (error) {
      console.error('Grading error:', error);
      res.status(500).json({ error: "Grading failed" });
    }
  });

  // User team data endpoint  
  app.get("/api/draft/team/:sessionId", async (req, res) => {
    try {
      const { sessionId } = req.params;
      const room = await storage.getDraftRoomByCode(sessionId);
      
      if (!room) {
        return res.status(404).json({ error: "Draft not found" });
      }

      const userTeam = room.teams.find((t: any) => t.isUser);
      if (!userTeam) {
        return res.status(404).json({ error: "User team not found" });
      }

      const userPicks = room.picks.filter((pick: any) => pick.team === userTeam.id);
      
      // Calculate roster construction
      const rosterconstruction = {
        QB: userPicks.filter(p => p.position === 'QB').length,
        RB: userPicks.filter(p => p.position === 'RB').length,
        WR: userPicks.filter(p => p.position === 'WR').length,
        TE: userPicks.filter(p => p.position === 'TE').length,
      };

      res.json({
        picks: userPicks,
        rosterconstruction
      });
    } catch (error) {
      console.error('Team data error:', error);
      res.status(500).json({ error: "Failed to get team data" });
    }
  });

  // Save and exit draft endpoint
  app.post("/api/draft/save-exit", async (req, res) => {
    try {
      const { sessionId } = req.body;
      const room = await storage.getDraftRoomByCode(sessionId);
      
      if (!room) {
        return res.status(404).json({ error: "Draft not found" });
      }

      // Find user team to get user team index
      const userTeam = room.teams.find(t => t.isUser);
      const userTeamIndex = userTeam ? userTeam.id - 1 : 0;

      // Save draft state by updating room status - simpler approach
      await storage.updateDraftRoom(room.id, {
        status: "paused"
      });

      // Create a simple saved state record
      const savedDraft = { 
        id: room.id,
        sessionId: sessionId,
        currentPick: room.picks.length + 1,
        totalPicks: room.picks.length
      };

      res.json({ 
        success: true, 
        message: "Draft saved successfully",
        draftId: savedDraft.id
      });
    } catch (error) {
      console.error('Save draft error:', error);
      res.status(500).json({ error: "Failed to save draft" });
    }
  });



  // Resume draft endpoint
  app.post("/api/draft/resume", async (req, res) => {
    try {
      const { draftId } = req.body;
      const room = await storage.getDraftRoomById(draftId);
      
      if (!room || room.status !== "paused") {
        return res.status(404).json({ error: "Draft not found or not resumable" });
      }

      // Reactivate the existing room
      await storage.updateDraftRoom(room.id, {
        status: "active"
      });

      res.json({
        success: true,
        sessionId: room.roomCode,
        resumedFrom: room.picks.length + 1
      });
    } catch (error) {
      console.error('Resume draft error:', error);
      res.status(500).json({ error: "Failed to resume draft" });
    }
  });

  // Get saved drafts for user
  app.get("/api/drafts/saved", async (req, res) => {
    try {
      // Get all paused draft rooms (simplified approach)
      const allRooms = await storage.getAllDraftRooms();
      const pausedRooms = allRooms.filter((room: any) => room.status === "paused");
      
      res.json(pausedRooms.map((room: any) => ({
        id: room.id,
        sessionId: room.roomCode,
        currentPick: room.picks.length + 1,
        totalPicks: room.picks.length,
        createdAt: room.createdAt,
        updatedAt: room.updatedAt
      })));
    } catch (error) {
      console.error('Get saved drafts error:', error);
      res.status(500).json({ error: "Failed to get saved drafts" });
    }
  });

  // Get completed drafts with grades and export data
  app.delete("/api/drafts/:id", async (req, res) => {
    try {
      const draftId = parseInt(req.params.id);
      
      if (isNaN(draftId)) {
        return res.status(400).json({ error: "Invalid draft ID" });
      }
      
      const success = await storage.deleteDraft(draftId);
      
      if (success) {
        res.json({ success: true });
      } else {
        res.status(404).json({ error: "Draft not found" });
      }
    } catch (error) {
      console.error("Failed to delete draft:", error);
      res.status(500).json({ error: "Failed to delete draft" });
    }
  });

  app.get("/api/drafts/completed", async (req, res) => {
    try {
      const { userId } = req.query;
      
      // Get completed drafts from the drafts table instead of draft rooms
      const allDrafts = await storage.getDraftsByUserId(userId as string || "user");
      const completedDrafts = allDrafts.filter(draft => draft.status === 'completed');
      
      console.log(`📊 Found ${completedDrafts.length} completed drafts in database`);
      
      // Convert to completed draft format with user picks and grades
      const draftResults = await Promise.all(completedDrafts.map(async draft => {
        // Get user team from draft data
        const userTeam = draft.teams?.find((t: any) => t.isUser);
        const userPicks = draft.picks?.filter((p: any) => p.team === draft.draftPosition) || [];
        
        console.log(`Draft ${draft.sessionId}: ${userPicks.length} user picks found`);
        
        // Skip if no meaningful picks
        if (userPicks.length < 10) {
          console.log(`Skipping draft ${draft.sessionId} - insufficient picks (${userPicks.length})`);
          return null;
        }
        
        // Get player data for grade calculation
        const players = await storage.getAllPlayers();
        
        // Use stored grade if available, otherwise calculate
        const storedGrade = draft.grade;
        const finalGrade = storedGrade || getLetterGrade(calculateDraftGrade(userPicks, players).score);
        
        return {
          id: draft.id,
          sessionId: draft.sessionId,
          grade: finalGrade,
          completedAt: draft.completedAt || draft.updatedAt,
          draftPosition: draft.draftPosition,
          totalPicks: userPicks.length,
          isGuided: draft.isGuided || false,
          userPicks: userPicks.map((pick: any) => {
            const player = players.find(p => p.id === pick.playerId);
            return {
              playerName: pick.playerName,
              position: pick.position,
              team: pick.playerTeam,
              round: pick.round,
              pick: pick.pick,
              adp: player?.adp || 0
            };
          })
        };
      }));

      // Filter out null results and sort by completion date (most recent first)
      const validDrafts = draftResults.filter(Boolean);
      validDrafts.sort((a, b) => {
        const aDate = a?.completedAt ? new Date(a.completedAt).getTime() : 0;
        const bDate = b?.completedAt ? new Date(b.completedAt).getTime() : 0;
        return bDate - aDate;
      });
      
      console.log(`📊 Returning ${validDrafts.length} valid completed drafts`);
      
      res.json(validDrafts.slice(0, 5));
    } catch (error) {
      console.error("Error fetching completed drafts:", error);
      res.status(500).json({ error: "Failed to fetch completed drafts" });
    }
  });

  // Helper function to calculate draft grade
  function calculateDraftGrade(userPicks: any[], playerPool: any[]) {
    let score = 0;
    const breakdown = {
      strategyAdherence: 0,
      valueGrabbed: 0,
      positionBalance: 0,
      adpAccuracy: 0
    };

    // Strategy adherence (25 points) - balanced early rounds
    const earlyPicks = userPicks.filter(p => p.round <= 6);
    const earlyRBWR = earlyPicks.filter(p => ['RB', 'WR'].includes(p.position)).length;
    breakdown.strategyAdherence = Math.min(25, (earlyRBWR / earlyPicks.length) * 25);

    // Value grabbed (25 points) - picks vs ADP
    let valuePoints = 0;
    userPicks.forEach(pick => {
      const player = playerPool.find(p => p.id === pick.playerId);
      if (player?.adp && player.adp > 0) {
        const expectedPick = player.adp;
        const actualPick = pick.pick;
        if (actualPick > expectedPick) {
          valuePoints += Math.min(3, (actualPick - expectedPick) / 10);
        }
      }
    });
    breakdown.valueGrabbed = Math.min(25, valuePoints);

    // Position balance (25 points)
    const positions = {
      QB: userPicks.filter(p => p.position === 'QB').length,
      RB: userPicks.filter(p => p.position === 'RB').length,
      WR: userPicks.filter(p => p.position === 'WR').length,
      TE: userPicks.filter(p => p.position === 'TE').length,
    };
    
    let balanceScore = 0;
    if (positions.QB >= 1 && positions.QB <= 3) balanceScore += 6;
    if (positions.RB >= 4 && positions.RB <= 8) balanceScore += 6;
    if (positions.WR >= 6 && positions.WR <= 10) balanceScore += 7;
    if (positions.TE >= 1 && positions.TE <= 3) balanceScore += 6;
    breakdown.positionBalance = balanceScore;

    // ADP efficiency (25 points)
    const adpHits = userPicks.filter(pick => {
      const player = playerPool.find(p => p.id === pick.playerId);
      return player?.adp && Math.abs(pick.pick - player.adp) <= 24; // Within 2 rounds
    }).length;
    breakdown.adpAccuracy = Math.min(25, (adpHits / userPicks.length) * 25);

    score = breakdown.strategyAdherence + breakdown.valueGrabbed + breakdown.positionBalance + breakdown.adpAccuracy;

    // Generate overall grade
    let overall = 'F';
    if (score >= 95) overall = 'A+';
    else if (score >= 90) overall = 'A';
    else if (score >= 85) overall = 'A-';
    else if (score >= 80) overall = 'B+';
    else if (score >= 75) overall = 'B';
    else if (score >= 70) overall = 'B-';
    else if (score >= 65) overall = 'C+';
    else if (score >= 60) overall = 'C';
    else if (score >= 55) overall = 'C-';
    else if (score >= 50) overall = 'D';

    // Generate feedback
    const strengths = [];
    const improvements = [];
    
    if (breakdown.strategyAdherence > 20) strengths.push("Excellent strategy adherence in early rounds");
    else improvements.push("Consider focusing on RB/WR in early rounds");
    
    if (breakdown.valueGrabbed > 20) strengths.push("Great value picks throughout the draft");
    else improvements.push("Look for players falling below their ADP");
    
    if (breakdown.positionBalance > 20) strengths.push("Well-balanced roster construction");
    else improvements.push("Better position balance needed");

    // Best picks (value grabs)
    const bestPicks = userPicks
      .map(pick => {
        const player = playerPool.find(p => p.id === pick.playerId);
        return {
          ...pick,
          value: player?.adp ? pick.pick - player.adp : 0
        };
      })
      .filter(pick => pick.value > 12)
      .sort((a, b) => b.value - a.value)
      .slice(0, 3)
      .map(pick => ({
        player: pick.playerName,
        position: pick.position,
        round: pick.round,
        value: `${pick.value > 24 ? 'Steal' : 'Good Value'}`
      }));

    // Questionable picks
    const questionablePicks = userPicks
      .map(pick => {
        const player = playerPool.find(p => p.id === pick.playerId);
        return {
          ...pick,
          value: player?.adp ? pick.pick - player.adp : 0
        };
      })
      .filter(pick => pick.value < -24)
      .slice(0, 3)
      .map(pick => ({
        player: pick.playerName,
        position: pick.position,
        round: pick.round,
        reason: 'Drafted significantly ahead of ADP'
      }));

    return {
      overall,
      score: Math.round(score),
      breakdown,
      strengths,
      improvements,
      bestPicks,
      questionablePicks
    };
  }

  // API ROUTES
  // Store user auth tokens (in production, use secure storage)
  const userTokens = new Map<string, string>();

  app.post("/api/draftcaster/token", async (req, res) => {
    try {
      const { userId, token } = req.body;
      
      if (!userId || !token) {
        return res.status(400).json({ error: "Missing userId or token" });
      }
      
      // Store token (in production, use secure database storage)
      userTokens.set(userId, token);
      
      res.json({ success: true, message: "Token saved successfully" });
    } catch (error) {
      console.error('Token save error:', error);
      res.status(500).json({ error: "Failed to save token" });
    }
  });

  // Serve test guidance demo
  app.get("/test-guidance", (req, res) => {
    res.send(`
      <!DOCTYPE html>
      <html>
      <head>
          <title>Test DraftCaster Guidance</title>
          <style>
            body { font-family: Arial, sans-serif; text-align: center; margin: 50px; }
            .loading { color: #666; }
          </style>
      </head>
      <body>
          <h1>Testing DraftCaster Guidance Integration</h1>
          <p class="loading">Setting up test token and redirecting...</p>
          
          <script>
              // Clear any existing tokens first
              localStorage.removeItem('draftcaster_auth_token');
              localStorage.removeItem('draftcaster_guided_draft');
              
              // Set test token in localStorage
              localStorage.setItem('draftcaster_auth_token', 'test-token-demo-12345');
              localStorage.setItem('draftcaster_guided_draft', 'true');
              
              console.log('🔧 Test setup - token set:', localStorage.getItem('draftcaster_auth_token'));
              console.log('🔧 Test setup - guided set:', localStorage.getItem('draftcaster_guided_draft'));
              
              // Redirect to main app
              setTimeout(() => {
                  window.location.href = '/?test=true';
              }, 1500);
          </script>
      </body>
      </html>
    `);
  });

  // Generate test token endpoint with sample data
  app.get("/api/guidance-test", async (req, res) => {
    try {
      // Return test data that matches the new API structure
      const testGuidanceData = {
        userId: "2",
        userDraftCount: 19,
        fieldDraftCount: 311,
        playerExposures: {
          user: {
            "Patrick Mahomes": {
              count: 6,
              exposureRate: 31.6,
              avgPick: 48.5,
              avgRound: 4,
              position: "QB",
              team: "KC"
            },
            "Ja'Marr Chase": {
              count: 8,
              exposureRate: 42.1,
              avgPick: 3.2,
              avgRound: 1,
              position: "WR",
              team: "CIN"
            }
          },
          field: {
            "Patrick Mahomes": {
              count: 38,
              exposureRate: 12.2,
              avgPick: 51.3,
              avgRound: 5
            },
            "Ja'Marr Chase": {
              count: 94,
              exposureRate: 30.2,
              avgPick: 3.8,
              avgRound: 1
            }
          }
        },
        stackExposures: {
          user: {
            "KC": {
              count: 6,
              exposureRate: 31.6
            },
            "CIN": {
              count: 8,
              exposureRate: 42.1
            }
          },
          field: {
            "KC": {
              count: 38,
              exposureRate: 12.2
            },
            "CIN": {
              count: 94,
              exposureRate: 30.2
            }
          }
        },
        contrarianTargets: {
          players: [
            {
              player: "Jalen Hurts",
              userRate: 0,
              fieldRate: 25.2,
              differential: -25.2,
              score: 37.8,
              recommendation: "consider_more"
            },
            {
              player: "Christian McCaffrey",
              userRate: 5.3,
              fieldRate: 45.8,
              differential: -40.5,
              score: 42.1,
              recommendation: "strong_contrarian"
            }
          ],
          stacks: [
            {
              team: "NYJ",
              userCount: 0,
              fieldCount: 8,
              userRate: 0,
              fieldRate: 3.8,
              differential: -3.8,
              score: 3.8
            },
            {
              team: "LAR",
              userCount: 1,
              fieldCount: 45,
              userRate: 5.3,
              fieldRate: 14.5,
              differential: -9.2,
              score: 12.7
            }
          ]
        },
        dataInsights: {
          uniqueBuildsUsed: ["Balanced", "Zero-RB", "RB-Anchor"],
          mostCommonPosition: 6.4,
          totalDrafts: 19,
          avgDraftPosition: 6.4,
          gameStacksUsed: 12
        }
      };
      
      console.log('✅ Returning test guidance data with enhanced structure');
      res.json(testGuidanceData);
    } catch (error) {
      res.status(500).json({ error: 'Test failed', details: error.message });
    }
  });

  // Proxy endpoint for DraftCaster guidance API to bypass CORS
  app.get("/api/draft-guidance/data/:token", async (req, res) => {
    try {
      const { token } = req.params;
      
      console.log('🔗 Proxying guidance request for token:', token?.substring(0, 20) + '...');
      
      // Use the updated API specification - GET request with token in URL path
      const response = await fetch(`https://draftcaster.com/api/draft-guidance/data/${token}`, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
          'User-Agent': 'DraftCaster-Simulator/1.0',
          'Origin': 'https://simulator.draftcaster.com',
          'Referer': 'https://simulator.draftcaster.com',
          'X-Requested-With': 'XMLHttpRequest'
        }
      });
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error('❌ DraftCaster API error:', response.status, errorText);
        
        if (response.status === 404) {
          return res.status(404).json({ 
            error: 'Token expired or not found',
            details: 'Please generate a new token from DraftCaster.com dashboard'
          });
        }
        
        return res.status(response.status).json({ 
          error: `DraftCaster API error: ${response.status}`,
          details: errorText 
        });
      }
      
      const data = await response.json();
      console.log('✅ Successfully proxied enhanced guidance data with exposure analysis');
      console.log('📊 Data includes:', Object.keys(data).join(', '));
      
      // Forward the response with proper CORS headers
      res.setHeader('Cache-Control', 'public, max-age=300'); // Cache for 5 minutes
      res.json(data);
      
    } catch (error) {
      console.error('❌ Proxy error:', error);
      res.status(500).json({ 
        error: 'Failed to fetch guidance data',
        details: error.message 
      });
    }
  });

  app.get("/api/players", async (req, res) => {
    try { 
      res.json(await storage.getAllPlayers()); 
    } catch (e) { 
      res.status(500).json({ message: "Failed to fetch players" }); 
    }
  });

  app.post("/api/players/bulk-update", async (req, res) => {
    try {
      const playersData = z.array(insertPlayerSchema).parse(req.body);
      await storage.bulkUpdatePlayers(playersData);
      res.json({ message: "Players updated successfully" });
    } catch (error) {
      res.status(400).json({ message: "Invalid player data" });
    }
  });

  app.post("/api/draft/start", async (req, res) => {
    try {
      const { username, draftPosition, setupOptions } = req.body;
      if (!username || !draftPosition || draftPosition < 1 || draftPosition > NUM_TEAMS)
        return res.status(400).json({ message: "Invalid username or draft position" });
      const sessionId = Math.random().toString(36).substr(2, 8).toUpperCase();
      const teams: DraftTeam[] = Array.from({ length: NUM_TEAMS }, (_, i) => ({
        id: i + 1,
        name: i === draftPosition - 1 ? username : `Team ${i + 1}`,
        picks: [],
        isUser: i === draftPosition - 1,
        strategy: i === draftPosition - 1 ? undefined : assignTeamStrategy(i + 1, i + 1)
      }));
      const roomData = {
        roomCode: sessionId,
        status: 'active' as const,
        picks: [],
        teams,
      };
      const room = await storage.createDraftRoom(roomData);
      // Auto-draft until it's the user's first turn (position 12 = pick 12)
      const playerPool = await storage.getAllPlayers();
      const userTeamIndex = draftPosition - 1; // Convert to 0-based (position 12 = index 11)
      
      console.log(`🎯 User is at position ${draftPosition}, will stop at their first turn`);
      
      // Auto-draft until we reach user's first turn
      let pickNumber = 1;
      while (pickNumber <= TOTAL_PICKS) {
        const currentTeamNumber = getSnakeTeamIndex(pickNumber, 12);
        
        // Stop when it's user's turn
        if (currentTeamNumber === draftPosition) {
          console.log(`🛑 Stopping auto-draft at pick ${pickNumber} - User's turn (Team ${draftPosition})`);
          // Update room to show it's user's turn
          await storage.updateDraftRoom(room.id, {
            currentPick: pickNumber,
            currentTeam: draftPosition,
            status: "active"
          });
          break;
        }
        
        const currentRoom = await storage.getDraftRoomByCode(sessionId);
        const draftedIds = new Set(currentRoom?.picks.map((p: any) => p.playerId) || []);
        const availablePlayers = playerPool.filter((p: any) => !draftedIds.has(p.id));
        if (!availablePlayers.length) break;
        
        // Get current team's roster and use strategic AI pick
        const currentTeam = teams[currentTeamNumber - 1];
        const currentRoster = currentRoom?.picks
          .filter((p: any) => p.team === currentTeamNumber)
          .map((p: any) => playerPool.find((player: any) => player.id === p.playerId))
          .filter(Boolean) || [];
        
        const round = Math.ceil(pickNumber / 12);
        
        // Use makeStrategicPick from aiDraftStrategies
        const strategicPick = makeStrategicPick(
          currentTeamNumber,
          currentTeamNumber, // draft position
          pickNumber,
          round,
          currentRoster,
          availablePlayers,
          currentTeam.strategy
        );
        
        console.log(`🤖 Auto-drafting pick ${pickNumber} for Team ${currentTeamNumber}: ${strategicPick.name} (${currentTeam.strategy || 'BALANCED'})`);
        await handleDraftPick(sessionId, strategicPick.id, 'ai');
        pickNumber++;
      }
      const updatedRoom = await storage.getDraftRoomByCode(sessionId);
      if (!updatedRoom) {
        return res.status(404).json({ error: 'Draft room not found' });
      }
      const draftedPlayerIds = new Set(updatedRoom.picks.map((p: any) => p.playerId));
      const availablePlayers = playerPool.filter((p: any) => !draftedPlayerIds.has(p.id));
      res.json({
        sessionId,
        teams: updatedRoom.teams,
        playerPool: playerPool, // Send ALL players, not just available ones
        currentPick: updatedRoom.picks.length + 1,
        userTeamIndex: draftPosition - 1,
        status: updatedRoom.status,
        setupOptions,
      });
    } catch (e) {
      console.error("Draft start failed:", e);
      res.status(500).json({ message: "Failed to start draft" });
    }
  });

  app.post("/api/draft/pick", async (req, res) => {
    try {
      const { roomCode, playerId, userId } = req.body;
      
      if (!roomCode || !playerId || !userId) {
        return res.status(400).json({ 
          success: false, 
          message: "Missing required fields: roomCode, playerId, userId" 
        });
      }
      
      console.log(`🎯 Processing pick: Player ${playerId} for ${userId} in room ${roomCode}`);
      
      await handleDraftPick(roomCode, playerId, userId);
      res.json({ success: true });
      
    } catch (e) {
      console.error('Draft pick error:', e);
      res.status(500).json({ 
        success: false, 
        message: "Failed to make pick",
        error: e.message 
      });
    }
  });

  app.get("/api/draft/rooms/:roomCode", async (req, res) => {
    try {
      const { roomCode } = req.params;
      const room = await storage.getDraftRoomByCode(roomCode);
      if (!room) return res.status(404).json({ message: "Room not found" });
      res.json(room);
    } catch (error) {
      res.status(500).json({ message: "Failed to get room" });
    }
  });

  // Add draft exit endpoint to save incomplete drafts
  app.post("/api/draft/exit", async (req, res) => {
    try {
      const { roomCode, userId } = req.body;
      
      if (!roomCode || !userId) {
        return res.status(400).json({ 
          success: false, 
          message: "Missing required fields: roomCode, userId" 
        });
      }
      
      console.log(`🚪 Processing draft exit for user ${userId} in room ${roomCode}`);
      
      const room = await storage.getDraftRoomByCode(roomCode);
      if (!room) {
        return res.status(404).json({ message: "Draft room not found" });
      }
      
      // Find user team and their picks
      const userTeam = room.teams.find((t: any) => t.isUser);
      if (!userTeam) {
        return res.status(404).json({ message: "User team not found" });
      }
      
      const userPicks = room.picks.filter((pick: any) => pick.team === userTeam.id) || [];
      console.log(`💾 Saving incomplete draft with ${userPicks.length} user picks`);
      
      // Only save if user has made at least 1 pick
      if (userPicks.length > 0) {
        try {
          const allPlayers = await storage.getAllPlayers();
          const gradeData = calculateDraftGrade(userPicks, allPlayers);
          
          // Create draft record for incomplete draft
          await storage.createDraft({
            sessionId: roomCode,
            draftPosition: userTeam.id || room.draftPosition || 1,
            userId: userId,
            teams: room.teams,
            picks: room.picks,
            status: 'completed', // Mark as completed so it shows in history
            grade: gradeData.overall,
            completedAt: new Date()
          });
          
          console.log(`✅ Incomplete draft saved with grade ${gradeData.overall} (${userPicks.length} picks)`);
          
          // Trigger cleanup of old drafts for this user (async, non-blocking)
          cleanupOldDrafts(userId).catch(err => 
            console.error('Cleanup failed:', err)
          );
        } catch (error) {
          console.error('❌ Failed to save incomplete draft:', error);
        }
      }
      
      // Mark room as exited to prevent further picks
      await storage.updateDraftRoom(room.id, {
        status: 'exited'
      });
      
      res.json({ success: true, message: 'Draft saved successfully' });
      
    } catch (error) {
      console.error('Draft exit error:', error);
      res.status(500).json({ 
        success: false, 
        message: "Failed to exit draft",
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // Add missing getLetterGrade function
  function getLetterGrade(score: number): string {
    if (score >= 95) return 'A+';
    if (score >= 90) return 'A';
    if (score >= 85) return 'A-';
    if (score >= 80) return 'B+';
    if (score >= 75) return 'B';
    if (score >= 70) return 'B-';
    if (score >= 65) return 'C+';
    if (score >= 60) return 'C';
    if (score >= 55) return 'C-';
    if (score >= 50) return 'D';
    return 'F';
  }

  // Add draft summary endpoint
  app.get('/api/draft-summary/:sessionId', async (req, res) => {
    try {
      const { sessionId } = req.params;
      const room = await storage.getDraftRoomByCode(sessionId);
      
      if (!room) {
        return res.status(404).json({ error: 'Draft room not found' });
      }

      const allPicks = room.picks || [];
      const userTeam = room.teams.find((t: any) => t.isUser);
      
      if (!userTeam) {
        return res.status(404).json({ error: 'User team not found' });
      }

      const userPicks = room.picks.filter((pick: any) => pick.team === userTeam.id) || [];
      const players = await storage.getAllPlayers();
      
      // Check if there's a stored grade in completed drafts
      let storedGrade = null;
      try {
        const completedDrafts = await storage.getDraftsByUserId('user');
        const completedDraft = completedDrafts.find(d => d.sessionId === sessionId);
        if (completedDraft && completedDraft.grade) {
          storedGrade = completedDraft.grade;
          console.log(`📊 Using stored grade: ${storedGrade} for session ${sessionId}`);
        }
      } catch (e) {
        console.log('No stored grade found, will calculate');
      }
      
      // Generate comprehensive summary data
      const summaryData = generateComprehensiveDraftSummary(userPicks, allPicks, room.teams, players, storedGrade);
      
      res.json(summaryData);
    } catch (error) {
      console.error('Error generating draft summary:', error);
      res.status(500).json({ error: 'Failed to generate draft summary' });
    }
  });

  // Helper function to generate comprehensive draft summary
  function generateComprehensiveDraftSummary(userPicks: any[], allPicks: any[], teams: any[], players: any[], storedGrade?: string | null) {
    const playerMap = new Map(players.map(p => [p.name, p]));
    
    // Calculate grades using enhanced analysis
    const gradeData = calculateDraftGrade(userPicks, players);
    
    // Use stored grade if available, otherwise use calculated grade
    const finalGrade = storedGrade || gradeData.overall;
    console.log(`📊 Final grade: ${finalGrade} (stored: ${storedGrade}, calculated: ${gradeData.overall})`);
    
    // Find best picks (steals) using enhanced analysis
    const bestPicks = findBestPicks(userPicks, playerMap);
    
    // Find missed opportunities with strategic recommendations
    const missedOpportunities = generateMissedOpportunities(userPicks, allPicks, playerMap);
    
    // Analyze stacks using comprehensive badge system
    const stackAnalysis = analyzeTeamStacks(userPicks, playerMap);
    
    // Calculate roster construction
    const rosterConstruction = calculateRosterConstruction(userPicks);
    
    // Generate detailed improvement areas with position guidance
    const improvementAreas = generateImprovementAreas(gradeData, rosterConstruction, stackAnalysis, userPicks);
    
    return {
      userTeam: userPicks.map((pick, index) => ({
        playerName: pick.playerName,
        position: pick.position,
        team: pick.playerTeam,
        round: Math.ceil((pick.pick) / 12),
        pick: pick.pick,
        adp: playerMap.get(pick.playerName)?.adp || 0
      })),
      overallGrade: finalGrade,
      gradeScore: gradeData.score,
      strategyAdherence: gradeData.breakdown.strategyAdherence,
      valueGrabbed: gradeData.breakdown.valueGrabbed,
      positionBalance: gradeData.breakdown.positionBalance,
      missedOpportunities,
      stackAnalysis,
      topPicks: bestPicks,
      questionablePicks: findQuestionablePicks(userPicks, playerMap),
      selectedStrategies: ['Zero RB', 'Hero RB'], // This should come from draft setup
      improvementAreas
    };
  }
  
  function calculateDraftGrades(userPicks: any[], playerMap: Map<string, any>) {
    let totalValueScore = 0;
    let validPicks = 0;
    
    userPicks.forEach(pick => {
      const player = playerMap.get(pick.playerName);
      if (player && player.adp > 0) {
        const value = (player.adp - pick.pick) / player.adp;
        totalValueScore += Math.max(-1, Math.min(1, value)); // Clamp between -1 and 1
        validPicks++;
      }
    });
    
    const valueScore = validPicks > 0 ? (totalValueScore / validPicks + 1) * 50 : 50; // Convert to 0-100 scale
    
    // Strategy adherence (simplified)
    const strategyScore = calculateStrategyAdherence(userPicks);
    
    // Position balance
    const balanceScore = calculatePositionBalance(userPicks);
    
    const overallScore = (valueScore + strategyScore + balanceScore) / 3;
    
    return {
      score: Math.round(overallScore),
      value: Math.round(valueScore),
      strategy: Math.round(strategyScore),
      balance: Math.round(balanceScore),
      letter: getLetterGrade(overallScore)
    };
  }
  
  function calculateStrategyAdherence(userPicks: any[]) {
    const positions = userPicks.map(p => p.position);
    const rbCount = positions.filter(p => p === 'RB').length;
    const wrCount = positions.filter(p => p === 'WR').length;
    
    // Simple strategy scoring based on draft patterns
    if (rbCount <= 2) return 85; // Zero RB strategy
    if (rbCount >= 4) return 80; // RB heavy
    return 75; // Balanced
  }
  
  function calculatePositionBalance(userPicks: any[]) {
    const positions = userPicks.reduce((acc: any, pick) => {
      acc[pick.position] = (acc[pick.position] || 0) + 1;
      return acc;
    }, {});
    
    const ideal = { QB: 2, RB: 6, WR: 8, TE: 2, K: 1, DST: 1 };
    let deviationSum = 0;
    
    Object.keys(ideal).forEach(pos => {
      const actual = positions[pos] || 0;
      const deviation = Math.abs(actual - ideal[pos]) / ideal[pos];
      deviationSum += deviation;
    });
    
    return Math.max(0, 100 - (deviationSum * 10));
  }
  
  function findBestPicks(userPicks: any[], playerMap: Map<string, any>) {
    return userPicks
      .map(pick => {
        const player = playerMap.get(pick.playerName);
        if (!player || !player.adp) return null;
        
        const value = player.adp - pick.pick;
        let reasoning = '';
        
        if (value >= 20) {
          reasoning = `Excellent value - drafted ${value.toFixed(1)} spots ahead of ADP ${player.adp}. This player was consistently going much later in other drafts.`;
        } else if (value >= 10) {
          reasoning = `Good value pick - got ${pick.playerName} ${value.toFixed(1)} spots before their average draft position. Smart selection.`;
        } else if (pick.position === 'QB' && Math.ceil(pick.pick / 12) >= 8) {
          reasoning = `Late QB strategy executed well. Waited until round ${Math.ceil(pick.pick / 12)} to take a starting quarterback, maximizing value at other positions.`;
        } else if (pick.position === 'TE' && player.tier <= 2) {
          reasoning = `Elite TE secured. Getting a top-tier tight end provides consistent weekly advantage over streaming options.`;
        } else if (value >= 5) {
          reasoning = `Solid value pick - drafted ${value.toFixed(1)} spots ahead of ADP. Good timing on this selection.`;
        } else {
          return null;
        }
        
        return {
          playerName: pick.playerName,
          position: pick.position,
          team: pick.playerTeam,
          round: Math.ceil(pick.pick / 12),
          pick: pick.pick,
          adp: player.adp,
          value: value > 0 ? `+${value.toFixed(1)}` : value.toFixed(1),
          reasoning: reasoning
        };
      })
      .filter(Boolean)
      .sort((a, b) => parseFloat(b.value) - parseFloat(a.value))
      .slice(0, 3);
  }
  
  function findQuestionablePicks(userPicks: any[], playerMap: Map<string, any>) {
    return userPicks
      .map(pick => {
        const player = playerMap.get(pick.playerName);
        if (!player || !player.adp) return null;
        
        const value = player.adp - pick.pick;
        if (value < -10) {
          return {
            playerName: pick.playerName,
            position: pick.position,
            team: pick.playerTeam,
            round: Math.ceil(pick.pick / 12),
            pick: pick.pick,
            adp: player.adp,
            reason: `Reached ${Math.abs(value).toFixed(1)} picks early`
          };
        }
        return null;
      })
      .filter(Boolean)
      .slice(0, 3);
  }
  
  function findMissedOpportunities(userPicks: any[], allPicks: any[], playerMap: Map<string, any>) {
    const missed: any[] = [];
    
    userPicks.forEach(userPick => {
      const pickRange = allPicks.filter((p: any) => 
        Math.abs(p.pick - userPick.pick) <= 3 && 
        p.team !== userPick.team
      );
      
      const betterOptions = pickRange
        .map((pick: any) => {
          const player = playerMap.get(pick.playerName);
          if (!player) return null;
          
          const userPlayer = playerMap.get(userPick.playerName);
          if (!userPlayer) return null;
          
          const pickValue = player.adp - pick.pick;
          const userValue = userPlayer.adp - userPick.pick;
          
          if (pickValue > userValue + 5) {
            return {
              playerName: pick.playerName,
              position: pick.position,
              team: pick.playerTeam,
              round: Math.ceil(pick.pick / 12),
              pick: pick.pick,
              adp: player.adp
            };
          }
          return null;
        })
        .filter(Boolean);
      
      if (betterOptions.length > 0) {
        missed.push({
          round: Math.ceil(userPick.pick / 12),
          userPick: {
            playerName: userPick.playerName,
            position: userPick.position,
            team: userPick.playerTeam,
            round: Math.ceil(userPick.pick / 12),
            pick: userPick.pick,
            adp: playerMap.get(userPick.playerName)?.adp || 0
          },
          betterOptions: betterOptions.slice(0, 2),
          reasoning: `Better value available within ${Math.abs(betterOptions[0].pick - userPick.pick)} picks`
        });
      }
    });
    
    return missed.slice(0, 5);
  }
  
  function analyzeTeamStacks(userPicks: any[], playerMap: Map<string, any>) {
    console.log('🔍 FRESH Stack Analysis - Processing picks:', userPicks.map(p => `${p.playerName}(${p.position},${p.playerTeam})`));
    
    // STEP 1: Group ALL picks by exact playerTeam field (no validation, use as-is)
    const teamGroups: { [team: string]: any[] } = {};
    
    userPicks.forEach(pick => {
      const nflTeam = pick.playerTeam;
      
      if (nflTeam) {
        if (!teamGroups[nflTeam]) {
          teamGroups[nflTeam] = [];
        }
        const player = playerMap.get(pick.playerName);
        
        teamGroups[nflTeam].push({
          playerName: pick.playerName,  // Frontend expects playerName
          name: pick.playerName,        // StackAnalysis component expects name
          position: pick.position,
          round: Math.ceil(pick.pick / 12),
          teamAffiliation: nflTeam,
          pick: pick.pick,
          adp: player?.adp || 0,
          adpDelta: player?.adp ? (player.adp - pick.pick) : 0
        });
      }
    });

    console.log('🔍 Current Team Groups:', Object.entries(teamGroups).map(([team, players]) => 
      `${team}: ${players.map(p => `${p.name}(${p.position})`).join(', ')}`
    ));

    const stacks: any[] = [];
    
    // STEP 2: Authentic 2024 NFL Week 17 matchups - rebuild fresh
    const WEEK17_MATCHUPS = new Map([
      ['WAS', { opponent: 'DAL', context: 'NFC East Rivalry — Division title implications' }],
      ['DAL', { opponent: 'WAS', context: 'NFC East Rivalry — Division title implications' }],
      ['MIN', { opponent: 'DET', context: 'NFC North Battle — Division crown at stake' }],
      ['DET', { opponent: 'MIN', context: 'NFC North Battle — Division crown at stake' }],
      ['KC', { opponent: 'DEN', context: 'AFC West Clash — Mahomes vs Broncos' }],
      ['DEN', { opponent: 'KC', context: 'AFC West Clash — Mahomes vs Broncos' }],
      ['CLE', { opponent: 'PIT', context: 'AFC North Rivalry — Divisional showdown' }],
      ['PIT', { opponent: 'CLE', context: 'AFC North Rivalry — Divisional showdown' }],
      ['IND', { opponent: 'JAX', context: 'AFC South Battle — Division title stakes' }],
      ['JAX', { opponent: 'IND', context: 'AFC South Battle — Division title stakes' }],
      ['MIA', { opponent: 'TB', context: 'Cross-Conference — High-scoring potential' }],
      ['TB', { opponent: 'MIA', context: 'Cross-Conference — High-scoring potential' }],
      ['NYJ', { opponent: 'NE', context: 'AFC East Rivalry — Season finale' }],
      ['NE', { opponent: 'NYJ', context: 'AFC East Rivalry — Season finale' }],
      ['GB', { opponent: 'BAL', context: 'Cross-Conference — Elite QBs face off' }],
      ['BAL', { opponent: 'GB', context: 'Cross-Conference — Elite QBs face off' }],
      ['HOU', { opponent: 'LAC', context: 'Cross-Conference — Young stars showcase' }],
      ['LAC', { opponent: 'HOU', context: 'Cross-Conference — Young stars showcase' }],
      ['ATL', { opponent: 'LAR', context: 'Cross-Conference — High-scoring potential' }],
      ['LAR', { opponent: 'ATL', context: 'Cross-Conference — High-scoring potential' }]
    ]);

    // STEP 3: Check for Week 17 matchup stacks (fresh logic)
    const processedMatchups = new Set<string>();
    
    Object.entries(teamGroups).forEach(([team, players]) => {
      const matchupInfo = WEEK17_MATCHUPS.get(team);
      if (!matchupInfo || players.length === 0) return;
      
      const opponent = matchupInfo.opponent;
      const opponentPlayers = teamGroups[opponent] || [];
      const matchupKey = [team, opponent].sort().join('-');
      
      console.log(`🏆 Week 17 Check: ${team}(${players.length}) vs ${opponent}(${opponentPlayers.length})`);
      
      if (processedMatchups.has(matchupKey)) return;
      processedMatchups.add(matchupKey);
      
      // Only create Week 17 stack if user has players from BOTH teams
      if (players.length > 0 && opponentPlayers.length > 0) {
        console.log(`✅ Week 17 Matchup Stack: ${team} vs ${opponent}`);
        
        stacks.push({
          type: 'Week 17 Matchup',
          players: [...players, ...opponentPlayers],
          strength: 'Elite',
          description: `${team} vs ${opponent} Championship Week — ${matchupInfo.context}`,
          nflTeam: `${team}/${opponent}`
        });
      }
    });
    
    console.log('📊 Week 17 stacks found:', stacks.filter(s => s.type === 'Week 17 Matchup').length);

    // STEP 4: Create individual team stacks for ANY team with 2+ players
    Object.entries(teamGroups).forEach(([team, players]) => {
      if (players.length >= 2) {
        console.log(`🤝 Team Stack: ${team} with ${players.length} players - ${players.map(p => `${p.name}(${p.position})`).join(', ')}`);
        
        const positions = players.map(p => p.position);
        const hasQB = positions.includes('QB');
        const hasRB = positions.includes('RB');
        const hasWR = positions.includes('WR');
        const hasTE = positions.includes('TE');
        
        let strength: 'Elite' | 'Strong' | 'Decent' = 'Decent';
        let description = '';
        
        if (players.length >= 3 && hasQB) {
          strength = 'Elite';
          description = `${team} Super Stack - Elite ceiling potential`;
        } else if (hasQB && (hasWR || hasTE)) {
          strength = 'Strong';
          description = `${team} QB + pass catcher - Strong correlation upside`;
        } else if (hasRB && (hasWR || hasTE)) {
          strength = 'Strong';
          description = `${team} RB + pass catcher - Strong correlation upside`;
        } else {
          strength = 'Decent';
          description = `${team} team correlation - Decent upside potential`;
        }
        
        stacks.push({
          type: 'Team Stack',
          players: players,
          strength: strength,
          description: description,
          nflTeam: team
        });
      }
    });

    console.log('📊 FINAL Stack Analysis Complete:', stacks.length, 'total stacks');
    stacks.forEach(stack => {
      console.log(`📊 ${stack.type}: ${stack.nflTeam} - ${stack.players.map(p => `${p.name}(${p.position})`).join(', ')}`);
    });
    
    return stacks;
  }
  
  function calculateRosterConstruction(userPicks: any[]) {
    return userPicks.reduce((acc: any, pick) => {
      acc[pick.position] = (acc[pick.position] || 0) + 1;
      return acc;
    }, {});
  }
  
  function generateImprovementAreas(gradeData: any, rosterConstruction: any, stackAnalysis: any[]) {
    const areas: string[] = [];
    
    if (gradeData.breakdown?.valueGrabbed < 70) {
      areas.push('Focus on better value picks - several players were drafted above their ADP. Try targeting players in later rounds who provide similar production.');
    }
    
    if (gradeData.breakdown?.positionBalance < 70) {
      areas.push('Improve positional balance - consider the recommended 2QB/6RB/7WR/2TE roster construction for optimal depth.');
    }
    
    if (gradeData.breakdown?.strategyAdherence < 60) {
      areas.push('Better strategy execution - stick to your draft plan and avoid reaches that conflict with your selected approach.');
    }
    
    if (stackAnalysis.length === 0) {
      areas.push('Consider building team stacks for ceiling potential - QB/WR combos from high-scoring offenses can provide weekly upside.');
    }
    
    if ((rosterConstruction.RB || 0) < 4) {
      areas.push('Draft more RB depth for bye weeks and injury protection - running backs have higher injury rates.');
    }
    
    if ((rosterConstruction.WR || 0) < 6) {
      areas.push('Add more WR depth for weekly flexibility - wide receivers provide more consistent scoring floors.');
    }
    
    if ((rosterConstruction.QB || 0) === 1) {
      areas.push('Consider drafting a backup QB for bye week coverage and potential streaming matchups.');
    }
    
    return areas.slice(0, 4);
  }
  
  // Send completed draft data to draftcaster.com dashboard
  async function sendDraftToDashboard(sessionId: string, room: any, allPicks: any[], gradeData: any, userId: string) {
    try {
      // Check for user token in storage
      const userToken = userTokens.get(userId) || process.env.DRAFTCASTER_USER_TOKEN;
      
      if (!userToken) {
        console.log('⚠️ No DraftCaster auth token found for user - draft not synced to dashboard');
        console.log('💡 Users can provide auth token through draft setup interface');
        return;
      }
      
      // Format draft data according to draftcaster.com API specification
      const draftData = {
        tournament: "Mock Draft Simulator",
        draftPosition: room.draftPosition || 1,
        teams: room.teams.map((team: any, index: number) => ({
          name: team.name,
          position: index + 1,
          picks: allPicks
            .filter((pick: any) => pick.team === team.id)
            .map((pick: any) => ({
              playerName: pick.playerName,
              position: pick.position,
              nflTeam: pick.playerTeam,
              overall: pick.pick,
              round: Math.ceil(pick.pick / 12),
              roundPick: ((pick.pick - 1) % 12) + 1
            }))
        })),
        grade: gradeData.overall,
        sessionId: sessionId,
        completedAt: new Date().toISOString()
      };
      
      console.log(`🌐 Sending draft to DraftCaster dashboard: ${sessionId}`);
      
      const response = await fetch('https://draftcaster.com/api/simulator/save-draft', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${userToken}`
        },
        body: JSON.stringify(draftData)
      });
      
      if (response.ok) {
        console.log('✅ Draft successfully synced to DraftCaster dashboard');
      } else {
        const errorText = await response.text();
        console.error(`❌ Failed to sync draft to dashboard: ${response.status} - ${errorText}`);
      }
      
    } catch (error) {
      console.error('❌ Error syncing draft to dashboard:', error);
    }
  }

  // Clean up old drafts for a user, keeping only the most recent 10 completed + 5 active
  async function cleanupOldDrafts(userId: string) {
    try {
      const allRooms = await storage.getAllDraftRooms();
      const userRooms = allRooms
        .filter(room => room.userId === userId)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      
      const completedRooms = userRooms.filter(room => room.status === 'completed');
      const activeRooms = userRooms.filter(room => room.status !== 'completed');
      
      // Keep only the most recent 10 completed drafts
      if (completedRooms.length > 10) {
        const roomsToDelete = completedRooms.slice(10);
        for (const room of roomsToDelete) {
          await storage.deleteDraftRoom(room.id);
          console.log(`🗑️ Cleaned up old completed draft: ${room.roomCode}`);
        }
      }
      
      // Keep only the most recent 5 active/paused drafts
      if (activeRooms.length > 5) {
        const roomsToDelete = activeRooms.slice(5);
        for (const room of roomsToDelete) {
          await storage.deleteDraftRoom(room.id);
          console.log(`🗑️ Cleaned up old active draft: ${room.roomCode}`);
        }
      }
      
      // Clean up drafts older than 30 days
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      const oldRooms = userRooms.filter(room => new Date(room.createdAt) < thirtyDaysAgo);
      for (const room of oldRooms) {
        await storage.deleteDraftRoom(room.id);
        console.log(`🗑️ Cleaned up 30+ day old draft: ${room.roomCode}`);
      }
    } catch (error) {
      console.error('Error cleaning up old drafts:', error);
    }
  }

  return httpServer;
}