import { WebSocketServer, WebSocket } from "ws";
import type { Server } from "http";
import { storage } from "../storage";
import { getSnakeTeamIndex, createDraftPick, isDraftComplete, getUserPicksFromDraft, TOTAL_PICKS } from "../lib/draftUtils";
import { makeStrategicPick } from "../lib/aiDraftStrategies";
import { calculateDraftGrade } from "../lib/draftAnalysis";

interface WebSocketClient extends WebSocket {
  roomCode?: string;
  userId?: string;
}

export function setupWebSocket(httpServer: Server): WebSocketServer {
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });

  function broadcastToRoom(roomCode: string, message: any) {
    wss.clients.forEach((client: WebSocketClient) => {
      if (client.roomCode === roomCode && client.readyState === WebSocket.OPEN) {
        client.send(JSON.stringify(message));
      }
    });
  }

  async function handleDraftPick(roomCode: string, playerId: number, userId: string) {
    const room = await storage.getDraftRoomByCode(roomCode);
    const player = await storage.getPlayerById(playerId);
    if (!room || !player) return;

    // Prevent duplicate player picks
    const draftedIds = new Set(room.picks.map((p: any) => p.playerId));
    if (draftedIds.has(player.id)) return;

    // Enforce correct team (snake logic)
    const pickNumber = room.picks.length + 1;
    const currentTeamNumber = getSnakeTeamIndex(pickNumber, 12);
    
    const pick = createDraftPick(pickNumber, player, currentTeamNumber);
    const updatedPicks = [...room.picks, pick];
    const status = isDraftComplete(updatedPicks) ? 'completed' : 'active';

    await storage.updateDraftRoom(room.id, {
      picks: updatedPicks,
      status,
    });

    // If draft is complete, save permanent record
    if (status === 'completed') {
      await saveDraftCompletion(room, updatedPicks, roomCode);
    }

    const updatedRoom = await storage.getDraftRoomByCode(roomCode);
    broadcastToRoom(roomCode, { type: 'room_state', ...updatedRoom });

    console.log(`🎯 Pick ${pick.pick}: ${player.name} → Team ${pick.team}`);

    // Continue AI drafting if needed
    if (updatedRoom && !isDraftComplete(updatedPicks) && updatedRoom.status === 'active') {
      const nextPickNumber = updatedPicks.length + 1;
      const nextTeamNumber = getSnakeTeamIndex(nextPickNumber, 12);
      const userTeam = updatedRoom.teams.find(t => t.isUser);
      
      if (userTeam && nextTeamNumber !== userTeam.id) {
        setTimeout(() => handleAIAutoPick(roomCode), 1000);
      }
    }
  }

  async function handleAIAutoPick(roomCode: string) {
    const room = await storage.getDraftRoomByCode(roomCode);
    if (!room || isDraftComplete(room.picks)) return;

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
      pickNumber,
      currentRoster,
      availablePlayers,
      Math.ceil(pickNumber / 12),
      currentTeam.strategy || 'Balanced'
    );

    if (selectedPlayer) {
      await handleDraftPick(roomCode, selectedPlayer.id, 'AI');
    }
  }

  async function saveDraftCompletion(room: any, updatedPicks: any[], roomCode: string) {
    console.log('🎉 Draft completed! Saving permanent record...');
    
    const userTeam = room.teams.find(t => t.isUser);
    if (!userTeam) return;

    const userPicks = getUserPicksFromDraft(updatedPicks, userTeam.id);
    console.log(`💾 Saving completed draft with ${userPicks.length} user picks`);
    
    try {
      const userDraftPosition = userTeam.id || room.draftPosition || 1;
      const actualUserId = room.userId || 'user';
      
      // Calculate final grade
      const allPlayers = await storage.getAllPlayers();
      const gradeData = calculateDraftGrade(userPicks, allPlayers);
      
      // Create permanent draft record
      await storage.createDraft({
        sessionId: roomCode,
        draftPosition: userDraftPosition,
        userId: actualUserId,
        teams: Array.isArray(room.teams) ? room.teams : [],
        picks: Array.isArray(updatedPicks) ? updatedPicks : [],
        strategies: [],
        teamStacks: [],
        matchupStacks: [],
        status: 'completed',
        grade: gradeData.overall,
        isGuided: false, // Will be set based on token presence
        completedAt: new Date()
      });
      
      console.log('✅ Completed draft saved successfully');
    } catch (error) {
      console.error('❌ Failed to save completed draft:', error);
    }
  }

  wss.on('connection', (ws: WebSocketClient) => {
    console.log('🔌 New WebSocket connection');

    ws.on('message', async (message) => {
      try {
        const data = JSON.parse(message.toString());
        
        switch (data.type) {
          case 'join_room':
            ws.roomCode = data.roomCode;
            ws.userId = data.userId;
            console.log(`👤 User ${data.userId} joined room ${data.roomCode}`);
            
            const room = await storage.getDraftRoomByCode(data.roomCode);
            if (room) {
              ws.send(JSON.stringify({ type: 'room_state', ...room }));
            }
            break;
            
          case 'draft_pick':
            if (ws.roomCode) {
              await handleDraftPick(ws.roomCode, data.playerId, data.userId);
            }
            break;
        }
      } catch (error) {
        console.error('WebSocket message error:', error);
      }
    });

    ws.on('close', () => {
      console.log('🔌 WebSocket connection closed');
    });
  });

  return wss;
}