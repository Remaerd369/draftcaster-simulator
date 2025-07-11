import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import type { DraftState, DraftSetupOptions } from "@/types/draft";

export function useDraftLogic() {
  const [, setLocation] = useLocation();
  const [draftState, setDraftState] = useState<DraftState | null>(null);
  const [username, setUsername] = useState("DraftMaster");
  const [setupOptions, setSetupOptions] = useState<DraftSetupOptions>({
    draftPosition: 1,
    enabledStrategies: [],
    enabledTeamStacks: [],
    enabledW17Matchups: []
  });
  const [showSetup, setShowSetup] = useState(true);
  const [showSummary, setShowSummary] = useState(false);
  const [summaryData, setSummaryData] = useState<any>(null);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [draftcasterToken, setDraftcasterToken] = useState("eyJ1c2VySWQiOiIyIiwidGltZXN0YW1wIjoxNzUyMjY4NTc0MDIyLCJleHBpcmVzIjoxNzUyMzU0OTc0MDIyLCJkYXRhSGFzaCI6Ijk5MzVkOTA2MzIzNzQzM2YxM2FjMWNjYjAwZDZlMGZmN2RjYTc1NjE1YjA2ZWEyNzNmNTFkNGJhOGE5YzNjZGIifQ==");
  const [isLoading, setIsLoading] = useState(false);
  const [pollInterval, setPollInterval] = useState<NodeJS.Timeout | null>(null);

  // Computed values
  const isGuidedDraft = Boolean(draftcasterToken);
  const totalPicks = draftState?.allPicks?.length || 0;
  const nextPickNumber = totalPicks + 1;
  const teamPickingNow = getSnakeTeamIndex(nextPickNumber, 12);
  const userTeamNumber = draftState && draftState.userTeamIndex !== undefined ? draftState.userTeamIndex + 1 : null;
  const isUserTurn = !!draftState && 
    teamPickingNow === userTeamNumber && 
    draftState.status === "active" &&
    totalPicks < 240;

  function getSnakeTeamIndex(pickNumber: number, teams = 12): number {
    const round = Math.floor((pickNumber - 1) / teams);
    const posInRound = (pickNumber - 1) % teams;
    return round % 2 === 0
      ? posInRound + 1
      : teams - posInRound;
  }

  function updateActivityTimestamp() {
    if (draftState?.sessionId) {
      localStorage.setItem('draftcaster_last_activity', Date.now().toString());
    }
  }

  async function resumeDraftBySessionId(sessionId: string) {
    try {
      setIsLoading(true);
      
      const [roomResponse, playersResponse] = await Promise.all([
        fetch(`/api/draft/rooms/${sessionId}`),
        fetch('/api/players')
      ]);
      
      if (!roomResponse.ok || !playersResponse.ok) {
        throw new Error("Failed to resume draft");
      }
      
      const roomData = await roomResponse.json();
      const players = await playersResponse.json();
      
      const state = {
        sessionId: roomData.roomCode,
        teams: roomData.teams || [],
        playerPool: players,
        currentPick: roomData.currentPick || 1,
        userTeamIndex: roomData.userPosition - 1,
        status: roomData.status,
        currentTeam: roomData.currentTeam || 1,
        allPicks: roomData.allPicks || [],
        timeRemaining: roomData.timeRemaining,
        setupOptions: roomData.setupOptions || setupOptions
      };
      
      setDraftState(state);
      setShowSetup(false);
      
      if (state.sessionId && state.status === 'active') {
        startPolling(state.sessionId);
      }
    } catch (error) {
      console.error('Failed to resume draft:', error);
      localStorage.removeItem('draftcaster_current_session');
      localStorage.removeItem('draftcaster_last_activity');
    } finally {
      setIsLoading(false);
    }
  }

  function startPolling(sessionId: string) {
    const interval = setInterval(async () => {
      try {
        const [roomRes, playersRes] = await Promise.all([
          fetch(`/api/draft/rooms/${sessionId}`),
          fetch('/api/players')
        ]);
        
        if (!roomRes.ok || !playersRes.ok) {
          console.error('Polling error:', roomRes.status, playersRes.status);
          return;
        }
        
        const room = await roomRes.json();
        const players = await playersRes.json();
        
        setDraftState(prevState => {
          if (!prevState) return null;
          
          return {
            ...prevState,
            teams: room.teams || prevState.teams,
            currentPick: room.currentPick || prevState.currentPick,
            status: room.status,
            currentTeam: room.currentTeam || prevState.currentTeam,
            allPicks: room.allPicks || prevState.allPicks,
            timeRemaining: room.timeRemaining,
            playerPool: players
          };
        });
        
        if (room.status === 'completed') {
          clearInterval(interval);
          setPollInterval(null);
        }
      } catch (error) {
        console.error('Polling error:', error);
      }
    }, 1000);
    
    setPollInterval(interval);
  }

  // Cleanup polling on unmount
  useEffect(() => {
    return () => {
      if (pollInterval) {
        clearInterval(pollInterval);
        setPollInterval(null);
      }
    };
  }, [pollInterval]);

  // Track activity
  useEffect(() => {
    const handleUserActivity = () => updateActivityTimestamp();
    
    document.addEventListener('click', handleUserActivity);
    document.addEventListener('keydown', handleUserActivity);
    document.addEventListener('scroll', handleUserActivity);
    
    return () => {
      document.removeEventListener('click', handleUserActivity);
      document.removeEventListener('keydown', handleUserActivity);
      document.removeEventListener('scroll', handleUserActivity);
    };
  }, [draftState?.sessionId]);

  return {
    // State
    draftState,
    setDraftState,
    username,
    setUsername,
    setupOptions,
    setSetupOptions,
    showSetup,
    setShowSetup,
    showSummary,
    setShowSummary,
    summaryData,
    setSummaryData,
    summaryLoading,
    setSummaryLoading,
    showExitConfirm,
    setShowExitConfirm,
    draftcasterToken,
    setDraftcasterToken,
    isLoading,
    setIsLoading,
    pollInterval,
    setPollInterval,
    
    // Computed values
    totalPicks,
    nextPickNumber,
    teamPickingNow,
    userTeamNumber,
    isUserTurn,
    isGuidedDraft,
    
    // Functions
    getSnakeTeamIndex,
    resumeDraftBySessionId,
    startPolling,
    updateActivityTimestamp,
    setLocation
  };
}