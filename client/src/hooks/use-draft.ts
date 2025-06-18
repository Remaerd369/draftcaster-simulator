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
  const { addMessageHandler, removeMessageHandler, sendMessage } = useWebSocket();
  const queryClient = useQueryClient();

  const createRoomMutation = useMutation({
    mutationFn: () => {
      console.log('Creating draft room API call...');
      return apiRequest("POST", "/api/draft-rooms");
    },
    onSuccess: async (response) => {
      console.log('Draft room created successfully');
      const room = await response.json();
      console.log('Room data:', room);
      
      // Immediately set the room state and persist to localStorage
      setCurrentRoom(room);
      localStorage.setItem('currentDraftRoom', JSON.stringify(room));
      
      // Update draft state with user position and persist
      const updatedDraftState = {
        ...draftState,
        userPosition: draftState.userPosition || 1
      };
      setDraftState(updatedDraftState);
      localStorage.setItem('draftState', JSON.stringify(updatedDraftState));
      
      // Join the room via WebSocket
      console.log('Sending join_room message');
      sendMessage({
        type: 'join_room',
        roomCode: room.roomCode,
        userId: draftState.userId,
      });
      
      console.log('Room state set:', room);
    },
    onError: (error) => {
      console.error('Draft room creation failed:', error);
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

  const createDraftRoom = async (params: CreateDraftRoomParams) => {
    setDraftState(prev => ({
      ...prev,
      userPosition: params.draftPosition,
      strategies: params.strategies,
      matchupStacks: params.matchupStacks,
      teamStacks: params.teamStacks,
    }));

    return createRoomMutation.mutateAsync();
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
    createDraftRoom,
    exportToCSV,
    isCreatingRoom: createRoomMutation.isPending,
    sendMessage,
    setDraftState,
  };
}
