import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { insertDraftSchema, insertPlayerSchema, type DraftPick, type DraftTeam } from "@shared/schema";
import { z } from "zod";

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
    const room = await storage.getDraftRoomByCode(roomCode);
    if (!room || room.status !== 'active') return;
    
    // Check if current pick is user's turn - if so, STOP
    const currentPickNumber = room.picks.length + 1;
    const currentTeamNumber = getSnakeTeamIndex(currentPickNumber, 12);
    const userTeam = room.teams.find(t => t.isUser);
    
    if (userTeam && currentTeamNumber === userTeam.id) {
      console.log(`🛑 AI auto-pick stopped - Pick ${currentPickNumber} is USER team ${userTeam.id}`);
      return;
    }
    
    const draftedIds = new Set(room.picks.map((p: any) => p.playerId));
    const allPlayers = await storage.getAllPlayers();
    const available = allPlayers.filter(p => !draftedIds.has(p.id));
    if (!available.length) return;
    
    // Best available by ADP
    available.sort((a, b) => {
      if (a.adp === 0 && b.adp > 0) return 1;
      if (a.adp > 0 && b.adp === 0) return -1;
      if (a.adp === 0 && b.adp === 0) return a.name.localeCompare(b.name);
      return a.adp - b.adp;
    });
    
    console.log(`🤖 AI drafting pick ${currentPickNumber} for Team ${currentTeamNumber}: ${available[0].name} (ADP ${available[0].adp})`);
    await handleDraftPick(roomCode, available[0].id, 'AI');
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

      // Save draft state to drafts table
      const savedDraft = await storage.createDraft({
        sessionId: sessionId,
        status: "paused",
        picks: room.picks,
        teams: room.teams,
        currentPick: room.picks.length + 1,
        userTeamIndex: userTeamIndex,
        strategies: [], // Could be enhanced to save user's selected strategies
        teamStacks: [],
        w17Matchups: []
      });

      // Update room status to paused
      await storage.updateDraftRoom(room.id, {
        status: "paused"
      });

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
      const draft = await storage.getDraftById(draftId);
      
      if (!draft || draft.status !== "paused") {
        return res.status(404).json({ error: "Draft not found or not pausable" });
      }

      // Create new room from saved draft
      const newRoom = await storage.createDraftRoom({
        roomCode: draft.sessionId + "_resumed",
        status: "active",
        currentPick: draft.currentPick || 1,
        currentTeam: getSnakeTeamIndex(draft.currentPick || 1, 12),
        picks: draft.picks || [],
        teams: draft.teams || []
      });

      res.json({
        success: true,
        sessionId: newRoom.roomCode,
        resumedFrom: draft.currentPick
      });
    } catch (error) {
      console.error('Resume draft error:', error);
      res.status(500).json({ error: "Failed to resume draft" });
    }
  });

  // Get saved drafts for user
  app.get("/api/drafts/saved", async (req, res) => {
    try {
      const drafts = await storage.getDraftsByUserId("user"); // Could be enhanced with real user ID
      const pausedDrafts = drafts.filter(d => d.status === "paused");
      
      res.json(pausedDrafts.map(draft => ({
        id: draft.id,
        sessionId: draft.sessionId,
        currentPick: draft.currentPick,
        totalPicks: draft.picks?.length || 0,
        createdAt: draft.createdAt,
        updatedAt: draft.updatedAt
      })));
    } catch (error) {
      console.error('Get saved drafts error:', error);
      res.status(500).json({ error: "Failed to get saved drafts" });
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
        isUser: i === draftPosition - 1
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
        
        // Best available by ADP
        availablePlayers.sort((a, b) => {
          if (a.adp === 0 && b.adp > 0) return 1;
          if (a.adp > 0 && b.adp === 0) return -1;
          return a.adp - b.adp;
        });
        
        console.log(`🤖 Auto-drafting pick ${pickNumber} for Team ${currentTeamNumber}: ${availablePlayers[0].name}`);
        await handleDraftPick(sessionId, availablePlayers[0].id, 'ai');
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
        playerPool: availablePlayers,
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
      await handleDraftPick(roomCode, playerId, userId);
      res.json({ success: true });
    } catch (e) {
      res.status(500).json({ message: "Failed to make pick" });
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

  return httpServer;
}