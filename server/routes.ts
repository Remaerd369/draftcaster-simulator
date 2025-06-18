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
    const { nextRound, nextPick, nextTeam, status } = calculateNextPick(nextPickIndex);
    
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
    
    // Check turn after pick is made
    const currentTeamIndex = getCurrentTeamIndex(updatedRoom?.currentPick || 0);
    const currentTeam = updatedRoom?.teams?.[currentTeamIndex];
    
    console.log(`🎯 After pick - Current pick ${updatedRoom?.currentPick}, team ${currentTeamIndex + 1}, isUser: ${currentTeam?.isUser}`);
    
    if (currentTeam?.isUser && updatedRoom?.status === 'active') {
      console.log(`⏸️ USER TURN detected - Starting 30s timer for pick ${updatedRoom.currentPick + 1}`);
      // Update room with timer 
      await storage.updateDraftRoom(updatedRoom.id, {
        timeRemaining: 30
      });
      // Start the actual countdown timer
      startDraftTimer(roomCode);
      broadcastToRoom(roomCode, {
        type: 'user_turn',
        timeRemaining: 30,
        currentPick: updatedRoom.currentPick
      });
    } else if (currentTeam && !currentTeam.isUser && updatedRoom?.status === 'active') {
      console.log(`🤖 AI TURN - Continuing AI drafting for pick ${updatedRoom.currentPick + 1}`);
      setTimeout(() => {
        handleAIDrafting(roomCode);
      }, 500);
    }
  }

  // Snake draft logic based on pick index (0-239)
  function getCurrentTeamIndex(pickIndex: number): number {
    const NUM_TEAMS = 12;
    const round = Math.floor(pickIndex / NUM_TEAMS);
    const positionInRound = pickIndex % NUM_TEAMS;
    
    // Round 0,2,4... (1st,3rd,5th...) go 0-11 (teams 1-12)
    // Round 1,3,5... (2nd,4th,6th...) go 11-0 (teams 12-1) - SNAKE BACK
    return round % 2 === 0 ? positionInRound : NUM_TEAMS - 1 - positionInRound;
  }

  function getTeamFromPickIndex(pickIndex: number): number {
    return getCurrentTeamIndex(pickIndex) + 1; // Convert to 1-based team number
  }

  function calculateNextPick(currentPickIndex: number) {
    // Check if draft is complete (240 total picks)
    if (currentPickIndex >= 240) {
      return { nextRound: 21, nextPick: 241, nextTeam: 1, status: 'completed' };
    }
    
    const nextTeam = getTeamFromPickIndex(currentPickIndex);
    const nextRound = Math.floor(currentPickIndex / 12) + 1;
    
    return { 
      nextRound, 
      nextPick: currentPickIndex + 1, 
      nextTeam, 
      status: currentPickIndex >= 240 ? 'completed' : 'active' 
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
      
      // Update room with remaining time
      const currentRoom = await storage.getDraftRoomByCode(roomCode);
      if (currentRoom) {
        await storage.updateDraftRoom(currentRoom.id, {
          timeRemaining: timer.timeRemaining
        });
      }
      
      console.log(`⏰ Timer: ${timer.timeRemaining}s remaining for user pick in ${roomCode}`);
      
      // Auto-pick when timer expires
      if (timer.timeRemaining <= 0) {
        console.log(`⏰ Timer expired! Auto-picking for user in room ${roomCode}...`);
        clearInterval(timer.interval!);
        activeTimers.delete(roomCode);
        await handleAutoPick(roomCode);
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

    // Get all players and filter available ones
    const allPlayers = await storage.getAllPlayers();
    const draftedPlayerIds = new Set(room.picks.map(p => p.playerId));
    const availablePlayers = allPlayers.filter(p => !draftedPlayerIds.has(p.id));
    
    if (availablePlayers.length === 0) return;

    // Calculate current team's roster composition
    const teamPicks = room.picks.filter(p => p.team === room.currentTeam);
    const positionCounts = {
      QB: teamPicks.filter(p => p.position === 'QB').length,
      RB: teamPicks.filter(p => p.position === 'RB').length,
      WR: teamPicks.filter(p => p.position === 'WR').length,
      TE: teamPicks.filter(p => p.position === 'TE').length,
    };

    // Sort available players by ADP (lower is better)
    availablePlayers.sort((a, b) => {
      // Players with ADP 0 go to the end
      if (a.adp === 0 && b.adp > 0) return 1;
      if (a.adp > 0 && b.adp === 0) return -1;
      if (a.adp === 0 && b.adp === 0) return a.name.localeCompare(b.name);
      return a.adp - b.adp;
    });

    // Smart AI drafting logic
    let selectedPlayer;
    const currentRound = Math.floor(room.picks.length / 12) + 1;

    // Early rounds (1-5): prioritize top ADP with slight position balance
    if (currentRound <= 5) {
      const topPlayers = availablePlayers.slice(0, Math.min(5, availablePlayers.length));
      
      // If we have no QB and there's a top QB available, consider it
      if (positionCounts.QB === 0) {
        const topQB = topPlayers.find(p => p.position === 'QB');
        if (topQB && topQB.adp <= 50) {
          selectedPlayer = topQB;
        }
      }
      
      // Otherwise, pick best available
      if (!selectedPlayer) {
        selectedPlayer = topPlayers[0];
      }
    }
    // Mid rounds (6-15): balance positions while following ADP
    else if (currentRound <= 15) {
      const topPlayers = availablePlayers.slice(0, Math.min(10, availablePlayers.length));
      
      // Ensure we have at least 1 QB by round 10
      if (currentRound >= 8 && positionCounts.QB === 0) {
        const availableQBs = topPlayers.filter(p => p.position === 'QB');
        if (availableQBs.length > 0) {
          selectedPlayer = availableQBs[0];
        }
      }
      
      // Look for positional needs
      if (!selectedPlayer) {
        // Prefer RB/WR in middle rounds
        const skillPositions = topPlayers.filter(p => ['RB', 'WR'].includes(p.position));
        selectedPlayer = skillPositions.length > 0 ? skillPositions[0] : topPlayers[0];
      }
    }
    // Late rounds (16-20): fill roster gaps, target upside
    else {
      const topPlayers = availablePlayers.slice(0, Math.min(15, availablePlayers.length));
      
      // Ensure we have at least 1 of each position
      const neededPositions = ['QB', 'RB', 'WR', 'TE'].filter(pos => positionCounts[pos as keyof typeof positionCounts] === 0);
      
      if (neededPositions.length > 0) {
        for (const position of neededPositions) {
          const positionPlayer = topPlayers.find(p => p.position === position);
          if (positionPlayer) {
            selectedPlayer = positionPlayer;
            break;
          }
        }
      }
      
      // Otherwise pick best available
      if (!selectedPlayer) {
        selectedPlayer = topPlayers[0];
      }
    }

    // Fallback to best available
    if (!selectedPlayer) {
      selectedPlayer = availablePlayers[0];
    }

    // Make the pick
    await handleDraftPick(roomCode, selectedPlayer.id, `ai_team_${room.currentTeam}`);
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

  // Alternative route for draft rooms (used by polling)
  app.get("/api/draft/rooms/:roomCode", async (req, res) => {
    try {
      const { roomCode } = req.params;
      const room = await storage.getDraftRoomByCode(roomCode);
      
      if (!room) {
        return res.status(404).json({ message: "Room not found" });
      }
      
      res.setHeader('Content-Type', 'application/json');
      res.json(room);
    } catch (error) {
      console.error("Failed to get draft room:", error);
      res.status(500).json({ message: "Failed to get draft room" });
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

  // Make a draft pick
  app.post("/api/draft/pick", async (req, res) => {
    try {
      const { roomCode, playerId, userId } = req.body;
      console.log('📥 Draft pick request:', { roomCode, playerId, userId });
      
      await handleDraftPick(roomCode, playerId, userId);
      res.json({ success: true });
    } catch (error) {
      console.error('❌ Draft pick failed:', error);
      res.status(500).json({ message: "Failed to make pick" });
    }
  });

  // Create new mock draft session
  app.post("/api/draft/start", async (req, res) => {
    console.log('🚀 /api/draft/start called with body:', req.body);
    
    try {
      const { username, draftPosition, setupOptions } = req.body;
      console.log('📋 Extracted params:', { username, draftPosition, setupOptions });
      
      if (!username || !draftPosition || draftPosition < 1 || draftPosition > 12) {
        console.log('❌ Invalid parameters');
        return res.status(400).json({ message: "Invalid username or draft position" });
      }

      const sessionId = Math.random().toString(36).substr(2, 8).toUpperCase();
      console.log('🎲 Generated sessionId:', sessionId);
      
      const players = await storage.getAllPlayers();
      console.log('📊 Retrieved players count:', players.length);
      
      // Create teams array - user gets specified position
      const teams = Array.from({ length: 12 }, (_, i) => ({
        id: i + 1,
        name: i === draftPosition - 1 ? username : `Team ${i + 1}`,
        picks: [],
        isUser: i === draftPosition - 1
      }));
      console.log('👥 Created teams array with user at position:', draftPosition);

      const roomData = {
        roomCode: sessionId,
        status: 'active' as const,
        currentRound: 1,
        currentPick: 1,
        currentTeam: 1,
        timeRemaining: 30,
        picks: [],
        teams,
      };
      
      console.log('💾 Creating draft room with data:', roomData);
      const room = await storage.createDraftRoom(roomData);
      console.log('✅ Draft room created:', room.id);
      
      // Auto-draft AI teams until it's the user's turn
      console.log('🤖 Starting AI auto-drafting until user turn...');
      await advanceToUserTurn(sessionId, draftPosition - 1);
      console.log('✅ AI auto-drafting completed');
      
      // Get updated room state after AI drafting
      const updatedRoom = await storage.getDraftRoomByCode(sessionId);
      const availablePlayers = await getAvailablePlayersForRoom(sessionId);
      console.log('📊 Final state - picks made:', updatedRoom?.picks.length, 'available players:', availablePlayers.length);

      const response = {
        sessionId,
        teams: updatedRoom?.teams || teams,
        playerPool: availablePlayers,
        currentPick: updatedRoom?.picks.length || 0,
        userTeamIndex: draftPosition - 1,
        status: updatedRoom?.status || 'active',
        setupOptions
      };
      
      console.log('📤 Sending response with keys:', Object.keys(response));
      res.json(response);
      
      // Start advancing to user's turn
      setTimeout(() => {
        advanceToUserTurn(sessionId, draftPosition - 1);
      }, 1000);
    } catch (error) {
      console.error('❌ Failed to start draft:', error);
      res.status(500).json({ message: "Failed to start draft" });
    }
  });

  // Advanced AI drafting to move to user's turn
  async function advanceToUserTurn(sessionId: string, userTeamIndex: number) {
    const room = await storage.getDraftRoomByCode(sessionId);
    if (!room || room.status !== 'active') return;

    let currentPickIndex = room.picks.length;
    
    // Keep auto-drafting until it's user's turn or draft is complete
    while (currentPickIndex < 240) {
      const currentTeamIndex = getCurrentTeamIndex(currentPickIndex);
      
      console.log(`🔍 Pick ${currentPickIndex + 1}: team ${currentTeamIndex + 1}, user team ${userTeamIndex + 1}`);
      
      // If it's the user's turn, stop and start timer
      if (currentTeamIndex === userTeamIndex) {
        console.log(`⏸️ USER TURN reached at pick ${currentPickIndex + 1}, team ${currentTeamIndex + 1} - STOPPING AI`);
        // Update the room to indicate user's turn with timer
        await storage.updateDraftRoom(room.id, {
          currentPick: currentPickIndex,
          timeRemaining: 30
        });
        
        // Start the 30-second timer for user
        startDraftTimer(sessionId);
        return; // STOP HERE - User needs to pick
      }
      
      // Get available players
      const allPlayers = await storage.getAllPlayers();
      const draftedPlayerIds = new Set(room.picks.map(p => p.playerId));
      const availablePlayers = allPlayers
        .filter(p => !draftedPlayerIds.has(p.id))
        .sort((a, b) => {
          if (a.adp === 0 && b.adp > 0) return 1;
          if (a.adp > 0 && b.adp === 0) return -1;
          if (a.adp === 0 && b.adp === 0) return a.name.localeCompare(b.name);
          return a.adp - b.adp;
        });

      if (availablePlayers.length === 0) break;

      // Calculate team's needs (currentTeamIndex is 0-based, but team IDs in picks are 1-based)
      const teamPicks = room.picks.filter(p => p.team === currentTeamIndex + 1);
      const positionCounts = {
        QB: teamPicks.filter(p => p.position === 'QB').length,
        RB: teamPicks.filter(p => p.position === 'RB').length,
        WR: teamPicks.filter(p => p.position === 'WR').length,
        TE: teamPicks.filter(p => p.position === 'TE').length,
      };

      // Smart AI selection
      let selectedPlayer = availablePlayers[0]; // Default to best available
      const currentRound = Math.floor(currentPickIndex / 12) + 1;

      // Follow authentic DraftKings ADP strictly with minimal position adjustment
      if (currentRound <= 3) {
        // Round 1-3: Pure ADP (Chase, Barkley, Jefferson, Bijan, Gibbs, CeeDee...)
        selectedPlayer = availablePlayers[0];
      } else if (currentRound <= 8) {
        // Round 4-8: ADP with minimal QB consideration
        if (positionCounts.QB === 0 && currentRound >= 6) {
          const eliteQBs = availablePlayers.filter(p => p.position === 'QB' && p.adp <= 50);
          if (eliteQBs.length > 0) selectedPlayer = eliteQBs[0];
          else selectedPlayer = availablePlayers[0];
        } else {
          selectedPlayer = availablePlayers[0]; // Best available by ADP
        }
      } else if (currentRound <= 12) {
        // Round 9-12: Must have QB by end
        if (positionCounts.QB === 0) {
          const qbs = availablePlayers.filter(p => p.position === 'QB');
          if (qbs.length > 0) selectedPlayer = qbs[0];
        } else {
          selectedPlayer = availablePlayers[0];
        }
      } else {
        // Round 13+: Fill roster needs
        const needs: string[] = [];
        if (positionCounts.QB === 0) needs.push('QB');
        if (positionCounts.RB < 2) needs.push('RB');
        if (positionCounts.WR < 3) needs.push('WR');
        if (positionCounts.TE === 0) needs.push('TE');
        
        if (needs.length > 0) {
          const needPlayers = availablePlayers.filter(p => needs.includes(p.position));
          selectedPlayer = needPlayers.length > 0 ? needPlayers[0] : availablePlayers[0];
        } else {
          selectedPlayer = availablePlayers[0];
        }
      }

      // Make the AI pick
      await handleDraftPick(sessionId, selectedPlayer.id, `ai_team_${currentTeamIndex + 1}`);
      
      // Update for next iteration
      const updatedRoom = await storage.getDraftRoomByCode(sessionId);
      if (!updatedRoom) break;
      
      Object.assign(room, updatedRoom);
      currentPickIndex = room.picks.length;
      
      // Small delay to prevent overwhelming the system
      await new Promise(resolve => setTimeout(resolve, 50));
    }
  }

  // Helper functions
  async function getAvailablePlayersForRoom(sessionId: string) {
    const room = await storage.getDraftRoomByCode(sessionId);
    const allPlayers = await storage.getAllPlayers();
    const draftedPlayerIds = new Set(room?.picks.map(p => p.playerId) || []);
    
    return allPlayers
      .filter(p => !draftedPlayerIds.has(p.id))
      .sort((a, b) => {
        if (a.adp === 0 && b.adp > 0) return 1;
        if (a.adp > 0 && b.adp === 0) return -1;
        if (a.adp === 0 && b.adp === 0) return a.name.localeCompare(b.name);
        return a.adp - b.adp;
      });
  }

  function generateCSVExport(room: any) {
    const headers = ['Round', 'Pick', 'Team', 'Player', 'Position', 'NFL Team'];
    const rows = room.picks.map((pick: any) => [
      Math.floor((pick.pick - 1) / 12) + 1,
      pick.pick,
      pick.team,
      pick.playerName,
      pick.position,
      pick.playerTeam
    ]);
    
    return [headers, ...rows].map(row => row.join(',')).join('\n');
  }

  return httpServer;
}
