import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { insertDraftSchema, insertPlayerSchema, type DraftPick, type DraftTeam } from "@shared/schema";
import { z } from "zod";
import { loadPlayersFromCSV } from './csv-parser';
import path from 'path';

interface WebSocketClient extends WebSocket {
  roomCode?: string;
  userId?: string;
}

interface DraftTimer {
  roomCode: string;
  timeRemaining: number;
  interval?: NodeJS.Timeout;
}

const activeTimers = new Map<string, DraftTimer>();

export async function registerRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);
  
  // WebSocket server for real-time draft updates
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });
  
  wss.on('connection', (ws: WebSocketClient) => {
    console.log('WebSocket client connected');
    
    ws.on('message', async (data) => {
      try {
        const message = JSON.parse(data.toString());
        
        switch (message.type) {
          case 'join_room':
            ws.roomCode = message.roomCode;
            ws.userId = message.userId;
            
            const room = await storage.getDraftRoomByCode(message.roomCode);
            if (room) {
              ws.send(JSON.stringify({
                type: 'room_state',
                data: room
              }));
            }
            break;
            
          case 'make_pick':
            console.log('Received make_pick message:', message);
            await handleDraftPick(message.roomCode, message.playerId, message.userId);
            break;
            
          case 'start_draft':
            // Update room status to active and start timer
            const roomToStart = await storage.getDraftRoomByCode(message.roomCode);
            if (roomToStart) {
              await storage.updateDraftRoom(roomToStart.id, { 
                status: "active",
                currentRound: 1,
                currentPick: 1,
                currentTeam: 1,
                timeRemaining: 30
              });
              
              // Auto-pick for AI teams if needed
              await handleAIDrafting(message.roomCode);
              
              await startDraftTimer(message.roomCode);
              
              // Broadcast room state update
              const updatedRoom = await storage.getDraftRoomByCode(message.roomCode);
              broadcastToRoom(message.roomCode, {
                type: 'room_state',
                ...updatedRoom
              });
            }
            break;
        }
      } catch (error) {
        console.error('WebSocket message error:', error);
      }
    });
    
    ws.on('close', () => {
      console.log('WebSocket client disconnected');
    });
  });

  async function handleDraftPick(roomCode: string, playerId: number, userId: string) {
    console.log('handleDraftPick called with:', { roomCode, playerId, userId });
    
    const room = await storage.getDraftRoomByCode(roomCode);
    const player = await storage.getPlayerById(playerId);
    
    if (!room || !player) {
      console.log('Room or player not found:', { room: !!room, player: !!player });
      return;
    }
    
    console.log('Room status:', room.status, 'Current team:', room.currentTeam);
    
    // Calculate pick details using 0-based indexing
    const currentPickIndex = room.picks.length; // 0-based pick index
    const pickRound = Math.floor(currentPickIndex / 12) + 1; // 1-based round
    const pickNumber = currentPickIndex + 1; // 1-based pick number
    
    const pick: DraftPick = {
      round: pickRound,
      pick: pickNumber,
      team: room.currentTeam,
      playerId: player.id,
      playerName: player.name,
      position: player.position,
      playerTeam: player.team,
      timestamp: new Date().toISOString(),
    };
    
    const updatedPicks = [...room.picks, pick];
    const nextPickIndex = updatedPicks.length; // Next pick index (0-based)
    const { nextRound, nextPick, nextTeam, status } = calculateNextPick(room.currentRound, nextPickIndex, room.currentTeam);
    
    console.log('Updating room with pick:', pick);
    console.log('Next pick info:', { nextRound, nextPick, nextTeam, status });
    
    const updateData: any = {
      picks: updatedPicks,
      currentRound: nextRound,
      currentPick: nextPick,
      currentTeam: nextTeam,
      timeRemaining: 30,
    };
    
    // Mark as completed if draft is done
    if (status === 'completed') {
      updateData.status = 'completed';
    }
    
    await storage.updateDraftRoom(room.id, updateData);
    
    // Broadcast updated room state to all clients
    const updatedRoom = await storage.getDraftRoomByCode(roomCode);
    broadcastToRoom(roomCode, {
      type: 'room_state',
      ...updatedRoom
    });
    
    // If next pick is AI and draft is still active, schedule AI pick
    if (status === 'active' && nextPickIndex < 240) {
      // Check if next team is user by looking at connected clients
      const userTeams = new Set();
      wss.clients.forEach((client: WebSocketClient) => {
        if (client.roomCode === roomCode && client.userId && !client.userId.startsWith('ai_')) {
          // Extract user team from any stored state
          userTeams.add(nextTeam); // Assume user controls the next team if they're connected
        }
      });
      
      const nextTeamIsUser = userTeams.has(nextTeam);
      
      if (!nextTeamIsUser) {
        // Schedule AI pick after a short delay
        setTimeout(() => {
          handleAIDrafting(roomCode);
        }, 1500); // 1.5 second delay for realistic feel
      } else {
        // Reset timer for user's turn
        await startDraftTimer(roomCode);
      }
    }
  }

  // Snake draft logic based on pick index (0-239)
  function getCurrentTeamIndex(pickIndex: number): number {
    const NUM_TEAMS = 12;
    const round = Math.floor(pickIndex / NUM_TEAMS);
    const inRound = pickIndex % NUM_TEAMS;
    // Odd rounds (0-indexed) go left-to-right, even go right-to-left (snake)
    return round % 2 === 0 ? inRound : NUM_TEAMS - 1 - inRound;
  }

  function getTeamFromPickIndex(pickIndex: number): number {
    return getCurrentTeamIndex(pickIndex) + 1; // Convert to 1-based team number
  }

  function calculateNextPick(currentRound: number, currentPick: number, currentTeam: number) {
    const nextPickIndex = currentPick;
    
    // Check if draft is complete (240 total picks)
    if (nextPickIndex >= 240) {
      return { nextRound: 21, nextPick: 241, nextTeam: 1, status: 'completed' };
    }
    
    const nextTeam = getTeamFromPickIndex(nextPickIndex);
    const nextRound = Math.floor(nextPickIndex / 12) + 1;
    
    return { 
      nextRound, 
      nextPick: nextPickIndex + 1, 
      nextTeam, 
      status: nextPickIndex >= 240 ? 'completed' : 'active' 
    };
  }

  async function startDraftTimer(roomCode: string) {
    // Clear existing timer
    const existingTimer = activeTimers.get(roomCode);
    if (existingTimer?.interval) {
      clearInterval(existingTimer.interval);
    }
    
    const timer: DraftTimer = {
      roomCode,
      timeRemaining: 30,
    };
    
    timer.interval = setInterval(async () => {
      timer.timeRemaining--;
      
      if (timer.timeRemaining <= 0) {
        // Auto-pick best available player
        await handleAutoPick(roomCode);
        clearInterval(timer.interval!);
        activeTimers.delete(roomCode);
      } else {
        // Broadcast time update
        broadcastToRoom(roomCode, {
          type: 'timer_update',
          data: { timeRemaining: timer.timeRemaining }
        });
      }
    }, 1000);
    
    activeTimers.set(roomCode, timer);
  }

  async function handleAutoPick(roomCode: string) {
    const room = await storage.getDraftRoomByCode(roomCode);
    if (!room) return;
    
    const allPlayers = await storage.getAllPlayers();
    const draftedPlayerIds = new Set(room.picks.map(p => p.playerId));
    const availablePlayers = allPlayers.filter(p => !draftedPlayerIds.has(p.id));
    
    if (availablePlayers.length > 0) {
      const bestPlayer = availablePlayers[0]; // Best available by ADP
      await handleDraftPick(roomCode, bestPlayer.id, 'auto');
    }
  }

  async function handleAIDrafting(roomCode: string) {
    const room = await storage.getDraftRoomByCode(roomCode);
    if (!room || room.status !== 'active') return;
    
    // Check if current team needs AI pick
    while (room.currentTeam <= 2 && room.picks.length < 240) {
      const allPlayers = await storage.getAllPlayers();
      const draftedPlayerIds = new Set(room.picks.map(p => p.playerId));
      const availablePlayers = allPlayers.filter(p => !draftedPlayerIds.has(p.id));
      
      if (availablePlayers.length > 0) {
        const bestPlayer = availablePlayers[0];
        await handleDraftPick(roomCode, bestPlayer.id, `ai_team_${room.currentTeam}`);
        
        // Get updated room state
        const updatedRoom = await storage.getDraftRoomByCode(roomCode);
        if (!updatedRoom || updatedRoom.currentTeam > 2) break;
        Object.assign(room, updatedRoom);
      } else {
        break;
      }
    }
  }

  function broadcastToRoom(roomCode: string, message: any) {
    wss.clients.forEach((client: WebSocketClient) => {
      if (client.roomCode === roomCode && client.readyState === WebSocket.OPEN) {
        client.send(JSON.stringify(message));
      }
    });
  }

  // API Routes
  
  // Get all players
  app.get("/api/players", async (req, res) => {
    try {
      const players = await storage.getAllPlayers();
      res.json(players);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch players" });
    }
  });

  // Update ADP data
  app.post("/api/players/bulk-update", async (req, res) => {
    try {
      const playersData = z.array(insertPlayerSchema).parse(req.body);
      await storage.bulkUpdatePlayers(playersData);
      res.json({ message: "Players updated successfully" });
    } catch (error) {
      res.status(400).json({ message: "Invalid player data" });
    }
  });

  // Create new draft room
  app.post("/api/draft-rooms", async (req, res) => {
    try {
      const roomCode = Math.random().toString(36).substr(2, 8).toUpperCase();
      
      const teams: DraftTeam[] = Array.from({ length: 12 }, (_, i) => ({
        id: i + 1,
        name: `Team ${i + 1}`,
        isUser: false,
        picks: [],
      }));
      
      const room = await storage.createDraftRoom({
        roomCode,
        status: "waiting",
        currentRound: 1,
        currentPick: 1,
        currentTeam: 1,
        timeRemaining: 30,
        picks: [],
        teams,
      });
      
      res.json(room);
    } catch (error) {
      console.error('Failed to create draft room:', error);
      res.status(500).json({ message: "Failed to create draft room" });
    }
  });

  // Get draft room by code
  app.get("/api/draft-rooms/:code", async (req, res) => {
    try {
      const room = await storage.getDraftRoomByCode(req.params.code);
      if (!room) {
        return res.status(404).json({ message: "Draft room not found" });
      }
      res.json(room);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch draft room" });
    }
  });

  // Create draft
  app.post("/api/drafts", async (req, res) => {
    try {
      const draftData = insertDraftSchema.parse(req.body);
      const draft = await storage.createDraft(draftData);
      res.json(draft);
    } catch (error) {
      res.status(400).json({ message: "Invalid draft data" });
    }
  });

  // Get user drafts
  app.get("/api/drafts/user/:userId", async (req, res) => {
    try {
      const drafts = await storage.getDraftsByUserId(req.params.userId);
      res.json(drafts);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch drafts" });
    }
  });

  // Update draft
  app.patch("/api/drafts/:id", async (req, res) => {
    try {
      const draftData = insertDraftSchema.partial().parse(req.body);
      const draft = await storage.updateDraft(parseInt(req.params.id), draftData);
      if (!draft) {
        return res.status(404).json({ message: "Draft not found" });
      }
      res.json(draft);
    } catch (error) {
      res.status(400).json({ message: "Invalid draft data" });
    }
  });

  // Delete draft
  app.delete("/api/drafts/:id", async (req, res) => {
    try {
      const success = await storage.deleteDraft(parseInt(req.params.id));
      if (!success) {
        return res.status(404).json({ message: "Draft not found" });
      }
      res.json({ message: "Draft deleted successfully" });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete draft" });
    }
  });

  return httpServer;
}
