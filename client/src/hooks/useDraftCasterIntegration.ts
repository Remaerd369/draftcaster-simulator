import { useState, useEffect, useCallback } from 'react';
import type { Player } from "@shared/schema";

interface GuidanceData {
  userExposures: Array<{
    player: string;
    exposureRate: number;
    fieldRate: number;
    recommendation: 'overexposed' | 'unique' | 'contrarian' | 'underexposed';
  }>;
  stackData: Array<{
    team: string;
    exposureRate: number;
    fieldRate: number;
    strength: 'rare' | 'unique' | 'popular';
  }>;
  contrarianTargets: Array<{
    player: string;
    position: string;
    team: string;
    fieldRate: number;
    value: number;
  }>;
  buildAnalysis: {
    uniqueness: number;
    chalkLevel: number;
    fieldDifferentiation: number;
  };
}

interface DraftState {
  sessionId: string;
  teams: any[];
  playerPool: Player[];
  currentPick: number;
  userTeamIndex: number;
  status: string;
  currentTeam: number;
  allPicks: any[];
  timeRemaining?: number;
  setupOptions?: any;
}

interface DraftSetupOptions {
  draftPosition: number;
  enabledStrategies: string[];
  enabledTeamStacks: string[];
  enabledW17Matchups: string[];
}

export function useDraftCasterIntegration() {
  // Core draft state
  const [draftState, setDraftState] = useState<DraftState | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [pollInterval, setPollInterval] = useState<NodeJS.Timeout | null>(null);
  
  // Guidance state
  const [guidanceData, setGuidanceData] = useState<GuidanceData | null>(null);
  const [isGuidedDraft, setIsGuidedDraft] = useState(false);
  const [guidanceError, setGuidanceError] = useState<string | null>(null);
  
  // Summary state
  const [summaryData, setSummaryData] = useState<any>(null);
  const [summaryLoading, setSummaryLoading] = useState(false);

  // Check for DraftCaster token and activate guidance
  useEffect(() => {
    const checkForGuidance = () => {
      const urlParams = new URLSearchParams(window.location.search);
      let token = urlParams.get('token');
      let guided = urlParams.get('guided');
      
      // Check localStorage if not in URL
      if (!token) {
        token = localStorage.getItem('draftcaster_auth_token');
        guided = localStorage.getItem('draftcaster_guided_draft');
      }
      
      if (token && guided === 'true' && !isGuidedDraft) {
        console.log('🎯 DraftCaster token detected, initializing guidance');
        initializeGuidance(token);
      }
    };

    checkForGuidance();
    
    // Poll for token changes
    const interval = setInterval(checkForGuidance, 2000);
    return () => clearInterval(interval);
  }, [isGuidedDraft]);

  const initializeGuidance = async (token: string) => {
    try {
      setIsGuidedDraft(true);
      const response = await fetch(`/api/draft-guidance/data/${token}`);
      
      if (response.ok) {
        const data = await response.json();
        setGuidanceData(data);
        setGuidanceError(null);
        console.log('✅ DraftCaster guidance data loaded successfully');
      } else {
        throw new Error('Token expired or invalid');
      }
    } catch (error) {
      console.error('❌ Failed to load guidance data:', error);
      setGuidanceError('DraftCaster token expired. Please get a new token from DraftCaster.com');
      setIsGuidedDraft(false);
    }
  };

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
      localStorage.setItem('draftcaster_last_activity', Date.now().toString());
      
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
          userId: draftState.teams[draftState.userTeamIndex]?.userId || 'user'
        }),
      });
      
      if (!res.ok) throw new Error("Failed to make pick");
      
      // Update activity timestamp
      localStorage.setItem('draftcaster_last_activity', Date.now().toString());
      
      return true;
    } catch (error) {
      console.error(error);
      throw error;
    }
  };

  const startPolling = (sessionId: string) => {
    if (pollInterval) clearInterval(pollInterval);
    
    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/draft/rooms/${sessionId}`);
        if (res.ok) {
          const roomData = await res.json();
          setDraftState(prev => prev ? { ...prev, ...roomData, allPicks: roomData.picks } : null);
        }
      } catch (error) {
        console.error('Polling error:', error);
      }
    }, 1000);
    
    setPollInterval(interval);
  };

  const stopPolling = () => {
    if (pollInterval) {
      clearInterval(pollInterval);
      setPollInterval(null);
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

  const exitDraft = async () => {
    if (!draftState) return;
    
    try {
      await fetch("/api/draft/exit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId: draftState.sessionId }),
      });
      
      localStorage.removeItem('draftcaster_current_session');
      localStorage.removeItem('draftcaster_last_activity');
      stopPolling();
      setDraftState(null);
      
    } catch (error) {
      console.error('Failed to exit draft:', error);
    }
  };

  // Guidance helper functions
  const getPlayerGuidance = (player: Player) => {
    if (!guidanceData || !isGuidedDraft) return null;
    
    const exposure = guidanceData.userExposures.find(e => e.player === player.name);
    if (!exposure) return null;
    
    return {
      recommendation: exposure.recommendation,
      userRate: exposure.exposureRate,
      fieldRate: exposure.fieldRate,
      isDifferentiating: exposure.exposureRate < exposure.fieldRate * 0.5
    };
  };

  const getContrarianTargets = () => {
    if (!guidanceData || !isGuidedDraft) return [];
    return guidanceData.contrarianTargets || [];
  };

  // Computed values
  const totalPicks = draftState?.allPicks?.length || 0;
  const nextPickNumber = totalPicks + 1;
  const getSnakeTeamIndex = (pickNumber: number, teams = 12): number => {
    const round = Math.floor((pickNumber - 1) / teams);
    const posInRound = (pickNumber - 1) % teams;
    return round % 2 === 0 ? posInRound + 1 : teams - posInRound;
  };
  const teamPickingNow = getSnakeTeamIndex(nextPickNumber, 12);
  const userTeamNumber = draftState && draftState.userTeamIndex !== undefined ? draftState.userTeamIndex + 1 : null;
  const isUserTurn = !!draftState && 
    teamPickingNow === userTeamNumber && 
    draftState.status === "active" &&
    totalPicks < 240;

  // Cleanup effect
  useEffect(() => {
    return () => {
      if (pollInterval) {
        clearInterval(pollInterval);
      }
    };
  }, []);

  return {
    // Core draft state
    draftState,
    isLoading,
    
    // Guidance state
    guidanceData,
    isGuidedDraft,
    guidanceError,
    
    // Summary state
    summaryData,
    summaryLoading,
    
    // Computed values
    totalPicks,
    nextPickNumber,
    teamPickingNow,
    userTeamNumber,
    isUserTurn,
    
    // Actions
    startDraft,
    resumeDraft,
    makePick,
    exitDraft,
    fetchSummary,
    
    // Guidance helpers
    getPlayerGuidance,
    getContrarianTargets,
    
    // Polling control
    startPolling,
    stopPolling
  };
}