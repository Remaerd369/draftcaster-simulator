import { useState, useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useWebSocket } from "./use-websocket";
import { apiRequest } from "@/lib/queryClient";
import { calculateGrade } from "@/lib/draft-utils";
import type { DraftRoom, InsertDraft } from "@shared/schema";

interface DraftState {
  userId: string;
  userPosition: number | null;
  strategies: string[];
  matchupStacks: string[];
  teamStacks: string[];
  strategyGrade: string;
}

interface CreateDraftRoomParams {
  draftPosition: number;
  strategies: string[];
  matchupStacks: string[];
  teamStacks: string[];
}

export function useDraft() {
  const [draftState, setDraftState] = useState<DraftState>(() => {
    // Try to restore draft state from localStorage
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('draftState');
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch {
          // Fall back to default
        }
      }
    }
    return {
      userId: `user_${Math.random().toString(36).substr(2, 9)}`,
      userPosition: null,
      strategies: [],
      matchupStacks: [],
      teamStacks: [],
      strategyGrade: "N/A",
    };
  });
  
  const [currentRoom, setCurrentRoom] = useState<DraftRoom | null>(() => {
    // Try to restore room from localStorage
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('currentDraftRoom');
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch {
          return null;
        }
      }
    }
    return null;
  });
  
  const [roomKey, setRoomKey] = useState(0);
  const { addMessageHandler, removeMessageHandler, sendMessage } = useWebSocket();
  const queryClient = useQueryClient();

  const createRoomMutation = useMutation({
    mutationFn: async (params: CreateDraftRoomParams) => {
      console.log('🚀 Starting draft via /api/draft/start with params:', params);
      
      const requestBody = {
        username: 'DraftMaster',
        draftPosition: params.draftPosition,
        setupOptions: {
          enabledStrategies: params.strategies,
          enabledTeamStacks: params.teamStacks,
          enabledW17Matchups: params.matchupStacks
        }
      };
      
      console.log('📤 Request body:', requestBody);
      
      const response = await fetch('/api/draft/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody)
      });
      
      console.log('📥 Response status:', response.status);
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error('❌ API Error:', errorText);
        throw new Error(`Failed to start draft: ${response.status} ${errorText}`);
      }
      
      return response;
    },
    onSuccess: async (response, params) => {
      console.log('✅ Draft start API successful');
      const draftData = await response.json();
      console.log('📊 Draft data received:', draftData);
      
      // Update draft state with the complete setup
      const updatedDraftState = {
        ...draftState,
        userPosition: params.draftPosition,
        strategies: params.strategies,
        matchupStacks: params.matchupStacks,
        teamStacks: params.teamStacks,
      };
      setDraftState(updatedDraftState);
      localStorage.setItem('draftState', JSON.stringify(updatedDraftState));
      console.log('💾 Updated draft state:', updatedDraftState);
      
      // Create a mock room structure for compatibility  
      const mockRoom = {
        id: Date.now(),
        roomCode: draftData.sessionId,
        status: draftData.status,
        currentRound: Math.floor(draftData.currentPick / 12) + 1,
        currentPick: draftData.currentPick + 1,
        currentTeam: draftData.currentPick < 240 ? getTeamFromPickIndex(draftData.currentPick) : 1,
        timeRemaining: 30,
        picks: [], // Will be populated by polling
        teams: draftData.teams,
        createdAt: new Date(),
        updatedAt: new Date()
      };
      
      // Helper function for snake draft order
      function getTeamFromPickIndex(pickIndex: number): number {
        const round = Math.floor(pickIndex / 12);
        const positionInRound = pickIndex % 12;
        return round % 2 === 0 ? positionInRound + 1 : 12 - positionInRound;
      }
      
      setCurrentRoom(mockRoom);
      localStorage.setItem('currentDraftRoom', JSON.stringify(mockRoom));
      console.log('🏠 Mock room created for compatibility:', mockRoom);
      
      // Start polling for real-time updates
      setTimeout(() => {
        startPolling(draftData.sessionId);
      }, 100);
    },
    onError: (error) => {
      console.error('❌ Draft start failed:', error);
    }
  });

  useEffect(() => {
    // Handle WebSocket messages
    addMessageHandler('room_state', (data: DraftRoom) => {
      setCurrentRoom(data);
      localStorage.setItem('currentDraftRoom', JSON.stringify(data));
    });

    addMessageHandler('pick_made', (data: any) => {
      if (currentRoom) {
        const updatedRoom: DraftRoom = {
          ...currentRoom,
          picks: [...currentRoom.picks, data.pick],
          currentRound: data.nextRound,
          currentPick: data.nextPick,
          currentTeam: data.nextTeam,
          timeRemaining: data.timeRemaining,
        };
        setCurrentRoom(updatedRoom);
        updateGrade(updatedRoom);
      }
    });

    addMessageHandler('timer_update', (data: { timeRemaining: number }) => {
      if (currentRoom) {
        setCurrentRoom({
          ...currentRoom,
          timeRemaining: data.timeRemaining,
        });
      }
    });

    return () => {
      removeMessageHandler('room_state');
      removeMessageHandler('pick_made');
      removeMessageHandler('timer_update');
    };
  }, [addMessageHandler, removeMessageHandler, currentRoom]);

  const updateGrade = (room: DraftRoom) => {
    if (!draftState.userPosition) return;

    const userPicks = room.picks.filter(pick => pick.team === draftState.userPosition);
    const grade = calculateGrade(userPicks, draftState.strategies, draftState.matchupStacks, draftState.teamStacks);
    
    setDraftState(prev => ({
      ...prev,
      strategyGrade: grade,
    }));
  };

  const startPolling = (sessionId: string) => {
    console.log('🔄 Starting polling for session:', sessionId);
    const pollInterval = setInterval(async () => {
      try {
        const response = await fetch(`/api/draft/rooms/${sessionId}`);
        if (response.ok) {
          const text = await response.text();
          if (text) {
            const updatedRoom = JSON.parse(text);
            console.log('📊 Poll update - picks:', updatedRoom.picks?.length || 0);
            console.log('📊 Current team:', updatedRoom.currentTeam, 'Current round:', updatedRoom.currentRound);
            
            // Debug: Log what we received from API
            console.log('📥 API Response - picks array:', updatedRoom.picks);
            console.log('📥 API Response - picks length:', updatedRoom.picks?.length || 0);
            console.log('📥 API Response - current team:', updatedRoom.currentTeam);
            
            // The bug is here - we need to preserve existing state correctly
            const previousPicksLength = currentRoom?.picks?.length || 0;
            const newPicksLength = updatedRoom.picks?.length || 0;
            
            // Only update if there are actual changes OR if this is the first load
            if (!currentRoom || previousPicksLength !== newPicksLength || 
                currentRoom.currentTeam !== updatedRoom.currentTeam ||
                currentRoom.currentRound !== updatedRoom.currentRound) {
              
              console.log('🔄 State change detected - updating from', previousPicksLength, 'to', newPicksLength, 'picks');
              
              // Create completely new object with new references
              const newRoom = {
                ...updatedRoom,
                picks: updatedRoom.picks ? [...updatedRoom.picks] : [], // Ensure new array reference
                teams: updatedRoom.teams ? updatedRoom.teams.map((team: any) => ({ 
                  ...team, 
                  picks: team.picks ? [...team.picks] : []
                })) : [],
                _updateKey: Date.now() // Force re-render
              };
              
              setCurrentRoom(newRoom);
              setRoomKey((prev: number) => prev + 1);
            }
            
            localStorage.setItem('currentDraftRoom', JSON.stringify(updatedRoom));
            
            if (updatedRoom.status === 'completed') {
              clearInterval(pollInterval);
            }
          }
        } else {
          console.log('Polling response not ok:', response.status);
        }
      } catch (error) {
        console.error('Polling error:', error);
      }
    }, 1000);

    return () => clearInterval(pollInterval);
  };

  const createDraftRoom = async (params: CreateDraftRoomParams) => {
    console.log('🎯 createDraftRoom called with params:', params);
    
    setDraftState(prev => ({
      ...prev,
      userPosition: params.draftPosition,
      strategies: params.strategies,
      matchupStacks: params.matchupStacks,
      teamStacks: params.teamStacks,
    }));

    console.log('📞 Calling createRoomMutation.mutateAsync');
    const result = await createRoomMutation.mutateAsync(params);
    console.log('✅ createRoomMutation completed:', result);
    return result;
  };

  const exportToCSV = () => {
    if (!currentRoom) throw new Error("No active draft to export");

    const headers = ["Round", "Pick", "Team", "Player", "Position", "Team"];
    const rows = currentRoom.picks.map(pick => [
      pick.round,
      pick.pick,
      pick.team,
      pick.playerName,
      pick.position,
      pick.playerTeam,
    ]);
    
    const csvContent = [headers, ...rows]
      .map(row => row.join(","))
      .join("\n");
    
    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `mock-draft-${currentRoom.roomCode}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return {
    draftState,
    currentRoom,
    roomKey,
    createDraftRoom,
    exportToCSV,
    isCreatingRoom: createRoomMutation.isPending,
    sendMessage,
    setDraftState,
  };
}
