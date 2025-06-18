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
  function getSnakeTeamIndex(pickIndex: number): number {
    // pickIndex is 0-based
    const round = Math.floor(pickIndex / NUM_TEAMS);
    const pos = pickIndex % NUM_TEAMS;
    return round % 2 === 0 ? pos : (NUM_TEAMS - 1 - pos);
  }

  function getSnakeTeamNumber(pickIndex: number): number {
    return getSnakeTeamIndex(pickIndex) + 1; // 1-based team number
  }

  function getSnakeTeamIndex(pickIndex: number): number {
    const round = Math.floor(pickIndex / 12);
    const position = pickIndex % 12;
    
    if (round % 2 === 0) {
      // Even rounds (0,2,4...): picks go 1-12 (teams 0-11)
      return position;
    } else {
      // Odd rounds (1,3,5...): picks go 12-1 (teams 11-0)
      return 11 - position;
    }
  }

  function getCurrentPickTeam(room: any): number {
    return getSnakeTeamIndex(room.picks.length);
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

    // Enforce correct team (snake logic)
    const currentTeamIndex = getSnakeTeamIndex(room.picks.length);
    const team = room.teams[currentTeamIndex];

    const pick: DraftPick = {
      round: Math.floor(room.picks.length / NUM_TEAMS) + 1,
      pick: room.picks.length + 1,
      team: currentTeamIndex + 1,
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
      const nextPickIndex = updatedPicks.length; // 0-based index for next pick
      const nextTeamIndex = getSnakeTeamIndex(nextPickIndex);
      const nextTeam = updatedRoom.teams[nextTeamIndex];
      
      if (nextTeam && !nextTeam.isUser) {
        console.log(`📋 Next pick ${nextPickIndex + 1} is Team ${nextTeamIndex + 1} (AI) - continuing auto-draft`);
        setTimeout(() => handleAIAutoPick(roomCode), 800);
      } else if (nextTeam?.isUser) {
        console.log(`🎯 Next pick ${nextPickIndex + 1} is Team ${nextTeamIndex + 1} (USER) - waiting for user input`);
      }
    }
  }

  // --- AI Auto-pick Logic ---
  async function handleAIAutoPick(roomCode: string) {
    const room = await storage.getDraftRoomByCode(roomCode);
    if (!room || room.status !== 'active') return;
    const draftedIds = new Set(room.picks.map((p: any) => p.playerId));
    const allPlayers = await storage.getAllPlayers();
    const available = allPlayers.filter(p => !draftedIds.has(p.id));
    if (!available.length) return;
    // Strictly best available by ADP, fallback alphabetical
    available.sort((a, b) => {
      if (a.adp === 0 && b.adp > 0) return 1;
      if (a.adp > 0 && b.adp === 0) return -1;
      if (a.adp === 0 && b.adp === 0) return a.name.localeCompare(b.name);
      return a.adp - b.adp;
    });
    console.log(`🤖 AI drafting: ${available[0].name} (ADP ${available[0].adp})`);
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
      let pickIndex = 0;
      while (pickIndex < TOTAL_PICKS) {
        const currentTeamIndex = getSnakeTeamIndex(pickIndex);
        
        // Stop when it's user's turn
        if (currentTeamIndex === userTeamIndex) {
          console.log(`🛑 Stopping auto-draft at pick ${pickIndex + 1} - User's turn (Team ${userTeamIndex + 1})`);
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
        
        console.log(`🤖 Auto-drafting pick ${pickIndex + 1} for Team ${currentTeamIndex + 1}: ${availablePlayers[0].name}`);
        await handleDraftPick(sessionId, availablePlayers[0].id, 'ai');
        pickIndex++;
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