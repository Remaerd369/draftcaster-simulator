import { useState, useEffect, useCallback } from "react";
import type { DraftState, DraftSetupOptions, DraftSummaryData } from "@/types/draft";
import type { Player } from "@shared/schema";

export function useDraft() {
  const [draftState, setDraftState] = useState<DraftState | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [summaryData, setSummaryData] = useState<DraftSummaryData | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(false);
  let pollingInterval: NodeJS.Timeout | null = null;

  useEffect(() => {
    return () => {
      if (pollingInterval) {
        clearInterval(pollingInterval);
      }
    };
  }, []);

  const startDraft = async (username: string, setupOptions: DraftSetupOptions) => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/draft/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username,
          draftPosition: setupOptions.draftPosition,
          setupOptions
        }),
      });
      
      if (!res.ok) throw new Error("Failed to start draft");
      
      const state = await res.json();
      setDraftState({ ...state, setupOptions });
      
      localStorage.setItem('draftcaster_current_session', state.sessionId);
      
      startPolling(state.sessionId);
      
      return state;
    } catch (error) {
      console.error(error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const resumeDraft = async (sessionId: string) => {
    try {
      setIsLoading(true);
      
      const [roomResponse, playersResponse] = await Promise.all([
        fetch(`/api/draft/rooms/${sessionId}`),
        fetch('/api/players')
      ]);
      
      if (roomResponse.ok && playersResponse.ok) {
        const room = await roomResponse.json();
        const players = await playersResponse.json();
        
        setDraftState({
          sessionId: room.roomCode,
          teams: room.teams,
          playerPool: players,
          currentPick: room.currentPick,
          userTeamIndex: room.teams.findIndex((t: any) => t.isUser),
          status: room.status,
          currentTeam: room.currentTeam,
          allPicks: room.picks || [],
          setupOptions: room.setupOptions
        });
        
        startPolling(room.roomCode);
        
        return true;
      }
      return false;
    } catch (error) {
      console.error('Failed to resume draft:', error);
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const makePick = async (player: Player) => {
    if (!draftState) return;
    
    try {
      const res = await fetch("/api/draft/pick", {
        method: "POST", 
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roomCode: draftState.sessionId,
          playerId: player.id,
          userId: "user"
        }),
      });
      
      if (!res.ok) {
        const errorText = await res.text();
        throw new Error(`Failed to make pick: ${errorText}`);
      }
      
      const result = await res.json();
      return result;
    } catch (error) {
      console.error('Pick failed:', error);
      throw error;
    }
  };

  const fetchSummary = async () => {
    if (!draftState) return;
    
    setSummaryLoading(true);
    try {
      const response = await fetch(`/api/draft/summary/${draftState.sessionId}`);
      
      if (response.ok) {
        const data = await response.json();
        setSummaryData(data);
        return data;
      }
    } catch (error) {
      console.error('Failed to fetch summary:', error);
    } finally {
      setSummaryLoading(false);
    }
  };

  const startPolling = (sessionId: string) => {
    if (pollingInterval) {
      clearInterval(pollingInterval);
    }

    const poll = async () => {
      try {
        const [roomResponse, playersResponse] = await Promise.all([
          fetch(`/api/draft/rooms/${sessionId}`),
          fetch('/api/players')
        ]);

        if (roomResponse.ok && playersResponse.ok) {
          const room = await roomResponse.json();
          const players = await playersResponse.json();

          setDraftState(prev => ({
            ...prev!,
            teams: room.teams,
            playerPool: players,
            currentPick: room.currentPick,
            status: room.status,
            currentTeam: room.currentTeam,
            timeRemaining: room.timeRemaining,
            allPicks: room.picks || []
          }));

          if (room.status === 'completed') {
            if (pollingInterval) {
              clearInterval(pollingInterval);
              pollingInterval = null;
            }
          }
        }
      } catch (error) {
        console.error('Polling error:', error);
      }
    };

    pollingInterval = setInterval(poll, 1000);
  };

  const exitDraft = async () => {
    if (!draftState) return;
    
    try {
      await fetch(`/api/draft/exit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId: draftState.sessionId })
      });
      
      localStorage.removeItem('draftcaster_current_session');
      setDraftState(null);
      
      if (pollingInterval) {
        clearInterval(pollingInterval);
      }
    } catch (error) {
      console.error('Failed to exit draft:', error);
    }
  };

  return {
    draftState,
    isLoading,
    summaryData,
    summaryLoading,
    startDraft,
    resumeDraft,
    makePick,
    fetchSummary,
    exitDraft
  };
}