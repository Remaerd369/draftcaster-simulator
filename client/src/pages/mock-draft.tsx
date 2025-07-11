import { useState, useMemo, useEffect } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Download, Settings, Award, TrendingDown, Users, BarChart3, X, Info, AlertTriangle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { MobileTooltip } from "@/components/ui/mobile-tooltip";
import CompletedDrafts from "@/components/CompletedDrafts";
import StackAnalysis from "@/components/StackAnalysis";
import NewGuidancePanel from "@/components/draft/NewGuidancePanel";
import type { Player } from "@shared/schema";
import type { DraftSetupOptions, DraftState } from "@/types/draft";
import { W17_SCHEDULE, AVAILABLE_STRATEGIES, POPULAR_TEAMS, W17_MATCHUPS, POSITIONS } from "@/lib/draft-constants";
import { getOpposingTeamW17, getSnakeTeamIndex, getPositionColor, getGradeColor, getStrategyName } from "@/lib/draft-utils";
// Guidance system temporarily disabled
import { WEEK17_MATCHUPS, getWeek17Games } from "@/lib/week17-matchups";
// Logo import removed - using text-based branding

export default function MockDraftPage() {
  const [, setLocation] = useLocation();
  const [draftState, setDraftState] = useState<DraftState | null>(null);
  const [username, setUsername] = useState("DraftMaster");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedPosition, setSelectedPosition] = useState("ALL");
  const [isLoading, setIsLoading] = useState(false);
  const [showSetup, setShowSetup] = useState(true);
  const [setupOptions, setSetupOptions] = useState<DraftSetupOptions>({
    draftPosition: 1,
    enabledStrategies: [],
    enabledTeamStacks: [],
    enabledW17Matchups: []
  });
  const [showSummary, setShowSummary] = useState(false);
  const [summaryData, setSummaryData] = useState<any>(null);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [hasNavigatedToSummary, setHasNavigatedToSummary] = useState(false);
  const [draftcasterToken, setDraftcasterToken] = useState("eyJ1c2VySWQiOiIyIiwidGltZXN0YW1wIjoxNzUyMjY4NTc0MDIyLCJleHBpcmVzIjoxNzUyMzU0OTc0MDIyLCJkYXRhSGFzaCI6Ijk5MzVkOTA2MzIzNzQzM2YxM2FjMWNjYjAwZDZlMGZmN2RjYTc1NjE1YjA2ZWEyNzNmNTFkNGJhOGE5YzNjZGIifQ==");
  const [pollInterval, setPollInterval] = useState<NodeJS.Timeout | null>(null);

  // Enable guidance when token is provided
  const isGuidedDraft = Boolean(draftcasterToken);
  const guidanceData = null;
  const guidanceError = null;

  // Check for resume parameter or localStorage session on component mount
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const resumeSessionId = urlParams.get('resume');
    
    if (resumeSessionId) {
      // Resume existing draft by session ID
      resumeDraftBySessionId(resumeSessionId);
    } else {
      // Check for existing draft session in localStorage
      const storedSessionId = localStorage.getItem('draftcaster_current_session');
      const lastActivity = localStorage.getItem('draftcaster_last_activity');
      
      if (storedSessionId && lastActivity) {
        const now = Date.now();
        const lastActivityTime = parseInt(lastActivity);
        const thirtyMinutes = 30 * 60 * 1000; // 30 minutes in milliseconds
        
        if (now - lastActivityTime > thirtyMinutes) {
          console.log('🕒 Draft session expired after 30 minutes of inactivity, clearing and redirecting to home');
          localStorage.removeItem('draftcaster_current_session');
          localStorage.removeItem('draftcaster_last_activity');
          // Clear any polling intervals
          if (pollInterval) {
            clearInterval(pollInterval);
            setPollInterval(null);
          }
          // Don't attempt to resume, just show the setup form
          window.scrollTo({ top: 0, behavior: 'instant' });
        } else {
          console.log('📱 Restoring draft session from localStorage:', storedSessionId);
          resumeDraftBySessionId(storedSessionId);
        }
      } else if (storedSessionId) {
        // If we have a session but no activity timestamp, set one now
        localStorage.setItem('draftcaster_last_activity', Date.now().toString());
        console.log('📱 Restoring draft session from localStorage:', storedSessionId);
        resumeDraftBySessionId(storedSessionId);
      } else {
        // Normal startup - scroll to top
        window.scrollTo({ top: 0, behavior: 'instant' });
      }
    }
  }, []);

  // Cleanup polling interval on unmount or session change
  useEffect(() => {
    return () => {
      if (pollInterval) {
        clearInterval(pollInterval);
        setPollInterval(null);
      }
    };
  }, [pollInterval]);

  // Also scroll to top when draft state changes (e.g., when starting a new draft)
  useEffect(() => {
    if (draftState) {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }, [draftState?.sessionId]);

  async function resumeDraftBySessionId(sessionId: string) {
    try {
      setIsLoading(true);
      
      // Fetch both room data and player pool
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
          playerPool: players, // Load player pool immediately
          currentPick: (room.picks || []).length + 1,
          userTeamIndex: room.teams.findIndex((t: any) => t.isUser),
          status: room.status,
          currentTeam: 1,
          allPicks: room.picks || []
        });
        setShowSetup(false);
        
        // Store session in localStorage for persistence
        localStorage.setItem('draftcaster_current_session', room.roomCode);
        localStorage.setItem('draftcaster_last_activity', Date.now().toString());
        console.log('💾 Restored and stored session in localStorage:', room.roomCode);
        console.log('🎯 Loaded player pool with', players.length, 'players');
        
        // Clear resume parameter from URL
        window.history.replaceState({}, '', '/');
        startPolling(room.roomCode);
      }
    } catch (error) {
      console.error('Failed to resume draft:', error);
    } finally {
      setIsLoading(false);
    }
  }

  async function fetchSummaryData() {
    if (!draftState?.sessionId) return;
    
    try {
      setSummaryLoading(true);
      console.log('Fetching summary for sessionId:', draftState.sessionId);
      const response = await fetch(`/api/draft/summary/${draftState.sessionId}`);
      console.log('Summary response status:', response.status);
      if (response.ok) {
        const data = await response.json();
        console.log('Summary data received:', data);
        setSummaryData(data);
      } else {
        console.error('Summary API error:', response.status, response.statusText);
      }
    } catch (error) {
      console.error('Failed to fetch summary data:', error);
    } finally {
      setSummaryLoading(false);
    }
  }

  console.log('📊 MockDraft render - draftState exists:', !!draftState);
  console.log('📊 MockDraft teams picks:', draftState?.teams?.map((t: any) => ({ id: t.id, name: t.name, picks: t.picks?.length || 0 })));
  console.log('📊 MockDraft showSetup:', showSetup);



  // Snake draft logic - using the correct formula
  const NUM_TEAMS = 12;
  
  function getSnakeTeamIndex(pickNumber: number, teams = 12): number {
    // pickNumber is 1-based (1–240)
    const round = Math.floor((pickNumber - 1) / teams);
    const posInRound = (pickNumber - 1) % teams;
    return round % 2 === 0
      ? posInRound + 1        // left to right
      : teams - posInRound;   // right to left
  }

  // Calculate if it's user's turn using the server's picks array as source of truth
  const totalPicks = draftState?.allPicks?.length || 0;
  const nextPickNumber = totalPicks + 1; // 1-based pick number
  const teamPickingNow = getSnakeTeamIndex(nextPickNumber, 12);
  const userTeamNumber = draftState && draftState.userTeamIndex !== undefined ? draftState.userTeamIndex + 1 : null;
  const isUserTurn = !!draftState && 
    teamPickingNow === userTeamNumber && 
    draftState.status === "active" &&
    totalPicks < 240;
    
  // Show enhanced notification when it's user's turn
  if (isUserTurn && draftState.timeRemaining) {
    console.log(`🚨 YOUR TURN! ${draftState.timeRemaining}s remaining to pick!`);
  }
  
  // Move filteredPlayers before logging to avoid initialization error
  const filteredPlayers = useMemo(() => {
    if (!draftState?.playerPool) return [];
    
    // Get all drafted player IDs from allPicks array (this is the server source of truth)
    const draftedPlayerIds = new Set();
    draftState.allPicks?.forEach((pick: any) => {
      if (pick.playerId) draftedPlayerIds.add(pick.playerId);
    });
    
    console.log('🎯 Filtering players - drafted count:', draftedPlayerIds.size, 'total players:', draftState.playerPool.length);
    
    return draftState.playerPool
      .filter(player => !draftedPlayerIds.has(player.id)) // Remove drafted players
      .filter(player => {
        const search = searchTerm.trim().toLowerCase();
        const matchesSearch =
          player.name.toLowerCase().includes(search) ||
          (player.team || "").toLowerCase().includes(search);
        const matchesPosition =
          selectedPosition === "ALL" || player.position === selectedPosition;
        return matchesSearch && matchesPosition;
      })
      .sort((a, b) => {
        // Sort by ADP: lower numeric values are better, "ND" players go to end
        const aNumeric = a.adp === 'ND' ? Infinity : parseFloat(a.adp) || Infinity;
        const bNumeric = b.adp === 'ND' ? Infinity : parseFloat(b.adp) || Infinity;
        
        if (aNumeric === Infinity && bNumeric === Infinity) {
          return a.name.localeCompare(b.name); // Sort ND players alphabetically
        }
        
        return aNumeric - bNumeric;
      })
      .slice(0, 75); // Show 75 players at a time for better scrolling
  }, [draftState?.playerPool, draftState?.allPicks, searchTerm, selectedPosition]);



  console.log('🎯 User turn check:', {
    totalPicks,
    nextPickNumber,
    teamPickingNow,
    userTeamNumber,
    isUserTurn,
    status: draftState?.status,
    timeRemaining: draftState?.timeRemaining,
    availablePlayers: filteredPlayers.length,
    allPicksArrayLength: draftState?.allPicks?.length,
    serverHas23Picks: "should be 23 from server"
  });

  // Update last activity timestamp whenever user interacts
  function updateActivityTimestamp() {
    if (draftState?.sessionId) {
      localStorage.setItem('draftcaster_last_activity', Date.now().toString());
    }
  }

  // Track activity on any user interaction
  useEffect(() => {
    const handleUserActivity = () => updateActivityTimestamp();
    
    // Listen for various user interactions
    document.addEventListener('click', handleUserActivity);
    document.addEventListener('keydown', handleUserActivity);
    document.addEventListener('scroll', handleUserActivity);
    
    return () => {
      document.removeEventListener('click', handleUserActivity);
      document.removeEventListener('keydown', handleUserActivity);
      document.removeEventListener('scroll', handleUserActivity);
    };
  }, [draftState?.sessionId]);

  // --- Draft controls ---

  async function handleStartDraft() {
    setIsLoading(true);
    
    // Store token BEFORE clearing localStorage if provided
    const hasToken = !!draftcasterToken.trim();
    
    // Clear any existing draft data from localStorage
    localStorage.removeItem('draftcaster_current_session');
    localStorage.removeItem('draftcaster_last_activity');
    // Clear ALL token data if no token provided for this draft
    if (!hasToken) {
      localStorage.removeItem('draftcaster_token');
      localStorage.removeItem('draftcaster_guided');
      localStorage.removeItem('draftcaster_auth_token');
      localStorage.removeItem('draftcaster_guided_draft');
      console.log('🧹 Cleared all token data - starting normal mock draft');
    }
    
    // Store token in localStorage immediately if provided
    if (hasToken) {
      localStorage.setItem('draftcaster_auth_token', draftcasterToken.trim());
      localStorage.setItem('draftcaster_guided_draft', 'true');
      console.log('💾 Stored token and guided mode in localStorage immediately');
    }
    
    try {
      // Save DraftCaster token if provided
      if (draftcasterToken.trim()) {
        const userId = username || 'user-' + Math.random().toString(36).substr(2, 9);
        try {
          await fetch("/api/draftcaster/token", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              userId: userId,
              token: draftcasterToken.trim()
            }),
          });
          console.log('🔑 DraftCaster auth token saved for dashboard sync');
        } catch (error) {
          console.warn('⚠️ Failed to save DraftCaster token - draft will proceed without dashboard sync', error);
        }
      }

      // Start draft and load player pool simultaneously
      const [draftRes, playersRes] = await Promise.all([
        fetch("/api/draft/start", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            username,
            draftPosition: setupOptions.draftPosition,
            setupOptions
          }),
        }),
        fetch('/api/players')
      ]);
      
      if (!draftRes.ok) throw new Error("Failed to start draft");
      if (!playersRes.ok) throw new Error("Failed to load players");
      
      const state = await draftRes.json();
      const players = await playersRes.json();
      
      console.log('🚀 Draft start response:', state);
      console.log('🚀 Initial teams:', state.teams?.map((t: any) => ({ id: t.id, name: t.name, picks: t.picks?.length || 0 })));
      console.log('🎯 Loaded player pool with', players.length, 'players');
      
      setDraftState({ 
        ...state, 
        setupOptions,
        playerPool: players // Include player pool in draft state
      });
      setShowSetup(false);
      
      // Store session in localStorage for persistence on refresh
      localStorage.setItem('draftcaster_current_session', state.sessionId);
      localStorage.setItem('draftcaster_last_activity', Date.now().toString());
      
      console.log('💾 Stored session in localStorage:', state.sessionId);
      
      // Start polling immediately
      if (state.sessionId) {
        setTimeout(() => startPolling(state.sessionId), 100);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  }

  async function handleDraftPick(player: Player) {
    if (!draftState || !isUserTurn) {
      console.log('🚫 Cannot pick - not user turn or no draft state');
      return;
    }
    
    try {
      console.log('🎯 User making pick:', player.name, 'for session:', draftState.sessionId);
      
      // Prevent double-clicking by temporarily disabling picks
      const currentPickCount = draftState.allPicks?.length || 0;
      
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
      console.log('✅ Pick successful:', result);
      
      // Let the polling mechanism handle the state update naturally
      
    } catch (error) {
      console.error('❌ Pick failed:', error);
      alert(`Failed to make pick: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  function startPolling(sessionId: string) {
    console.log('🔄 Starting polling for session:', sessionId);
    // Clear any existing polling interval
    if (pollInterval) {
      clearInterval(pollInterval);
    }
    
    let lastPickCount = 0;
    let timeRemaining = 30;
    
    const newPollInterval = setInterval(async () => {
      try {
        // Fetch both room data and player pool
        const [roomRes, playersRes] = await Promise.all([
          fetch(`/api/draft/rooms/${sessionId}`),
          fetch('/api/players')
        ]);
        
        if (!roomRes.ok) return;
        const roomData = await roomRes.json();
        
        console.log('📊 Poll - picks:', roomData.picks?.length || 0, 'currentPick:', roomData.currentPick);
        if (roomData.picks?.length > 0) {
          console.log('📊 Latest picks:', roomData.picks.slice(-3).map((p: any) => `${p.playerName} (${p.position})`));
        }
        
        // Check if a new pick was made - reset timer
        const currentPickCount = roomData.picks?.length || 0;
        if (currentPickCount > lastPickCount) {
          lastPickCount = currentPickCount;
          timeRemaining = 30; // Reset timer when new pick made
        } else {
          timeRemaining--; // Countdown timer
        }
        
        // Auto-trigger AI if timer expires and it's not user's turn
        if (timeRemaining <= 0 && roomData.status === 'active') {
          const nextPickNumber = currentPickCount + 1;
          const teamPickingNow = getSnakeTeamIndex(nextPickNumber, 12);
          const userTeam = roomData.teams?.find((t: any) => t.isUser);
          
          if (userTeam && teamPickingNow !== userTeam.id) {
            console.log('⏰ Timer expired - triggering AI auto-pick for pick', nextPickNumber);
            try {
              await fetch('/api/draft/trigger-ai', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ roomCode: sessionId })
              });
              timeRemaining = 30; // Reset timer after triggering AI
            } catch (error) {
              console.error('❌ Failed to trigger AI auto-pick:', error);
            }
          }
        }
        
        // Handle player pool loading if needed
        let playersData = null;
        if (playersRes?.ok) {
          try {
            playersData = await playersRes.json();
          } catch (error) {
            console.error('Failed to parse players:', error);
          }
        }

        setDraftState(prev => {
          if (!prev) return prev;
          
          // Group picks by team - fix team assignment bug
          const picksByTeam: { [teamId: number]: any[] } = {};
          roomData.picks?.forEach((pick: any) => {
            const teamId = pick.team; // Use server's team assignment directly
            if (!picksByTeam[teamId]) {
              picksByTeam[teamId] = [];
            }
            picksByTeam[teamId].push(pick);
          });
          
          // Update teams with their picks - ensure user team gets their picks
          const updatedTeams = prev.teams.map(team => ({
            ...team,
            picks: picksByTeam[team.id] || []
          }));
          
          console.log('🔄 MockDraft updated teams:', updatedTeams.map(t => ({ id: t.id, picks: t.picks.length })));
          console.log('🔄 MockDraft state update - total picks:', updatedTeams.reduce((sum, t) => sum + t.picks.length, 0));
          
          // Update player pool if empty and we have new data
          let updatedPlayerPool = prev.playerPool;
          if (playersData && prev.playerPool.length === 0) {
            console.log('🎯 Loading player pool during polling:', playersData.length, 'players');
            updatedPlayerPool = playersData;
          }
          
          return {
            ...prev,
            teams: updatedTeams,
            playerPool: updatedPlayerPool,
            currentPick: roomData.currentPick ?? prev.currentPick,
            currentTeam: roomData.currentTeam ?? prev.currentTeam,
            status: roomData.status ?? prev.status,
            timeRemaining: roomData.timeRemaining ?? prev.timeRemaining,
            allPicks: roomData.picks || [] // Always sync from server
          };
        });
        
        if (roomData.status === "completed" && !hasNavigatedToSummary) {
          // Clear localStorage session when draft completes
          localStorage.removeItem('draftcaster_current_session');
          console.log('🏁 Draft completed - cleared localStorage session');
          if (newPollInterval) {
            clearInterval(newPollInterval);
            setPollInterval(null);
          }
          setHasNavigatedToSummary(true);
          
          // Auto-navigate to draft summary after a brief delay
          setTimeout(() => {
            setLocation(`/draft-summary/${roomData.roomCode}`);
          }, 2000);
        }
      } catch (error) {
        console.error('MockDraft polling error:', error);
      }
    }, 1000);
    
    // Set the new interval in state
    setPollInterval(newPollInterval);
  }

  async function handleExport() {
    if (!draftState?.sessionId) return;
    try {
      const res = await fetch(`/api/draft/export/${draftState.sessionId}`);
      const csvData = await res.text();
      const blob = new Blob([csvData], { type: "text/csv" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `draft_${draftState.sessionId}_${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Export failed:', error);
    }
  }

  function handleExitDraft() {
    setShowExitConfirm(true);
  }

  async function confirmExitDraft() {
    // Clear all localStorage data
    localStorage.removeItem('draftcaster_current_session');
    localStorage.removeItem('draftcaster_last_activity');
    localStorage.removeItem('draftcaster_token');
    localStorage.removeItem('draftcaster_guided');
    
    // Redirect to home
    window.location.href = '/';
    setShowExitConfirm(false);
  }

  function navigateToReview() {
    if (draftState?.sessionId) {
      setLocation(`/draft-review/${draftState.sessionId}`);
    }
  }

  // Draft Summary Analysis - Enhanced with real-time updates
  function generateDraftSummary() {
    if (!draftState) {
      console.log("🚨 generateDraftSummary: No draftState");
      return null;
    }

    const userTeam = draftState.teams.find(t => t.isUser);
    if (!userTeam) {
      console.log("🚨 generateDraftSummary: No userTeam found", draftState.teams);
      return null;
    }

    // Get user picks from the team's picks array (real-time data)
    const userPicks = (userTeam.picks || []).sort((a: any, b: any) => a.pick - b.pick);
    console.log("📊 generateDraftSummary: userPicks count:", userPicks.length, userPicks);
    
    if (userPicks.length === 0) {
      return {
        userTeam: [],
        overallGrade: "N/A",
        gradeScore: 0,
        strategyAdherence: 0,
        valueGrabbed: 0,
        positionBalance: 0,
        topPicks: [],
        questionablePicks: [],
        missedOpportunities: [],
        stackAnalysis: [],
        selectedStrategies: [],
        improvementAreas: ["Start drafting to see analysis"]
      };
    }

    // Enhanced user picks with ADP data from player pool
    const enhancedUserPicks = userPicks.map((pick: any) => {
      const player = draftState.playerPool?.find((p: any) => p.id === pick.playerId);
      return {
        ...pick,
        adp: player?.adp || 0
      };
    });

    const selectedStrategies = setupOptions?.enabledStrategies || [];

    // Calculate grade components
    const strategyAdherence = calculateStrategyAdherence(enhancedUserPicks, selectedStrategies);
    const valueGrabbed = calculateValueGrabbed(enhancedUserPicks);
    const positionBalance = calculatePositionBalance(enhancedUserPicks);
    const overallScore = Math.round((strategyAdherence + valueGrabbed + positionBalance) / 3);
    
    const overallGrade = getLetterGrade(overallScore);

    // Find best stacks and questionable picks
    const bestStacks = findBestStacks(enhancedUserPicks);
    const questionablePicks = findQuestionablePicks(enhancedUserPicks);

    // Find missed opportunities 
    const missedOpportunities = generateMissedOpportunities(enhancedUserPicks);
    
    console.log('🔍 Function Results Debug:', {
      enhancedUserPicks: enhancedUserPicks.length,
      bestStacksResult: bestStacks.length,
      questionablePicksResult: questionablePicks.length,
      missedOpportunitiesResult: missedOpportunities.length,
      samplePick: enhancedUserPicks[0],
      missedOpportunitiesData: missedOpportunities
    });

    // Analyze stacks
    const stackAnalysis = analyzeStacks(enhancedUserPicks);

    // Calculate roster construction for improvement areas
    const rosterConstruction = enhancedUserPicks.reduce((acc: any, pick: any) => {
      acc[pick.position] = (acc[pick.position] || 0) + 1;
      return acc;
    }, {});

    // Generate comprehensive improvement areas
    const improvementAreas = [];
    if (enhancedUserPicks.length > 0) {
      const currentRound = enhancedUserPicks.length + 1;
      
      // Early round strategy improvements
      if (currentRound <= 6) {
        if (!rosterConstruction.RB && !rosterConstruction.WR) {
          improvementAreas.push("Focus on elite RB/WR foundation in early rounds for maximum value");
        } else if (rosterConstruction.RB >= 2 && !rosterConstruction.WR) {
          improvementAreas.push("Consider WR to balance roster and create stack opportunities");
        } else if (rosterConstruction.WR >= 2 && !rosterConstruction.RB) {
          improvementAreas.push("Add RB depth - position becomes scarce in later rounds");
        }
      }
      
      // Stack-building improvements
      const hasQB = rosterConstruction.QB > 0;
      const hasMultipleWR = rosterConstruction.WR >= 2;
      const hasTE = rosterConstruction.TE > 0;
      const hasRB = rosterConstruction.RB > 0;
      
      if (currentRound >= 4 && !hasQB && (hasMultipleWR || hasTE)) {
        improvementAreas.push("Target QB to unlock pass-catcher correlation upside with your receivers");
      }
      if (hasQB && hasMultipleWR && !hasTE && currentRound <= 8) {
        improvementAreas.push("Add TE for enhanced stack flexibility with your QB-WR core");
      }
      if (!hasRB && currentRound >= 3) {
        improvementAreas.push("Secure RB foundation - premium backs disappear quickly");
      }
      
      // Value and strategy improvements
      if (strategyAdherence < 80) {
        improvementAreas.push("Align picks with draft strategy for better consistency");
      }
      if (valueGrabbed < 75) {
        improvementAreas.push("Target players falling below ADP for enhanced draft value");
      }
      if (positionBalance < 70 && currentRound >= 5) {
        improvementAreas.push("Balance position distribution to avoid late-round desperation picks");
      }
      
      // Late round guidance
      if (currentRound >= 10) {
        if (!hasQB) {
          improvementAreas.push("Consider late-round QB for stack upside and roster completion");
        }
        if (rosterConstruction.RB < 2) {
          improvementAreas.push("Add RB depth for bye week coverage and injury protection");
        }
      }
    }

    if (improvementAreas.length === 0) {
      improvementAreas.push("Excellent draft execution - strong strategic foundation and balanced approach!");
    }

    return {
      userTeam: enhancedUserPicks.map((pick: any) => ({
        playerName: pick.playerName,
        position: pick.position,
        team: pick.playerTeam,
        round: pick.round,
        pick: pick.pick,
        adp: pick.adp || 0
      })),
      overallGrade,
      grade: overallGrade, // Alias for backward compatibility
      gradeScore: overallScore,
      strategyAdherence,
      valueGrabbed,
      positionBalance,
      topPicks: bestStacks,
      bestPicks: bestStacks, // Alias for UI compatibility
      questionablePicks,
      missedOpportunities: (missedOpportunities || []).map((opp: any) => ({
        ...opp,
        recommendedPlayer: opp.recommendedPlayer || opp.betterOptions?.[0]?.playerName || 'Better Value Pick',
        position: opp.betterOptions?.[0]?.position || '',
        stackReason: opp.stackReason || `Consider ${opp.betterOptions?.[0]?.position || 'position'} value at this draft spot`,
        reasoning: opp.reasoning || 'Strategic recommendation',
        strategyFocus: opp.strategyFocus || (opp.round <= 3 ? 'Foundation Building' : 'Stack Enhancement'),
        strategicValue: opp.strategicValue || 'Improve draft strategy'
      })),
      stackAnalysis,
      stacks: stackAnalysis, // Alias for UI compatibility
      selectedStrategies: selectedStrategies.map((id: string) => getStrategyName(id)),
      improvementAreas
    };
  }

  function calculateStrategyAdherence(picks: any[], strategies: string[]): number {
    if (strategies.length === 0) return 100;
    
    let adherenceScore = 0;
    let totalChecks = 0;

    strategies.forEach(strategy => {
      const rbCount = picks.filter(p => p.position === 'RB').length;
      const wrCount = picks.filter(p => p.position === 'WR').length;
      const qbPicks = picks.filter(p => p.position === 'QB');
      const currentRound = Math.max(...picks.map(p => Math.ceil(p.pick / 12)));

      switch (strategy) {
        case 'zero-rb':
          totalChecks++;
          const earlyRBs = picks.filter(p => p.position === 'RB' && Math.ceil(p.pick / 12) <= 5).length;
          adherenceScore += earlyRBs === 0 ? 100 : Math.max(0, 100 - (earlyRBs * 25));
          break;
        case 'hero-rb':
          totalChecks++;
          adherenceScore += rbCount === 1 && wrCount >= 3 ? 100 : 70;
          break;
        case 'late-qb':
          totalChecks++;
          const earlyQBs = qbPicks.filter(p => Math.ceil(p.pick / 12) <= 8).length;
          adherenceScore += earlyQBs === 0 ? 100 : 60;
          break;
      }
    });

    return totalChecks > 0 ? Math.round(adherenceScore / totalChecks) : 100;
  }

  function calculateValueGrabbed(picks: any[]): number {
    let valueScore = 0;
    picks.forEach(pick => {
      const adpValue = pick.adp || 0;
      const pickValue = pick.pick;
      if (adpValue > pickValue) {
        valueScore += Math.min(20, adpValue - pickValue);
      }
    });
    return Math.min(100, Math.max(0, 70 + (valueScore / picks.length)));
  }

  function calculatePositionBalance(picks: any[]): number {
    const positions = picks.reduce((acc: any, pick) => {
      acc[pick.position] = (acc[pick.position] || 0) + 1;
      return acc;
    }, {});

    const qb = positions.QB || 0;
    const rb = positions.RB || 0;
    const wr = positions.WR || 0;
    const te = positions.TE || 0;

    // Ideal ranges: QB 1-2, RB 4-6, WR 5-7, TE 1-2
    let balance = 100;
    if (qb < 1 || qb > 2) balance -= 15;
    if (rb < 3 || rb > 7) balance -= 10;
    if (wr < 4 || wr > 8) balance -= 10;
    if (te < 1 || te > 3) balance -= 10;

    return Math.max(0, balance);
  }

  function getLetterGrade(score: number): string {
    if (score >= 95) return 'A+';
    if (score >= 90) return 'A';
    if (score >= 85) return 'A-';
    if (score >= 80) return 'B+';
    if (score >= 75) return 'B';
    if (score >= 70) return 'B-';
    if (score >= 65) return 'C+';
    if (score >= 60) return 'C';
    return 'D';
  }

  function findTopPicks(picks: any[]): any[] {
    // Find picks where player was drafted before their ADP (good value)
    const goodPicks = picks
      .filter(pick => pick.adp && pick.adp > pick.pick) // Player taken before ADP (any value)
      .sort((a, b) => (b.adp - b.pick) - (a.adp - a.pick))
      .slice(0, 3);
    
    // If no value picks found, show all picks anyway
    if (goodPicks.length === 0) {
      return picks
        .sort((a, b) => a.pick - b.pick) // Show early picks
        .slice(0, 3);
    }
    
    return goodPicks;
  }

  function findBestStacks(picks: any[]): any[] {
    if (!picks || picks.length === 0) return [];
    
    // Group picks by NFL team
    const teamGroups: { [team: string]: any[] } = {};
    picks.forEach(pick => {
      const team = pick.playerTeam || pick.team;
      if (team && team !== 'UNKNOWN') {
        if (!teamGroups[team]) {
          teamGroups[team] = [];
        }
        teamGroups[team].push({
          playerName: pick.playerName,
          position: pick.position,
          round: pick.round,
          pick: pick.pick,
          team: team,
          adp: pick.adp
        });
      }
    });
    
    const stacks: any[] = [];
    
    // Find team stacks (2+ players from same NFL team)
    Object.entries(teamGroups).forEach(([team, players]) => {
      if (players.length >= 2) {
        const stackStrength = players.length >= 3 ? 'Elite' : 'Strong';
        const positions = players.map(p => p.position).join(' + ');
        const playerNames = players.map(p => p.playerName).join(', ');
        
        stacks.push({
          type: 'Team Stack',
          nflTeam: team,
          title: `${team} Team Stack`,
          description: `${positions} correlation from ${team}`,
          strength: stackStrength,
          players: players,
          playerCount: players.length,
          playerNames,
          roundSpread: `Rounds ${Math.min(...players.map(p => p.round))}-${Math.max(...players.map(p => p.round))}`
        });
      }
    });
    
    // If no team stacks, highlight individual value picks
    if (stacks.length === 0) {
      const valuePicks = picks
        .filter((pick: any) => pick.adp && pick.pick && (pick.adp - pick.pick) > 5)
        .slice(0, 3);
      
      valuePicks.forEach((pick: any) => {
        stacks.push({
          type: 'Value Pick',
          title: `${pick.playerName} Value`,
          description: `Round ${pick.round} ${pick.position} with strong ADP value`,
          strength: 'Strong',
          players: [pick],
          playerCount: 1,
          playerNames: pick.playerName,
          roundSpread: `Round ${pick.round}`
        });
      });
    }
    
    return stacks.slice(0, 3);
  }

  function findQuestionablePicks(picks: any[]): any[] {
    return picks
      .filter(pick => pick.adp && pick.pick > pick.adp + 15)
      .sort((a, b) => (a.pick - a.adp) - (b.pick - b.adp))
      .slice(0, 3);
  }

  function findMissedOpportunities(picks: any[]): any[] {
    if (!picks || picks.length === 0) return [];
    
    const missed: any[] = [];
    
    // For each user pick, analyze what better options were available
    picks.forEach((userPick: any, index: number) => {
      // Count positions up to this pick
      const positions = picks.slice(0, index + 1).reduce((acc: any, pick) => {
        acc[pick.position] = (acc[pick.position] || 0) + 1;
        return acc;
      }, {});
      
      let recommendedPosition = '';
      let recommendedPlayer = '';
      let stackReason = '';
      let strategyFocus = '';
      let reasoning = '';
      
      // Strategic analysis based on round and current roster
      if (userPick.round <= 3) {
        strategyFocus = "Foundation Building";
        if (userPick.position === 'RB' && !positions.WR) {
          recommendedPosition = 'WR';
          recommendedPlayer = `Elite WR${userPick.round}`;
          stackReason = `Build WR foundation for future QB stack correlation`;
          reasoning = `Round ${userPick.round} elite WR provides better stack-building foundation`;
        } else if (userPick.position === 'WR' && positions.RB < 2) {
          recommendedPosition = 'RB';
          recommendedPlayer = `Elite RB${userPick.round}`;
          stackReason = `Secure RB depth before position thins out`;
          reasoning = `Round ${userPick.round} RB scarcity suggests prioritizing position`;
        } else if (!positions.TE && userPick.round === 3) {
          recommendedPosition = 'TE';
          recommendedPlayer = `Premium TE${userPick.round}`;
          stackReason = `Elite TE adds stack flexibility and positional advantage`;
          reasoning = `Round 3 premium TE before significant drop-off`;
        }
      } else if (userPick.round <= 8) {
        strategyFocus = "Stack Enhancement";
        if (!positions.QB && userPick.round >= 6) {
          recommendedPosition = 'QB';
          recommendedPlayer = `Mid-Round QB${userPick.round}`;
          stackReason = `Enable pass-catcher correlations with your WRs/TEs`;
          reasoning = `Target QB for stack correlation with your pass-catchers`;
        } else if (positions.TE < 1) {
          recommendedPosition = 'TE';
          recommendedPlayer = `Reliable TE${userPick.round}`;
          stackReason = `TE adds stack flexibility and fills positional need`;
          reasoning = `Secure TE position before value drops significantly`;
        } else if (userPick.position !== 'WR' && positions.WR < 4) {
          recommendedPosition = 'WR';
          recommendedPlayer = `WR Depth${userPick.round}`;
          stackReason = `Build WR depth for stack correlation opportunities`;
          reasoning = `Target WR depth for enhanced stack building`;
        }
      } else {
        strategyFocus = "Late Round Value";
        if (positions.QB < 1) {
          recommendedPosition = 'QB';
          recommendedPlayer = `Late QB${userPick.round}`;
          stackReason = `Late QB for minimal investment stack upside`;
          reasoning = `Secure QB position with late-round value`;
        } else {
          recommendedPosition = userPick.position === 'WR' ? 'RB' : 'WR';
          recommendedPlayer = `${recommendedPosition} Flyer${userPick.round}`;
          stackReason = `Late-round depth and upside target`;
          reasoning = `Build roster depth with high-upside late pick`;
        }
      }
      
      // Only add if we have a recommendation
      if (recommendedPosition && recommendedPlayer) {
        missed.push({
          round: userPick.round,
          userPick: {
            playerName: userPick.playerName,
            position: userPick.position,
            team: userPick.playerTeam,
            round: userPick.round,
            pick: userPick.pick,
            adp: userPick.adp
          },
          betterOptions: [{
            playerName: recommendedPlayer,
            position: recommendedPosition,
            team: 'Available',
            round: userPick.round,
            pick: userPick.pick,
            adp: (userPick.adp || 0) - 5
          }],
          reasoning,
          recommendedPlayer,
          stackReason,
          strategyFocus,
          strategicValue: `${strategyFocus.toLowerCase()} opportunity`
        });
      }
    });
    
    return missed.slice(0, 5);
  }

  function generateMissedOpportunities(picks: any[]): any[] {
    if (!picks || picks.length === 0) return [];
    
    const opportunities: any[] = [];
    
    // Analyze each pick for strategic improvements
    picks.forEach((userPick: any, index: number) => {
      const currentPositions = picks.slice(0, index + 1).reduce((acc: any, pick) => {
        acc[pick.position] = (acc[pick.position] || 0) + 1;
        return acc;
      }, {});
      
      let recommendedPosition = '';
      let recommendedPlayer = '';
      let stackReason = '';
      let strategyFocus = '';
      let reasoning = '';
      
      // Strategic analysis based on round and roster needs
      if (userPick.round <= 3) {
        strategyFocus = "Foundation Building";
        if (userPick.position === 'RB' && !currentPositions.WR) {
          recommendedPosition = 'WR';
          recommendedPlayer = `Elite WR (Round ${userPick.round})`;
          stackReason = `Build WR foundation for future QB stack correlation`;
          reasoning = `Round ${userPick.round} elite WR provides better stack-building foundation`;
        } else if (userPick.position === 'WR' && currentPositions.RB < 2) {
          recommendedPosition = 'RB';
          recommendedPlayer = `Elite RB (Round ${userPick.round})`;
          stackReason = `Secure RB depth before position thins out`;
          reasoning = `Round ${userPick.round} RB scarcity suggests prioritizing position`;
        } else if (!currentPositions.TE && userPick.round === 3) {
          recommendedPosition = 'TE';
          recommendedPlayer = `Premium TE (Round ${userPick.round})`;
          stackReason = `Elite TE adds stack flexibility and positional advantage`;
          reasoning = `Round 3 premium TE before significant drop-off`;
        }
      } else if (userPick.round <= 8) {
        strategyFocus = "Stack Enhancement";
        if (!currentPositions.QB && userPick.round >= 6) {
          recommendedPosition = 'QB';
          recommendedPlayer = `Mid-Round QB (Round ${userPick.round})`;
          stackReason = `Enable pass-catcher correlations with your WRs/TEs`;
          reasoning = `Target QB for stack correlation with your pass-catchers`;
        } else if (currentPositions.TE < 1) {
          recommendedPosition = 'TE';
          recommendedPlayer = `Reliable TE (Round ${userPick.round})`;
          stackReason = `TE adds stack flexibility and fills positional need`;
          reasoning = `Secure TE position before value drops significantly`;
        } else if (userPick.position !== 'WR' && currentPositions.WR < 4) {
          recommendedPosition = 'WR';
          recommendedPlayer = `WR Depth (Round ${userPick.round})`;
          stackReason = `Build WR depth for stack correlation opportunities`;
          reasoning = `Target WR depth for enhanced stack building`;
        }
      } else {
        strategyFocus = "Late Round Value";
        if (currentPositions.QB < 1) {
          recommendedPosition = 'QB';
          recommendedPlayer = `Late QB (Round ${userPick.round})`;
          stackReason = `Late QB for minimal investment stack upside`;
          reasoning = `Secure QB position with late-round value`;
        } else {
          recommendedPosition = userPick.position === 'WR' ? 'RB' : 'WR';
          recommendedPlayer = `${recommendedPosition} Flyer (Round ${userPick.round})`;
          stackReason = `Late-round depth and upside target`;
          reasoning = `Build roster depth with high-upside late pick`;
        }
      }
      
      if (recommendedPosition && recommendedPlayer) {
        opportunities.push({
          round: userPick.round,
          userPick: {
            playerName: userPick.playerName,
            position: userPick.position,
            team: userPick.playerTeam,
            round: userPick.round,
            pick: userPick.pick,
            adp: userPick.adp
          },
          betterOptions: [{
            playerName: recommendedPlayer,
            position: recommendedPosition,
            team: 'Available',
            round: userPick.round,
            pick: userPick.pick,
            adp: (userPick.adp || 0) - 5
          }],
          reasoning,
          recommendedPlayer,
          stackReason,
          strategyFocus,
          strategicValue: `${strategyFocus.toLowerCase()} opportunity`
        });
      }
    });
    
    return opportunities.slice(0, 5);
  }

  function analyzeStacks(picks: any[]): any[] {
    // Group picks by NFL team using playerTeam field
    const teamGroups: { [team: string]: any[] } = {};
    
    picks.forEach(pick => {
      const team = pick.playerTeam || pick.team;
      if (team && team !== 'UNKNOWN') {
        if (!teamGroups[team]) {
          teamGroups[team] = [];
        }
        teamGroups[team].push({
          name: pick.playerName,
          position: pick.position,
          round: Math.ceil(pick.pick / 12),
          teamAffiliation: team,
          pick: pick.pick,
          adp: pick.adp,
          adpDelta: pick.adp ? (pick.adp - pick.pick) : 0
        });
      }
    });

    const stacks: any[] = [];
    
    // Week 17 Championship Week matchups
    const WEEK17_MATCHUPS: [string, string, string][] = [
      ['WAS', 'DAL', 'NFC East Rivalry — Division title implications'],
      ['MIN', 'DET', 'NFC North Battle — Division crown at stake'],
      ['KC',  'DEN', 'AFC West Clash — Mahomes vs Broncos'],
      ['CLE', 'PIT', 'AFC North Rivalry — Divisional showdown'],
      ['IND', 'JAX', 'AFC South Battle — Division title stakes'],
      ['MIA', 'TB',  'Cross-Conference — High-scoring potential'],
      ['NYJ', 'NE',  'AFC East Rivalry — Season finale'],
      ['TEN', 'NO',  'Cross-Conference — Offensive showcase'],
      ['BUF', 'PHI', 'Cross-Conference — Elite offenses clash'],
      ['SF',  'CHI', 'Cross-Conference — Weather factor'],
      ['ATL', 'LAR', 'Cross-Conference — High-scoring potential'],
      ['CAR', 'SEA', 'Cross-Conference — Playoff positioning'],
      ['CIN', 'ARI', 'Cross-Conference — Offensive firepower'],
      ['GB',  'BAL', 'Cross-Conference — Elite QBs face off'],
      ['HOU', 'LAC', 'Cross-Conference — Young stars showcase'],
      ['LV',  'NYG', 'Cross-Conference — Wild card implications'],
    ];

    // Check for Week 17 matchups FIRST (priority)
    const processedMatchups = new Set<string>();
    WEEK17_MATCHUPS.forEach(([team1, team2, context]) => {
      const team1Players = teamGroups[team1] || [];
      const team2Players = teamGroups[team2] || [];
      const matchupKey = [team1, team2].sort().join('-');
      
      if (processedMatchups.has(matchupKey)) return;
      processedMatchups.add(matchupKey);
      
      // If user has players from BOTH opposing teams
      if (team1Players.length > 0 && team2Players.length > 0) {
        stacks.push({
          type: 'Week 17 Matchup',
          players: [...team1Players, ...team2Players],
          strength: 'Elite' as 'Elite',
          description: `${team1} vs ${team2} Championship Week — ${context}`,
          nflTeam: `${team1}/${team2}`
        });
      }
    });
    
    // Analyze each team group for regular stacks (ALWAYS include individual team stacks)
    Object.entries(teamGroups).forEach(([team, players]) => {
      // Always create individual team stacks regardless of Week 17 matchups
      // Week 17 matchups are cross-team correlations, team stacks are same-team correlations
      
      if (players.length >= 2) {
        const qbs = players.filter(p => p.position === 'QB');
        const wrs = players.filter(p => p.position === 'WR');
        const tes = players.filter(p => p.position === 'TE');
        const rbs = players.filter(p => p.position === 'RB');
        
        const passCatchers = wrs.length + tes.length;
        
        let stackType = 'Mini Stack';
        let strength: 'Elite' | 'Strong' | 'Decent' | 'Weak' = 'Decent';
        let description = '';
        
        // Enhanced scoring logic to properly detect RB + WR combinations
        if (passCatchers >= 2) {
          if (qbs.length >= 1 && rbs.length >= 1) {
            stackType = 'Balanced Stack';
            strength = 'Strong';
            description = `Complete ${team} offensive stack with QB, RB, and ${passCatchers} pass-catchers`;
          } else if (qbs.length >= 1) {
            stackType = 'Team Stack';
            strength = 'Elite';
            description = `Elite ${team} passing stack with QB and ${passCatchers} receivers`;
          } else if (rbs.length >= 1) {
            stackType = 'Team Stack';
            strength = 'Elite';
            description = `Elite ${team} stack with RB and ${passCatchers} pass-catchers`;
          } else {
            stackType = 'Mini Stack';
            strength = 'Decent';
            description = `${team} receiving corps with ${passCatchers} pass-catchers`;
          }
        } else if (qbs.length >= 1 && passCatchers >= 1) {
          stackType = 'Team Stack';
          strength = 'Strong';
          description = `${team} QB + pass catcher - Strong correlation upside`;
        } else if (rbs.length >= 1 && passCatchers >= 1) {
          stackType = 'Team Stack';
          strength = 'Strong';
          description = `${team} RB + pass catcher - Strong correlation upside`;
        } else if (rbs.length >= 2) {
          stackType = 'RB Stack';
          strength = 'Decent';
          description = `${team} backfield - Handcuff protection or committee bet`;
        } else if (players.length >= 3) {
          stackType = 'Heavy Stack';
          strength = 'Strong';
          description = `${team} heavy exposure - High correlation risk/reward`;
        } else {
          stackType = 'Mini Stack';
          strength = 'Decent';
          description = `${team} mini stack - Light correlation play`;
        }
        

        
        stacks.push({
          type: stackType,
          players: players,
          strength,
          description,
          nflTeam: team
        });
      }
    });



    return stacks;
  }

  function getStrategyName(id: string): string {
    const names: any = {
      // Core Position Strategies (8 strategies)
      'zero-rb': '🚫 Zero RB',
      'anchor-rb': '🦸 Anchor RB',
      'robust-rb': '💪 Robust RB',
      'wr-avalanche': '🌊 WR Avalanche',
      '4wr-early': '⚡ 4WR Early',
      'late-qb': '⏰ Late QB',
      'hyperfragile': '🔺 Hyperfragile',
      'diversified': '🌐 Diversified',
      
      // Advanced Strategies (8 strategies)
      'contrarian': '👽 Contrarian',
      'bring-back': '🔄 Bring-Back',
      'game-stack': '🎯 Game Stack',
      'maximum-correlation': '🔥 Max Correlation',
      'championship-week': '🏆 Championship Week',
      'handcuff-heavy': '🔗 Handcuff Heavy',
      'ceiling-chaser': '🚀 Ceiling Chaser',
      'floor-prioritizer': '🛡️ Floor Prioritizer',
      
      // Team Stack Strategies (8 strategies)
      'mini-stack': '🤏 Mini Stack',
      'team-stack': '🤝 Team Stack',
      'super-stack': '💥 Super Stack',
      'onslaught': '👑 Onslaught',
      'run-back': '🏃 Run-Back',
      'skinny-stack': '🥢 Skinny Stack',
      'double-stack': '2️⃣ Double Stack',
      'leverage-play': '⚖️ Leverage Play',
      
      // Legacy support for old strategy names
      'hero-rb': '🦸 Hero RB',
      'double-hero-rb': '👯 Double Hero RB'
    };
    return names[id] || id;
  }

  function exportUserTeamOnly() {
    if (!draftState) return;
    
    const userTeam = draftState.teams[draftState.userTeamIndex];
    const userPicks = (userTeam.picks || []).sort((a: any, b: any) => a.pick - b.pick);
    
    const headers = ['Round', 'Pick', 'Player', 'Position', 'Team', 'ADP'];
    const csvData = userPicks.map((pick: any) => [
      Math.ceil(pick.pick / 12),
      pick.pick,
      pick.playerName,
      pick.position,
      pick.team,
      pick.adp || 'N/A'
    ]);

    const csvContent = [headers, ...csvData]
      .map(row => row.join(','))
      .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `my-draft-team-${draftState.sessionId}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  }

  function getGradeColor(grade: string) {
    switch (grade) {
      case 'A+': case 'A': return 'text-green-500';
      case 'A-': case 'B+': return 'text-lime-500';
      case 'B': case 'B-': return 'text-yellow-500';
      case 'C+': case 'C': return 'text-orange-500';
      default: return 'text-red-500';
    }
  }

  async function handleSaveAndExit() {
    if (!draftState?.sessionId) return;
    
    try {
      const response = await fetch("/api/draft/exit", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          roomCode: draftState.sessionId,
          userId: "user-session-123",
        }),
      });

      if (response.ok) {
        const result = await response.json();
        console.log('✅ Draft exit successful:', result);
        
        // Clear localStorage session since user manually exited
        localStorage.removeItem('draftcaster_current_session');
        console.log('🗑️ Cleared localStorage session on manual exit');
        
        // Navigate to home page
        window.location.href = '/';
      } else {
        console.error("Failed to exit draft:", response.status);
        alert("Failed to save draft. Please try again.");
      }
    } catch (error) {
      console.error("Exit draft error:", error);
      alert("Failed to save draft. Please try again.");
    }
  }

  // --- Player highlighting ---

  // COMPREHENSIVE ADVANCED STACK & STRATEGY DETECTION SYSTEM
  // Stub function to prevent errors
  function getPlayerHighlights(player: Player) {
    return [];
  }

  function analyzeCurrentBuild(picks: any[]) {
    return { strategy: "Standard", isRepeating: false };
  }

  function getContrarianTargets(position: string) {
    return { players: [], stacks: [] };
  }

  // Temporarily disabled function
  function _getPlayerHighlights(player: Player) {
    if (!draftState) return { stackBadges: [], strategyBadges: [], strategyGuidance: [] };
    
    const userTeam = draftState.teams[draftState.userTeamIndex];
    const playerTeam = (player.team || "").toUpperCase().trim();
    const stackBadges: any[] = [];
    const strategyBadges: any[] = [];
    const strategyGuidance: any[] = [];

    // Get all user's drafted picks sorted by round
    const userPicks = (userTeam.picks || []).sort((a: any, b: any) => a.pick - b.pick);
    
    // Get teammates (same team picks)
    const teammates = userPicks.filter((pick: any) => {
      if (!pick) return false;
      const pickTeam = (pick.playerTeam || pick.team || "").toString().toUpperCase().trim();
      return pickTeam === playerTeam;
    });

    // 1. QB/SKILL POSITION STACK DETECTION (Advanced)
    if (player.position === 'QB' && teammates.length > 0) {
      const skillPositions = teammates.filter((pick: any) => ['WR', 'RB', 'TE'].includes(pick.position));
      if (skillPositions.length >= 1) {
        const wrCount = skillPositions.filter(p => p.position === 'WR').length;
        const rbCount = skillPositions.filter(p => p.position === 'RB').length;
        const teCount = skillPositions.filter(p => p.position === 'TE').length;
        
        // Advanced stack classification
        if (wrCount >= 3) {
          stackBadges.push({
            type: "SuperStack",
            text: `🎯 Super Stack: QB+${wrCount}WR`,
            color: "gradient-rainbow",
            priority: 1
          });
        } else if (wrCount >= 2) {
          stackBadges.push({
            type: "DoubleStack", 
            text: `🎯 Double Stack: QB+${wrCount}WR`,
            color: "gradient-blue-green",
            priority: 1
          });
        } else if (wrCount + rbCount + teCount >= 2) {
          stackBadges.push({
            type: "QBStack",
            text: `🎯 Stack: QB+${wrCount}WR+${rbCount}RB+${teCount}TE`,
            color: "gradient-blue-green",
            priority: 1
          });
        } else {
          stackBadges.push({
            type: "SkinnyStack",
            text: `🎯 Skinny Stack: QB+${skillPositions[0].position}`,
            color: "gradient-blue",
            priority: 2
          });
        }
      }
    }
    
    // For skill positions, check QB stack potential (including this player)
    if (['WR', 'RB', 'TE'].includes(player.position)) {
      const qbOnTeam = teammates.find((pick: any) => pick.position === 'QB');
      if (qbOnTeam) {
        const allSkillPositions = [...teammates.filter((pick: any) => ['WR', 'RB', 'TE'].includes(pick.position)), {position: player.position}];
        const wrCount = allSkillPositions.filter(p => p.position === 'WR').length;
        const rbCount = allSkillPositions.filter(p => p.position === 'RB').length;
        const teCount = allSkillPositions.filter(p => p.position === 'TE').length;
        
        if (wrCount >= 3) {
          stackBadges.push({
            type: "SuperStack",
            text: `🎯 Super Stack: QB+${wrCount}WR`,
            color: "gradient-rainbow",
            priority: 1
          });
        } else if (wrCount >= 2) {
          stackBadges.push({
            type: "DoubleStack",
            text: `🎯 Double Stack: QB+${wrCount}WR`,
            color: "gradient-blue-green", 
            priority: 1
          });
        } else if (allSkillPositions.length >= 2) {
          stackBadges.push({
            type: "QBStack",
            text: `🎯 Stack: QB+${wrCount}WR+${rbCount}RB+${teCount}TE`,
            color: "gradient-blue-green",
            priority: 1
          });
        } else {
          stackBadges.push({
            type: "SkinnyStack",
            text: `🎯 Skinny Stack: QB+${player.position}`,
            color: "gradient-blue",
            priority: 2
          });
        }
      } else if (teammates.length >= 1) {
        // Team stack without QB
        const allPositions = [...teammates, {position: player.position}];
        const counts = allPositions.reduce((acc: any, p: any) => {
          acc[p.position] = (acc[p.position] || 0) + 1;
          return acc;
        }, {});
        
        const stackText = Object.entries(counts)
          .filter(([pos, count]) => (count as number) > 0)
          .map(([pos, count]) => `${count}${pos}`)
          .join('+');
          
        stackBadges.push({
          type: "TeamStack",
          text: `⚡ Team Stack: ${stackText}`,
          color: "gradient-purple",
          priority: 3
        });
      }
    }

    // 2. HANDCUFF DETECTION (Advanced RB pairs)
    if (player.position === 'RB') {
      const rbTeammates = teammates.filter((pick: any) => pick.position === 'RB');
      
      if (rbTeammates.length > 0) {
        rbTeammates.forEach((teammate: any) => {
          if (teammate.id !== player.id) {
            const isStarter = player.adp && teammate.adp && player.adp < teammate.adp;
            const playerName = player.name.split(' ').pop();
            const teammateName = teammate.playerName?.split(' ').pop() || teammate.playerName;
            
            if (isStarter) {
              stackBadges.push({
                type: "Handcuff",
                text: `🔗 Handcuff: ${playerName}+${teammateName}`,
                color: "amber",
                priority: 2
              });
            } else {
              stackBadges.push({
                type: "Handcuff",
                text: `🔗 Handcuff: ${teammateName}+${playerName}`,
                color: "amber", 
                priority: 2
              });
            }
          }
        });
        
        // RB Committee detection
        if (rbTeammates.length >= 2) {
          stackBadges.push({
            type: "Committee",
            text: `👥 RB Committee: ${rbTeammates.length + 1} RBs`,
            color: "orange",
            priority: 4
          });
        }
      }
    }

    // 3. WEEK 17 PLAYOFF MATCHUP DETECTION (2024 NFL Schedule)
    const week17Matchups: [string, string][] = [];
    const processed = new Set<string>();
    WEEK17_MATCHUPS.forEach((data, team) => {
      const matchupKey = [team, data.opponent].sort().join('-');
      if (!processed.has(matchupKey)) {
        processed.add(matchupKey);
        week17Matchups.push([team, data.opponent]);
      }
    });

    week17Matchups.forEach(([team1, team2]) => {
      if (team1 === playerTeam || team2 === playerTeam) {
        const opposingTeam = team1 === playerTeam ? team2 : team1;
        
        const hasOpposingPlayer = userPicks.some((pick: any) => {
          const pickTeam = (pick.playerTeam || pick.team || "").toString().toUpperCase().trim();
          return pickTeam === opposingTeam;
        });
        
        if (hasOpposingPlayer) {
          stackBadges.push({
            type: "Week17",
            text: `🏆 Week 17: ${playerTeam} vs ${opposingTeam}`,
            color: "gold",
            priority: 2
          });
          
          // Check for bring-back (opposing skill position)
          const opposingSkill = userPicks.find((pick: any) => {
            const pickTeam = (pick.playerTeam || pick.team || "").toString().toUpperCase().trim();
            return pickTeam === opposingTeam && ['WR', 'RB', 'TE'].includes(pick.position);
          });
          
          if (opposingSkill && ['WR', 'RB', 'TE'].includes(player.position)) {
            stackBadges.push({
              type: "BringBack",
              text: `🔄 Bring-Back: vs ${opposingSkill.position}`,
              color: "teal",
              priority: 3
            });
          }
        }
      }
    });

    // 4. GAME STACK DETECTION
    week17Matchups.forEach(([team1, team2]) => {
      const team1Count = userPicks.filter((pick: any) => {
        const pickTeam = (pick.playerTeam || pick.team || "").toString().toUpperCase().trim();
        return pickTeam === team1;
      }).length;
      
      const team2Count = userPicks.filter((pick: any) => {
        const pickTeam = (pick.playerTeam || pick.team || "").toString().toUpperCase().trim();
        return pickTeam === team2;
      }).length;
      
      if (team1Count >= 2 && team2Count >= 2 && (team1 === playerTeam || team2 === playerTeam)) {
        stackBadges.push({
          type: "GameStack",
          text: `🔥 Game Stack: ${team1} x ${team2}`,
          color: "red",
          priority: 2
        });
      }
    });

    // 5. ONSLAUGHT DETECTION (4+ from same team)
    const teamCount = userPicks.filter((pick: any) => {
      const pickTeam = (pick.playerTeam || pick.team || "").toString().toUpperCase().trim();
      return pickTeam === playerTeam;
    }).length;
    
    if (teamCount >= 4) {
      stackBadges.push({
        type: "Onslaught",
        text: `💥 Onslaught: ${teamCount} ${playerTeam} players`,
        color: "purple",
        priority: 1
      });
    }

    // 6. STRATEGY GUIDANCE (based on selected strategies)
    const allUserPicks = (userTeam.picks || []).sort((a: any, b: any) => a.pick - b.pick);
    const getPickRound = (pickNumber: number) => Math.ceil(pickNumber / 12);
    const currentRound = getPickRound(draftState.currentPick);
    const selectedStrategies = draftState.setupOptions?.enabledStrategies || [];

    selectedStrategies.forEach((strategyId: string) => {
      switch (strategyId) {
        case 'zero-rb':
          if (player.position === 'RB' && currentRound <= 5) {
            strategyGuidance.push({
              type: "StrategyConflict",
              text: "⚠️ Zero RB: Avoid RBs early",
              color: "orange",
              priority: 1
            });
          } else if (player.position === 'WR' && currentRound <= 5) {
            strategyGuidance.push({
              type: "StrategyFit",
              text: "✅ Zero RB: Perfect WR pick",
              color: "green",
              priority: 1
            });
          }
          break;
          
        case 'hero-rb':
          const rbCount = allUserPicks.filter(p => p.position === 'RB').length;
          if (player.position === 'RB' && rbCount === 0 && currentRound <= 3) {
            strategyGuidance.push({
              type: "StrategyFit",
              text: "✅ Hero RB: Elite RB target",
              color: "green",
              priority: 1
            });
          } else if (player.position === 'RB' && rbCount >= 1 && currentRound <= 6) {
            strategyGuidance.push({
              type: "StrategyConflict",
              text: "⚠️ Hero RB: Focus on WRs now",
              color: "orange",
              priority: 1
            });
          }
          break;
          
        case 'double-hero-rb':
          const doubleRbCount = allUserPicks.filter(p => p.position === 'RB').length;
          if (player.position === 'RB' && doubleRbCount < 2 && currentRound <= 4) {
            strategyGuidance.push({
              type: "StrategyFit",
              text: "✅ Double Hero: Elite RB target",
              color: "green",
              priority: 1
            });
          } else if (player.position === 'RB' && doubleRbCount >= 2 && currentRound <= 7) {
            strategyGuidance.push({
              type: "StrategyConflict",
              text: "⚠️ Double Hero: Focus WRs now",
              color: "orange",
              priority: 1
            });
          } else if (player.position === 'WR' && doubleRbCount >= 2 && currentRound <= 7) {
            strategyGuidance.push({
              type: "StrategyFit",
              text: "✅ Double Hero: Stack WRs",
              color: "green",
              priority: 1
            });
          }
          break;
          
        case 'robust-rb':
          if (player.position === 'RB' && currentRound <= 5) {
            strategyGuidance.push({
              type: "StrategyFit",
              text: "✅ Robust RB: Build RB depth",
              color: "green",
              priority: 1
            });
          }
          break;
          
        case 'wr-avalanche':
          if (player.position === 'WR' && currentRound <= 7) {
            strategyGuidance.push({
              type: "StrategyFit",
              text: "✅ WR Avalanche: Stack WRs",
              color: "green",
              priority: 1
            });
          }
          break;
          
        case '4wr-early':
          const early4WrCount = allUserPicks.filter(p => p.position === 'WR').length;
          if (player.position === 'WR' && early4WrCount < 4 && currentRound <= 6) {
            strategyGuidance.push({
              type: "StrategyFit",
              text: "✅ 4WR Early: Perfect pick",
              color: "green",
              priority: 1
            });
          } else if (player.position === 'RB' && early4WrCount < 4 && currentRound <= 6) {
            strategyGuidance.push({
              type: "StrategyConflict",
              text: "⚠️ 4WR Early: Need more WRs",
              color: "orange",
              priority: 1
            });
          }
          break;
          
        case 'late-qb':
          if (player.position === 'QB' && currentRound <= 8) {
            strategyGuidance.push({
              type: "StrategyConflict",
              text: "⚠️ Late QB: Wait on QB",
              color: "orange",
              priority: 1
            });
          } else if (player.position === 'QB' && currentRound >= 9) {
            strategyGuidance.push({
              type: "StrategyFit",
              text: "✅ Late QB: Good QB timing",
              color: "green",
              priority: 1
            });
          }
          break;
          
        case 'hyperfragile':
          const hyperRbCount = allUserPicks.filter(p => p.position === 'RB').length;
          const hyperWrCount = allUserPicks.filter(p => p.position === 'WR').length;
          if (player.position === 'WR' && currentRound <= 8) {
            strategyGuidance.push({
              type: "StrategyFit",
              text: "✅ Hyperfragile: WR focus",
              color: "green",
              priority: 1
            });
          } else if (player.position === 'RB' && hyperRbCount >= 2 && currentRound <= 8) {
            strategyGuidance.push({
              type: "StrategyConflict",
              text: "⚠️ Hyperfragile: Minimize RBs",
              color: "orange",
              priority: 1
            });
          }
          break;

        // NEW STRATEGIES - Core Position Strategies
        case 'anchor-rb':
          const anchorRbCount = allUserPicks.filter(p => p.position === 'RB').length;
          if (player.position === 'RB' && anchorRbCount === 0 && currentRound <= 3) {
            strategyGuidance.push({
              type: "StrategyFit",
              text: "✅ Anchor RB: Elite foundation",
              color: "green",
              priority: 1
            });
          } else if (player.position === 'RB' && anchorRbCount >= 1 && currentRound <= 6) {
            strategyGuidance.push({
              type: "StrategyConflict", 
              text: "⚠️ Anchor RB: Focus WRs now",
              color: "orange",
              priority: 1
            });
          }
          break;

        case 'diversified':
          const teamCounts = allUserPicks.reduce((acc: any, pick) => {
            const team = (pick.playerTeam || pick.team || "").toString().toUpperCase();
            acc[team] = (acc[team] || 0) + 1;
            return acc;
          }, {});
          if (teamCounts[playerTeam] >= 1) {
            strategyGuidance.push({
              type: "StrategyConflict",
              text: "⚠️ Diversified: Already have this team",
              color: "orange",
              priority: 1
            });
          } else {
            strategyGuidance.push({
              type: "StrategyFit",
              text: "✅ Diversified: New team exposure",
              color: "green",
              priority: 1
            });
          }
          break;

        // Advanced Strategies
        case 'contrarian':
          const lowDraftTeams = ['NYJ', 'NE', 'CAR', 'CHI', 'ARI', 'LV', 'JAX', 'TEN'];
          if (lowDraftTeams.includes(playerTeam)) {
            strategyGuidance.push({
              type: "StrategyFit",
              text: "✅ Contrarian: Under-drafted team",
              color: "green",
              priority: 1
            });
          }
          break;

        case 'bring-back':
          const foundationPick = allUserPicks[0]; // First pick as foundation
          if (foundationPick) {
            const foundationTeam = (foundationPick.playerTeam || foundationPick.team || "").toString().toUpperCase();
            const opposingTeam = getOpposingTeamW17(foundationTeam);
            if (opposingTeam && playerTeam === opposingTeam) {
              strategyGuidance.push({
                type: "StrategyFit",
                text: `✅ Bring-Back: vs ${foundationTeam}`,
                color: "green",
                priority: 1
              });
            }
          }
          break;

        case 'game-stack':
          const opposingTeam = getOpposingTeamW17(playerTeam);
          if (opposingTeam) {
            const opposingPlayers = allUserPicks.filter(pick => {
              const team = (pick.playerTeam || pick.team || "").toString().toUpperCase();
              return team === opposingTeam;
            });
            if (opposingPlayers.length >= 1) {
              strategyGuidance.push({
                type: "StrategyFit",
                text: `✅ Game Stack: vs ${opposingTeam}`,
                color: "green",
                priority: 1
              });
            }
          }
          break;

        case 'maximum-correlation':
          const passCatchers = allUserPicks.filter(p => ['WR', 'TE'].includes(p.position));
          if (['WR', 'TE'].includes(player.position) && passCatchers.length >= 4) {
            strategyGuidance.push({
              type: "StrategyFit",
              text: "✅ Max Correlation: Heavy pass game",
              color: "green",
              priority: 1
            });
          }
          break;

        case 'championship-week':
          if (getOpposingTeamW17(playerTeam)) {
            strategyGuidance.push({
              type: "StrategyFit",
              text: "✅ Championship Week: Week 17 matchup",
              color: "green",
              priority: 1
            });
          }
          break;

        case 'handcuff-heavy':
          if (player.position === 'RB') {
            const rbPairs = allUserPicks.filter(p => p.position === 'RB' && 
              (p.playerTeam || p.team || "").toString().toUpperCase() === playerTeam);
            if (rbPairs.length >= 1) {
              strategyGuidance.push({
                type: "StrategyFit",
                text: "✅ Handcuff: RB security pair",
                color: "green",
                priority: 1
              });
            }
          }
          break;

        case 'ceiling-chaser':
          if (player.adp && player.adp > 80) {
            strategyGuidance.push({
              type: "StrategyFit",
              text: "✅ Ceiling: Upside target",
              color: "green",
              priority: 1
            });
          }
          break;

        case 'floor-prioritizer':
          if (player.adp && player.adp <= 60) {
            strategyGuidance.push({
              type: "StrategyFit",
              text: "✅ Floor: Safe veteran pick",
              color: "green",
              priority: 1
            });
          }
          break;

        // Team Stack Strategies
        case 'mini-stack':
          if (teammates.length >= 1 && ['QB', 'WR', 'RB'].includes(player.position)) {
            strategyGuidance.push({
              type: "StrategyFit",
              text: "✅ Mini Stack: Team correlation",
              color: "green",
              priority: 1
            });
          }
          break;

        case 'team-stack':
          if (teammates.length >= 2) {
            strategyGuidance.push({
              type: "StrategyFit",
              text: "✅ Team Stack: 3+ team build",
              color: "green",
              priority: 1
            });
          }
          break;

        case 'super-stack':
          if (teammates.length >= 3) {
            strategyGuidance.push({
              type: "StrategyFit",
              text: "✅ Super Stack: Elite correlation",
              color: "green",
              priority: 1
            });
          }
          break;

        case 'onslaught':
          if (teammates.length >= 4) {
            strategyGuidance.push({
              type: "StrategyFit",
              text: "✅ Onslaught: Maximum exposure",
              color: "green",
              priority: 1
            });
          }
          break;

        case 'run-back':
          const hasQBStack = teammates.some(p => p.position === 'QB');
          if (player.position === 'RB' && hasQBStack) {
            strategyGuidance.push({
              type: "StrategyFit",
              text: "✅ Run-Back: vs QB stack",
              color: "green",
              priority: 1
            });
          }
          break;

        case 'skinny-stack':
          const hasQB = teammates.some(p => p.position === 'QB');
          const skillCount = teammates.filter(p => ['WR', 'RB', 'TE'].includes(p.position)).length;
          if (hasQB && skillCount === 0 && ['WR', 'RB', 'TE'].includes(player.position)) {
            strategyGuidance.push({
              type: "StrategyFit",
              text: "✅ Skinny Stack: QB + 1",
              color: "green",
              priority: 1
            });
          }
          break;

        case 'double-stack':
          const qbTeammate = teammates.find(p => p.position === 'QB');
          const doubleStackWrCount = teammates.filter(p => p.position === 'WR').length;
          if (qbTeammate && doubleStackWrCount === 1 && player.position === 'WR') {
            strategyGuidance.push({
              type: "StrategyFit",
              text: "✅ Double Stack: QB + 2 WR",
              color: "green",
              priority: 1
            });
          }
          break;

        case 'leverage-play':
          const popularTeams = ['BUF', 'KC', 'SF', 'DAL', 'MIA', 'CIN'];
          if (!popularTeams.includes(playerTeam)) {
            strategyGuidance.push({
              type: "StrategyFit",
              text: "✅ Leverage: Contrarian team",
              color: "green",
              priority: 1
            });
          }
          break;
      }
    });

    // Sort badges by priority
    stackBadges.sort((a, b) => a.priority - b.priority);
    strategyGuidance.sort((a, b) => a.priority - b.priority);

    return { 
      stackBadges,
      strategyBadges,
      strategyGuidance,
      hasTeammate: teammates.length > 0,
      stackDetails: stackBadges.map(badge => badge.text),
      teamPositions: teammates.map((pick: any) => pick.position)
    };
  }

  // DRAFT STRATEGY DETECTION SYSTEM
  function getRosterStrategies(userPicks: any[]) {
    const badges: any[] = [];
    const sortedPicks = userPicks.sort((a: any, b: any) => a.pick - b.pick);
    
    // Calculate round for each pick (12 teams)
    const getPickRound = (pickNumber: number) => Math.ceil(pickNumber / 12);
    
    // Position counts by round ranges
    const early5 = sortedPicks.filter(p => getPickRound(p.pick) <= 5);
    const early6 = sortedPicks.filter(p => getPickRound(p.pick) <= 6);
    const early7 = sortedPicks.filter(p => getPickRound(p.pick) <= 7);
    const first3 = sortedPicks.filter(p => getPickRound(p.pick) <= 3);
    
    const wrCount5 = early5.filter(p => p.position === 'WR').length;
    const wrCount6 = early6.filter(p => p.position === 'WR').length;
    const wrCount7 = early7.filter(p => p.position === 'WR').length;
    const rbCount5 = early5.filter(p => p.position === 'RB').length;
    const rbCount3 = first3.filter(p => p.position === 'RB').length;
    
    // Zero RB Strategy
    if (rbCount5 === 0 && early5.length >= 5) {
      badges.push({
        type: "ZeroRB",
        text: "🚫 Zero RB",
        color: "indigo",
        priority: 1
      });
    }
    
    // Hero RB Strategy
    else if (rbCount3 === 1 && wrCount6 >= 4) {
      badges.push({
        type: "HeroRB", 
        text: "🦸 Hero RB",
        color: "emerald",
        priority: 1
      });
    }
    
    // Double Hero RB
    else if (rbCount3 === 2 && wrCount6 >= 3) {
      badges.push({
        type: "DoubleHeroRB",
        text: "👯 Double Hero RB", 
        color: "green",
        priority: 1
      });
    }
    
    // Robust RB
    else if (rbCount5 >= 3) {
      badges.push({
        type: "RobustRB",
        text: "💪 Robust RB",
        color: "lime",
        priority: 1
      });
    }
    
    // WR Avalanche
    if (wrCount7 >= 5) {
      badges.push({
        type: "WRAvalanche",
        text: "🌊 WR Avalanche",
        color: "cyan",
        priority: 1
      });
    }
    
    // 4WR Early
    else if (wrCount6 >= 4) {
      badges.push({
        type: "4WREarly",
        text: "⚡ 4WR Early",
        color: "sky",
        priority: 2
      });
    }
    
    // Late QB Strategy
    const firstQB = sortedPicks.find(p => p.position === 'QB');
    if (firstQB && getPickRound(firstQB.pick) >= 8) {
      badges.push({
        type: "LateQB",
        text: "⏰ Late QB",
        color: "slate",
        priority: 3
      });
    }
    
    // Hyperfragile (2-3 RBs early, then all skill)
    if (rbCount5 >= 2 && rbCount5 <= 3 && wrCount7 >= 5) {
      badges.push({
        type: "Hyperfragile",
        text: "🔺 Hyperfragile",
        color: "amber",
        priority: 2
      });
    }

    return badges.sort((a, b) => a.priority - b.priority);
  }

  // Advanced guidance features for player cards
  const analyzeAdvancedGuidance = (player: Player) => {
    if (!isGuidedDraft || !guidanceData) return null;
    
    const userPicks = draftState?.teams[draftState.userTeamIndex]?.picks || [];
    const analysis: any = {};
    
    // 1. Draft Path Tooltip - How this pick changes your build
    const currentBuild = getRosterStrategies(userPicks);
    const projectedPicks = [...userPicks, { ...player, pick: totalPicks + 1, round: Math.ceil((totalPicks + 1) / 12) }];
    const newBuild = getRosterStrategies(projectedPicks);
    
    if (currentBuild[0]?.type !== newBuild[0]?.type) {
      analysis.draftPath = {
        icon: '✴️',
        title: 'Build Shift',
        change: `${currentBuild[0]?.text || 'Balanced'} → ${newBuild[0]?.text || 'New Strategy'}`,
        impact: newBuild[0]?.type === 'ZeroRB' ? 'Pivoting to WR-heavy approach' :
                newBuild[0]?.type === 'HeroRB' ? 'Committing to single anchor RB' :
                newBuild[0]?.type === 'RobustRB' ? 'Strengthening RB depth' :
                'Adjusting roster construction'
      };
    }
    
    // 2. Magnet Picks - Fits multiple stacks
    const magnetScore = [];
    const teamStacks = userPicks.reduce((acc, pick) => {
      const team = pick.playerTeam || pick.team;
      if (!acc[team]) acc[team] = [];
      acc[team].push(pick);
      return acc;
    }, {} as Record<string, any[]>);
    
    // Check team stack potential
    if (teamStacks[player.team]?.length >= 1) {
      magnetScore.push(`${player.team} Stack (${teamStacks[player.team].length + 1} players)`);
    }
    
    // Check Week 17 potential
    const week17Games = getWeek17Games();
    const hasWeek17 = week17Games.some(game => 
      (game.home === player.team || game.away === player.team) &&
      userPicks.some(p => p.playerTeam === game.home || p.playerTeam === game.away)
    );
    if (hasWeek17) {
      magnetScore.push('Week 17 correlation');
    }
    
    // Check position correlation
    const hasQB = userPicks.some(p => p.position === 'QB' && p.playerTeam === player.team);
    if (hasQB && ['WR', 'TE'].includes(player.position)) {
      magnetScore.push('QB Stack correlation');
    }
    
    if (magnetScore.length >= 2) {
      analysis.magnetPick = {
        icon: '🧲',
        title: 'Magnet Pick',
        stacks: magnetScore,
        description: `Fits ${magnetScore.length} high-value correlations`
      };
    }
    
    // 3. Smart Stack Advisor
    const stackAdvice = [];
    const positionCounts = userPicks.reduce((acc, pick) => {
      acc[pick.position] = (acc[pick.position] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    
    // Check if player creates valuable stack AND fits build needs
    if (player.position === 'WR' && positionCounts.WR < 4 && teamStacks[player.team]?.length >= 1) {
      stackAdvice.push({ type: 'Build+Stack', text: 'WR need + team correlation' });
    }
    if (player.position === 'QB' && !positionCounts.QB && userPicks.some(p => p.playerTeam === player.team)) {
      stackAdvice.push({ type: 'QB Stack', text: 'Complete pass-game stack' });
    }
    
    if (stackAdvice.length > 0) {
      analysis.smartStack = {
        icon: '🎯',
        title: 'Smart Stack',
        advice: stackAdvice
      };
    }
    
    // 4. Exposure Flip - Balance over-exposure
    const teamExposure = Object.entries(teamStacks)
      .map(([team, players]) => ({ team, count: players.length }))
      .sort((a, b) => b.count - a.count);
    
    const maxExposure = teamExposure[0];
    if (maxExposure && maxExposure.count >= 3 && player.team !== maxExposure.team) {
      analysis.exposureFlip = {
        icon: '⚖️',
        title: 'Exposure Balance',
        text: `Diversify from ${maxExposure.team} (${maxExposure.count} players)`,
        newTeam: player.team
      };
    }
    
    // 5. Field-Leveraged Picks
    const fieldData = guidanceData.topPlayersByPosition?.[player.position] || [];
    const playerFieldData = fieldData.find((p: any) => p.name === player.name);
    
    // Calculate exposure based on field data or estimate from ADP
    let playerFieldRate = playerFieldData?.exposure || 0;
    
    // If no exposure data, estimate based on ADP (higher ADP = lower ownership)
    if (!playerFieldRate && player.adp) {
      // Rough estimate: top 20 picks = 40-60% owned, picks 21-50 = 20-40%, etc.
      if (player.adp <= 20) {
        playerFieldRate = Math.round(60 - (player.adp * 1));
      } else if (player.adp <= 50) {
        playerFieldRate = Math.round(40 - ((player.adp - 20) * 0.67));
      } else if (player.adp <= 100) {
        playerFieldRate = Math.round(20 - ((player.adp - 50) * 0.3));
      } else {
        playerFieldRate = Math.round(5 - ((player.adp - 100) * 0.03));
      }
      playerFieldRate = Math.max(1, Math.min(60, playerFieldRate)); // Keep between 1-60%
    }
    
    if (playerFieldRate < 15 && player.adp && player.adp <= 100) {
      analysis.fieldLeverage = {
        icon: '💎',
        title: 'Field Leverage',
        exposure: `${playerFieldRate}% owned`,
        edge: 'Contrarian value play'
      };
    }
    
    // 6. Diversifier Mode
    const existingStrategies = guidanceData.draftPositionHistory?.[draftState.userTeamIndex + 1]?.usedStacks || [];
    if (existingStrategies.includes(player.team)) {
      analysis.diversifier = {
        icon: '🔄',
        title: 'Diversify',
        warning: `Already used ${player.team} in previous drafts`,
        suggestion: 'Consider different team for unique build'
      };
    }
    
    return analysis;
  };

  // Mini Correlation Grid Component
  const MiniCorrelationGrid = ({ picks }: { picks: any[] }) => {
    const qbs = picks.filter(p => p.position === 'QB');
    const pass_catchers = picks.filter(p => ['WR', 'TE'].includes(p.position));
    
    if (qbs.length === 0 || pass_catchers.length === 0) return null;
    
    const correlations = qbs.map(qb => {
      const teammates = pass_catchers.filter(pc => pc.playerTeam === qb.playerTeam);
      return { qb, teammates };
    }).filter(c => c.teammates.length > 0);
    
    if (correlations.length === 0) return null;
    
    return (
      <div className="mt-2 p-2 bg-slate-800/50 rounded text-xs">
        <div className="flex items-center gap-1 mb-1 text-slate-400">
          <span className="text-[10px]">⚡</span>
          <span className="font-medium">QB Correlations</span>
        </div>
        {correlations.map((corr, idx) => (
          <div key={idx} className="flex items-center gap-1 text-[10px]">
            <span className="text-red-400">{corr.qb.playerName}</span>
            <span className="text-slate-500">→</span>
            {corr.teammates.map((tm, tmIdx) => (
              <span key={tmIdx} className={`${tm.position === 'WR' ? 'text-yellow-400' : 'text-blue-400'}`}>
                {tm.playerName}
              </span>
            ))}
          </div>
        ))}
      </div>
    );
  };

  // --- Enhanced Setup form ---
  if (!draftState || showSetup) {
    return (
      <div className="min-h-screen p-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-8">
            <div className="flex justify-center mb-4">
              <h1 className="text-3xl sm:text-4xl font-bold bg-gradient-to-r from-blue-600 to-green-600 bg-clip-text text-transparent">
                DraftCaster Simulator
              </h1>
            </div>
            <p className="text-xl text-muted-foreground">Professional Fantasy Football Draft Experience</p>
          </div>

          {/* Completed Drafts Section */}
          <CompletedDrafts />

          <Card className="glass-card neon-border">
            <CardHeader className="bg-gradient-to-r from-primary/20 to-accent/20 rounded-t-xl">
              <CardTitle className="text-2xl font-bold text-center gradient-text">Enhanced Draft Setup</CardTitle>
            </CardHeader>
            <CardContent className="p-8">
              <div className="space-y-8">
                {/* Draft Position */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <label className="flex items-center gap-2 text-sm font-medium text-foreground mb-3 cursor-help">
                            Draft Position (1-12)
                            <Info className="h-4 w-4 text-gray-400" />
                          </label>
                        </TooltipTrigger>
                        <TooltipContent className="max-w-xs">
                          <div className="space-y-2">
                            <p className="font-semibold">Your Pick Order in Draft</p>
                            <ul className="text-xs space-y-1">
                              <li>• <strong>Early (1-3):</strong> Get top-tier talent first</li>
                              <li>• <strong>Middle (4-9):</strong> Balanced pick timing</li>
                              <li>• <strong>Late (10-12):</strong> Back-to-back picks in snake draft</li>
                            </ul>
                          </div>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                    <select
                      value={setupOptions.draftPosition}
                      onChange={(e) => setSetupOptions(prev => ({ ...prev, draftPosition: parseInt(e.target.value) }))}
                      className="modern-input w-full"
                    >
                      {Array.from({ length: 12 }, (_, i) => (
                        <option key={i + 1} value={i + 1}>
                          Position {i + 1} {i + 1 <= 3 ? '(Early)' : i + 1 <= 9 ? '(Middle)' : '(Late)'}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* DraftCaster Token Field */}
                  <div>
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <label className="flex items-center gap-2 text-sm font-medium text-foreground mb-3 cursor-help">
                            DraftCaster Premium Token (Optional)
                            <Info className="h-4 w-4 text-gray-400" />
                          </label>
                        </TooltipTrigger>
                        <TooltipContent className="max-w-xs">
                          <div className="space-y-2">
                            <p className="font-semibold">Unlock Premium AI Guidance</p>
                            <ul className="text-xs space-y-1">
                              <li>• <strong>Field Analysis:</strong> Real exposure rates vs field</li>
                              <li>• <strong>Strategic Insights:</strong> Advanced analytics</li>
                              <li>• <strong>Contrarian Plays:</strong> Identify unique builds</li>
                              <li>• Get your token from DraftCaster.com dashboard</li>
                            </ul>
                          </div>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                    <Input
                      type="text"
                      placeholder="Enter your DraftCaster token to enable premium guidance"
                      value={draftcasterToken}
                      onChange={(e) => setDraftcasterToken(e.target.value)}
                      className="modern-input"
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      Visit DraftCaster.com → Dashboard → Generate Token for premium features
                    </p>
                  </div>
                </div>

                {/* Draft Strategies */}
                <div>
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <label className="flex items-center gap-2 text-lg font-semibold text-foreground mb-4 cursor-help">
                          Draft Strategies (Select Multiple)
                          <Info className="h-4 w-4 text-gray-400" />
                        </label>
                      </TooltipTrigger>
                      <TooltipContent className="max-w-sm">
                        <div className="space-y-2">
                          <p className="font-semibold">Strategic Draft Approaches</p>
                          <p className="text-xs">Choose strategies that align with your fantasy philosophy:</p>
                          <ul className="text-xs space-y-1">
                            <li>• <strong>Position Strategies:</strong> Zero RB, Robust RB focus</li>
                            <li>• <strong>Timing Strategies:</strong> Late QB, 4WR Early</li>
                            <li>• <strong>Stack Strategies:</strong> Team correlations for upside</li>
                            <li>• <strong>Risk Strategies:</strong> Floor vs Ceiling approaches</li>
                          </ul>
                          <p className="text-xs text-gray-300">Selected strategies will highlight recommended players during your draft.</p>
                        </div>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                  <p className="text-sm text-white mb-4">
                    Select strategies to get guidance and player recommendations during your draft
                  </p>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {[
                      // Core Position Strategies (8 strategies)
                      { id: 'zero-rb', name: '🚫 Zero RB', desc: 'No RBs in first 5 rounds - prioritizing WR depth' },
                      { id: 'anchor-rb', name: '🦸 Anchor RB', desc: '1 elite RB rounds 1-3, then WR heavy' },
                      { id: 'robust-rb', name: '💪 Robust RB', desc: '3+ RBs early - position strength approach' },
                      { id: 'wr-avalanche', name: '🌊 WR Avalanche', desc: '5+ WRs by round 7 - ceiling maximizing' },
                      { id: '4wr-early', name: '⚡ 4WR Early', desc: '4 WRs in first 6 rounds - receiver priority' },
                      { id: 'late-qb', name: '⏰ Late QB', desc: 'QB after round 8 - streaming approach' },
                      { id: 'hyperfragile', name: '🔺 Hyperfragile', desc: '2-3 RBs total, rest WR/TE - high variance' },
                      { id: 'diversified', name: '🌐 Diversified', desc: 'Max 1 player per NFL team - spread risk' },
                      
                      // Advanced Strategies (8 strategies)  
                      { id: 'contrarian', name: '👽 Contrarian', desc: '3+ players from under-drafted teams' },
                      { id: 'bring-back', name: '🔄 Bring-Back', desc: 'Stack opposing team vs your foundation pick' },
                      { id: 'game-stack', name: '🎯 Game Stack', desc: '2+ players from same NFL matchup' },
                      { id: 'maximum-correlation', name: '🔥 Max Correlation', desc: '5+ pass catchers from 2 teams max' },
                      { id: 'championship-week', name: '🏆 Championship Week', desc: 'Target Week 17 playoff matchups' },
                      { id: 'handcuff-heavy', name: '🔗 Handcuff Heavy', desc: '3+ RB handcuff pairs for security' },
                      { id: 'ceiling-chaser', name: '🚀 Ceiling Chaser', desc: 'Young breakout candidates over safe vets' },
                      { id: 'floor-prioritizer', name: '🛡️ Floor Prioritizer', desc: 'Target consistent weekly performers' },
                      
                      // Team Stack Strategies (8 strategies)
                      { id: 'mini-stack', name: '🤏 Mini Stack', desc: '2 players same team - QB+WR or RB+WR' },
                      { id: 'team-stack', name: '🤝 Team Stack', desc: '3 players same team for correlation' },
                      { id: 'super-stack', name: '💥 Super Stack', desc: '4+ players same team - elite correlation' },
                      { id: 'onslaught', name: '👑 Onslaught', desc: '5+ players same team - maximum exposure' },
                      { id: 'run-back', name: '🏃 Run-Back', desc: 'Pair opposing RB with WR/TE stack' },
                      { id: 'skinny-stack', name: '🥢 Skinny Stack', desc: 'QB + single pass catcher only' },
                      { id: 'double-stack', name: '2️⃣ Double Stack', desc: 'QB + 2 pass catchers same team' },
                      { id: 'leverage-play', name: '⚖️ Leverage Play', desc: 'Fade popular teams, target contrarian builds' }
                    ].map((strategy) => (
                      <div
                        key={strategy.id}
                        className={`glass-card p-3 cursor-pointer transition-all duration-300 ${
                          setupOptions.enabledStrategies.includes(strategy.id)
                            ? 'border-primary bg-primary/20 text-white'
                            : 'hover:border-primary/50'
                        }`}
                        onClick={() => {
                          if (setupOptions.enabledStrategies.includes(strategy.id)) {
                            setSetupOptions(prev => ({
                              ...prev,
                              enabledStrategies: prev.enabledStrategies.filter(s => s !== strategy.id)
                            }));
                          } else {
                            setSetupOptions(prev => ({
                              ...prev,
                              enabledStrategies: [...prev.enabledStrategies, strategy.id]
                            }));
                          }
                        }}
                      >
                        <div className="font-medium mb-1 text-white text-sm">{strategy.name}</div>
                        <div className="text-xs text-gray-300">{strategy.desc}</div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 p-3 glass-card border-primary/30 bg-primary/10">
                    <div className="text-sm text-primary font-medium mb-1">💡 Strategy Guidance</div>
                    <div className="text-xs text-gray-300">
                      Selected strategies will highlight recommended players and show strategy adherence badges.
                      The system also auto-detects your actual strategy as you draft.
                    </div>
                  </div>
                </div>

                {/* Team Stacks */}
                <div>
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <label className="flex items-center gap-2 text-lg font-semibold text-foreground mb-4 cursor-help">
                          Team Stacks
                          <Info className="h-4 w-4 text-gray-400" />
                        </label>
                      </TooltipTrigger>
                      <TooltipContent className="max-w-sm">
                        <div className="space-y-2">
                          <p className="font-semibold">NFL Team Correlation Strategy</p>
                          <p className="text-xs">Stack multiple players from the same NFL team for shared upside:</p>
                          <ul className="text-xs space-y-1">
                            <li>• <strong>QB + WR:</strong> Basic stack for passing TDs</li>
                            <li>• <strong>QB + 2 WRs:</strong> Double stack for big weeks</li>
                            <li>• <strong>QB + RB + WR:</strong> Triple stack for maximum correlation</li>
                            <li>• <strong>Popular Stacks:</strong> KC, MIA, BUF, SF offenses</li>
                          </ul>
                          <p className="text-xs text-gray-300">Selected teams will be prioritized during player recommendations.</p>
                        </div>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                  <p className="text-sm text-muted-foreground mb-4">
                    Select teams to prioritize stacking QB + skill players from the same team
                  </p>
                  
                  {/* AFC Conference */}
                  <div className="mb-6">
                    <h4 className="text-md font-medium text-primary mb-3">AFC Conference</h4>
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                      {/* AFC East */}
                      <div className="space-y-2">
                        <h5 className="text-sm font-semibold text-muted-foreground border-b border-border pb-1">AFC East</h5>
                        {['BUF', 'MIA', 'NYJ', 'NE'].map((team) => (
                          <div
                            key={team}
                            className={`glass-card p-2 cursor-pointer text-center text-sm transition-all duration-300 ${
                              setupOptions.enabledTeamStacks.includes(team)
                                ? 'border-primary bg-primary/20 text-white'
                                : 'hover:border-primary/50 text-white'
                            }`}
                            onClick={() => {
                              if (setupOptions.enabledTeamStacks.includes(team)) {
                                setSetupOptions(prev => ({
                                  ...prev,
                                  enabledTeamStacks: prev.enabledTeamStacks.filter(t => t !== team)
                                }));
                              } else {
                                setSetupOptions(prev => ({
                                  ...prev,
                                  enabledTeamStacks: [...prev.enabledTeamStacks, team]
                                }));
                              }
                            }}
                          >
                            {team}
                          </div>
                        ))}
                      </div>
                      
                      {/* AFC North */}
                      <div className="space-y-2">
                        <h5 className="text-sm font-semibold text-muted-foreground border-b border-border pb-1">AFC North</h5>
                        {['BAL', 'CIN', 'CLE', 'PIT'].map((team) => (
                          <div
                            key={team}
                            className={`glass-card p-2 cursor-pointer text-center text-sm transition-all duration-300 ${
                              setupOptions.enabledTeamStacks.includes(team)
                                ? 'border-primary bg-primary/20 text-white'
                                : 'hover:border-primary/50 text-white'
                            }`}
                            onClick={() => {
                              if (setupOptions.enabledTeamStacks.includes(team)) {
                                setSetupOptions(prev => ({
                                  ...prev,
                                  enabledTeamStacks: prev.enabledTeamStacks.filter(t => t !== team)
                                }));
                              } else {
                                setSetupOptions(prev => ({
                                  ...prev,
                                  enabledTeamStacks: [...prev.enabledTeamStacks, team]
                                }));
                              }
                            }}
                          >
                            {team}
                          </div>
                        ))}
                      </div>
                      
                      {/* AFC South */}
                      <div className="space-y-2">
                        <h5 className="text-sm font-semibold text-muted-foreground border-b border-border pb-1">AFC South</h5>
                        {['HOU', 'IND', 'JAX', 'TEN'].map((team) => (
                          <div
                            key={team}
                            className={`glass-card p-2 cursor-pointer text-center text-sm transition-all duration-300 ${
                              setupOptions.enabledTeamStacks.includes(team)
                                ? 'border-primary bg-primary/20 text-white'
                                : 'hover:border-primary/50 text-white'
                            }`}
                            onClick={() => {
                              if (setupOptions.enabledTeamStacks.includes(team)) {
                                setSetupOptions(prev => ({
                                  ...prev,
                                  enabledTeamStacks: prev.enabledTeamStacks.filter(t => t !== team)
                                }));
                              } else {
                                setSetupOptions(prev => ({
                                  ...prev,
                                  enabledTeamStacks: [...prev.enabledTeamStacks, team]
                                }));
                              }
                            }}
                          >
                            {team}
                          </div>
                        ))}
                      </div>
                      
                      {/* AFC West */}
                      <div className="space-y-2">
                        <h5 className="text-sm font-semibold text-muted-foreground border-b border-border pb-1">AFC West</h5>
                        {['KC', 'LAC', 'DEN', 'LV'].map((team) => (
                          <div
                            key={team}
                            className={`glass-card p-2 cursor-pointer text-center text-sm transition-all duration-300 ${
                              setupOptions.enabledTeamStacks.includes(team)
                                ? 'border-primary bg-primary/20 text-white'
                                : 'hover:border-primary/50 text-white'
                            }`}
                            onClick={() => {
                              if (setupOptions.enabledTeamStacks.includes(team)) {
                                setSetupOptions(prev => ({
                                  ...prev,
                                  enabledTeamStacks: prev.enabledTeamStacks.filter(t => t !== team)
                                }));
                              } else {
                                setSetupOptions(prev => ({
                                  ...prev,
                                  enabledTeamStacks: [...prev.enabledTeamStacks, team]
                                }));
                              }
                            }}
                          >
                            {team}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* NFC Conference */}
                  <div>
                    <h4 className="text-md font-medium text-red-700 mb-3">NFC Conference</h4>
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                      {/* NFC East */}
                      <div className="space-y-2">
                        <h5 className="text-sm font-semibold text-muted-foreground border-b border-border pb-1">NFC East</h5>
                        {['DAL', 'PHI', 'NYG', 'WAS'].map((team) => (
                          <div
                            key={team}
                            className={`glass-card p-2 cursor-pointer text-center text-sm transition-all duration-300 ${
                              setupOptions.enabledTeamStacks.includes(team)
                                ? 'border-primary bg-primary/20 text-white'
                                : 'hover:border-primary/50 text-white'
                            }`}
                            onClick={() => {
                              if (setupOptions.enabledTeamStacks.includes(team)) {
                                setSetupOptions(prev => ({
                                  ...prev,
                                  enabledTeamStacks: prev.enabledTeamStacks.filter(t => t !== team)
                                }));
                              } else {
                                setSetupOptions(prev => ({
                                  ...prev,
                                  enabledTeamStacks: [...prev.enabledTeamStacks, team]
                                }));
                              }
                            }}
                          >
                            {team}
                          </div>
                        ))}
                      </div>
                      
                      {/* NFC North */}
                      <div className="space-y-2">
                        <h5 className="text-sm font-semibold text-muted-foreground border-b border-border pb-1">NFC North</h5>
                        {['DET', 'GB', 'MIN', 'CHI'].map((team) => (
                          <div
                            key={team}
                            className={`glass-card p-2 cursor-pointer text-center text-sm transition-all duration-300 ${
                              setupOptions.enabledTeamStacks.includes(team)
                                ? 'border-primary bg-primary/20 text-white'
                                : 'hover:border-primary/50 text-white'
                            }`}
                            onClick={() => {
                              if (setupOptions.enabledTeamStacks.includes(team)) {
                                setSetupOptions(prev => ({
                                  ...prev,
                                  enabledTeamStacks: prev.enabledTeamStacks.filter(t => t !== team)
                                }));
                              } else {
                                setSetupOptions(prev => ({
                                  ...prev,
                                  enabledTeamStacks: [...prev.enabledTeamStacks, team]
                                }));
                              }
                            }}
                          >
                            {team}
                          </div>
                        ))}
                      </div>
                      
                      {/* NFC South */}
                      <div className="space-y-2">
                        <h5 className="text-sm font-semibold text-muted-foreground border-b border-border pb-1">NFC South</h5>
                        {['ATL', 'NO', 'TB', 'CAR'].map((team) => (
                          <div
                            key={team}
                            className={`glass-card p-2 cursor-pointer text-center text-sm transition-all duration-300 ${
                              setupOptions.enabledTeamStacks.includes(team)
                                ? 'border-primary bg-primary/20 text-white'
                                : 'hover:border-primary/50 text-white'
                            }`}
                            onClick={() => {
                              if (setupOptions.enabledTeamStacks.includes(team)) {
                                setSetupOptions(prev => ({
                                  ...prev,
                                  enabledTeamStacks: prev.enabledTeamStacks.filter(t => t !== team)
                                }));
                              } else {
                                setSetupOptions(prev => ({
                                  ...prev,
                                  enabledTeamStacks: [...prev.enabledTeamStacks, team]
                                }));
                              }
                            }}
                          >
                            {team}
                          </div>
                        ))}
                      </div>
                      
                      {/* NFC West */}
                      <div className="space-y-2">
                        <h5 className="text-sm font-semibold text-muted-foreground border-b border-border pb-1">NFC West</h5>
                        {['SF', 'LAR', 'SEA', 'ARI'].map((team) => (
                          <div
                            key={team}
                            className={`glass-card p-2 cursor-pointer text-center text-sm transition-all duration-300 ${
                              setupOptions.enabledTeamStacks.includes(team)
                                ? 'border-primary bg-primary/20 text-white'
                                : 'hover:border-primary/50 text-white'
                            }`}
                            onClick={() => {
                              if (setupOptions.enabledTeamStacks.includes(team)) {
                                setSetupOptions(prev => ({
                                  ...prev,
                                  enabledTeamStacks: prev.enabledTeamStacks.filter(t => t !== team)
                                }));
                              } else {
                                setSetupOptions(prev => ({
                                  ...prev,
                                  enabledTeamStacks: [...prev.enabledTeamStacks, team]
                                }));
                              }
                            }}
                          >
                            {team}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Week 17 Matchups */}
                <div>
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <label className="flex items-center gap-2 text-lg font-semibold text-foreground mb-4 cursor-help">
                          Week 17 Championship Matchups
                          <Info className="h-4 w-4 text-gray-400" />
                        </label>
                      </TooltipTrigger>
                      <TooltipContent className="max-w-sm">
                        <div className="space-y-2">
                          <p className="font-semibold">Championship Week Strategy</p>
                          <p className="text-xs">Target players from high-scoring Week 17 matchups when divisions and playoffs are decided:</p>
                          <ul className="text-xs space-y-1">
                            <li>• <strong>Division Rivalries:</strong> WAS vs DAL, CLE vs PIT</li>
                            <li>• <strong>High-Scoring Games:</strong> KC vs DEN, MIA vs TB</li>
                            <li>• <strong>Both Sides Stack:</strong> Draft players from both teams</li>
                            <li>• <strong>Elite Ceiling:</strong> When both teams need wins</li>
                          </ul>
                          <p className="text-xs text-gray-300">Championship week correlations provide maximum upside when it matters most.</p>
                        </div>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                  <p className="text-sm text-white mb-4">
                    Target players from high-scoring Week 17 matchups for championship potential
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {[
                      { teams: 'WAS vs DAL', label: 'NFC East Rivalry', note: 'Division title implications' },
                      { teams: 'MIN vs DET', label: 'NFC North Battle', note: 'Division crown at stake' },
                      { teams: 'KC vs DEN', label: 'AFC West Clash', note: 'Mahomes vs Broncos' },
                      { teams: 'CLE vs PIT', label: 'AFC North Rivalry', note: 'Divisional showdown' },
                      { teams: 'IND vs JAX', label: 'AFC South Battle', note: 'Division title stakes' },
                      { teams: 'MIA vs TB', label: 'Cross-Conference', note: 'High-scoring potential' },
                      { teams: 'NYJ vs NE', label: 'AFC East Rivalry', note: 'Season finale rivalry' },
                      { teams: 'TEN vs NO', label: 'Cross-Conference', note: 'Offensive showcase' },
                      { teams: 'BUF vs PHI', label: 'Cross-Conference', note: 'Elite offenses clash' },
                      { teams: 'SF vs CHI', label: 'Cross-Conference', note: 'Weather factor' },
                      { teams: 'ATL vs LAR', label: 'Cross-Conference', note: 'High-scoring potential' },
                      { teams: 'CAR vs SEA', label: 'Cross-Conference', note: 'Playoff positioning' },
                      { teams: 'CIN vs ARI', label: 'Cross-Conference', note: 'Offensive firepower' },
                      { teams: 'GB vs BAL', label: 'Cross-Conference', note: 'Elite QBs face off' },
                      { teams: 'HOU vs LAC', label: 'Cross-Conference', note: 'Young stars showcase' },
                      { teams: 'LV vs NYG', label: 'Cross-Conference', note: 'Wild card implications' }
                    ].map((matchup, index) => (
                      <div key={index} className={`glass-card p-3 cursor-pointer transition-all duration-300 ${
                        setupOptions.enabledW17Matchups.includes(matchup.teams)
                          ? 'border-primary bg-primary/20 text-white'
                          : 'hover:border-primary/50'
                      }`}>
                        <label className="flex items-start space-x-3 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={setupOptions.enabledW17Matchups.includes(matchup.teams)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSetupOptions(prev => ({
                                  ...prev,
                                  enabledW17Matchups: [...prev.enabledW17Matchups, matchup.teams]
                                }));
                              } else {
                                setSetupOptions(prev => ({
                                  ...prev,
                                  enabledW17Matchups: prev.enabledW17Matchups.filter(m => m !== matchup.teams)
                                }));
                              }
                            }}
                            className="mt-1 h-4 w-4 text-primary focus:ring-primary border-border rounded"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="text-sm font-medium text-white">
                              {matchup.teams}
                            </div>
                            <div className="text-xs text-primary font-medium">
                              {matchup.label}
                            </div>
                            <div className="text-xs text-gray-300 mt-1">
                              {matchup.note}
                            </div>
                          </div>
                        </label>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Advanced Draft Guide Token */}
                <div className="mt-6">
                  <MobileTooltip
                    content={
                      <div className="space-y-2">
                        <p className="font-semibold">DraftCaster Advanced Draft Guide</p>
                        <p className="text-xs">Enhance your draft with AI-powered insights:</p>
                        <ul className="text-xs space-y-1">
                          <li>• Player exposure analysis from your past drafts</li>
                          <li>• Contrarian opportunities vs field trends</li>
                          <li>• Stack recommendations based on your history</li>
                          <li>• Real-time strategy adjustments</li>
                        </ul>
                        <p className="text-xs text-gray-300">Get your token from DraftCaster.com</p>
                      </div>
                    }
                  >
                    <label className="flex items-center gap-2 text-lg font-semibold text-white mb-4 cursor-help">
                      Activate Advanced Draft Guide (Optional)
                      <Info className="h-4 w-4 text-gray-400" />
                    </label>
                  </MobileTooltip>
                  <Input
                    type="text"
                    placeholder="Paste your DraftCaster token here"
                    value={draftcasterToken}
                    onChange={(e) => setDraftcasterToken(e.target.value)}
                    className="modern-input font-mono text-sm"
                  />
                  {draftcasterToken && (
                    <p className="text-xs text-green-400 mt-2 flex items-center gap-1">
                      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                      Advanced Draft Guide activated
                    </p>
                  )}
                </div>

                <div className="pt-6 border-t border-gray-200">
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          onClick={handleStartDraft}
                          disabled={isLoading}
                          className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-bold py-4 px-8 rounded-lg text-lg"
                        >
                          {isLoading ? "Starting Draft..." : "Start Advanced Mock Draft"}
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent className="max-w-sm">
                        <div className="space-y-2">
                          <p className="font-semibold">Begin Your Draft Experience</p>
                          <p className="text-xs">Starting your draft will:</p>
                          <ul className="text-xs space-y-1">
                            <li>• Create a 12-team, 20-round snake draft</li>
                            <li>• Place you in your selected draft position</li>
                            <li>• Load 350+ NFL players with current ADP data</li>
                            <li>• Begin AI auto-drafting until your turn</li>
                            <li>• Provide real-time strategy guidance</li>
                            <li>• Track all your selected preferences</li>
                          </ul>
                          <p className="text-xs text-gray-300">Your draft will be saved and you can resume anytime.</p>
                        </div>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // --- Draft Room ---
  return (
    <div className="min-h-screen" id="top">
      {/* Header - Fixed/Sticky */}
      <div className="fixed top-0 left-0 right-0 z-50 glass-card border-b border-border/30 p-3 sm:p-4 backdrop-blur-lg">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex-1">
              <div className="flex items-center gap-3">
                <h2 className="text-lg font-bold bg-gradient-to-r from-blue-600 to-green-600 bg-clip-text text-transparent">
                  DraftCaster Simulator
                </h2>
                <div className="flex items-center gap-2">
                  <p className="text-sm text-muted-foreground">
                    Round {Math.ceil((totalPicks + 1) / 12)} • Pick {totalPicks + 1}/240
                  </p>
                  {!isUserTurn && (
                    <button 
                      onClick={async () => {
                        try {
                          console.log('🔧 Manual AI trigger clicked for room:', draftState.sessionId);
                          const res = await fetch('/api/draft/trigger-ai', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ roomCode: draftState.sessionId })
                          });
                          const result = await res.json();
                          console.log('🔧 Manual AI trigger result:', result);
                        } catch (error) {
                          console.error('🔧 Manual AI trigger failed:', error);
                        }
                      }}
                      className="ml-2 px-2 py-1 bg-blue-500 text-white text-xs rounded hover:bg-blue-600"
                    >
                      🤖 AI
                    </button>
                  )}
                </div>
              </div>
            </div>
            
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3">
              {isUserTurn && (
                <div className="modern-button primary animate-pulse text-sm px-4 py-2 text-center">
                  YOUR TURN TO PICK!
                </div>
              )}

              <div className="flex gap-2">
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button 
                        className="modern-button secondary flex-1 sm:flex-none" 
                        size="sm" 
                        onClick={async () => {
                          setShowSummary(true);
                          await fetchSummaryData();
                        }}
                      >
                        Draft Summary
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      View your current draft performance including overall grade, best picks, team stacks, and strategic recommendations based on your selections so far.
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>

                <Button
                  className="modern-button secondary flex-1 sm:flex-none" 
                  size="sm" 
                  onClick={handleExitDraft}
                >
                  Exit Draft
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Exit Confirmation Modal */}
      {showExitConfirm && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="glass-card border border-gray-700 rounded-lg p-8 max-w-md w-full text-center">
            <div className="mb-6">
              <h3 className="text-xl font-bold gradient-text mb-4">Exit Draft</h3>
              <p className="text-lg text-white leading-relaxed">
                If You Exit, You Will Lose All Draft Data From This Draft.
              </p>
            </div>
            <div className="flex gap-4 justify-center">
              <Button 
                className="modern-button secondary px-6" 
                onClick={() => setShowExitConfirm(false)}
              >
                Cancel
              </Button>
              <Button 
                className="modern-button primary px-6" 
                onClick={confirmExitDraft}
              >
                Exit Draft
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Draft Summary Overlay */}
      {showSummary && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-gray-900/95 border border-gray-800 rounded-lg w-full max-w-6xl max-h-[90vh] overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-gray-800">
              <div className="flex items-center gap-3">
                <BarChart3 className="h-6 w-6 text-blue-400" />
                <h2 className="text-xl font-bold text-white">Draft Summary & Analysis</h2>
              </div>
              <button
                onClick={() => setShowSummary(false)}
                className="text-gray-400 hover:text-white transition-colors"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            {/* Content */}
            <div className="overflow-y-auto max-h-[calc(90vh-80px)]">
              {summaryLoading ? (
                <div className="flex items-center justify-center py-12">
                  <div className="text-white">Loading enhanced analysis...</div>
                </div>
              ) : (
                (() => {
                  const summary = summaryData || generateDraftSummary();
                  console.log('🔍 Summary Data Flow Debug:', {
                    summaryData: summaryData ? 'From Server' : 'None',
                    localSummary: summary ? 'Generated' : 'None',
                    topPicks: summary?.topPicks?.length || 0,
                    bestPicks: summary?.bestPicks?.length || 0,
                    userTeam: summary?.userTeam?.length || 0,
                    improvementAreas: summary?.improvementAreas?.length || 0,
                    missedOpportunities: summary?.missedOpportunities?.length || 0,
                    fullSummary: summary
                  });
                  if (!summary) return (
                    <div className="text-center py-12 text-gray-400">
                      No draft data available
                    </div>
                  );

                  return (
                    <div className="p-6 space-y-6">
                      {/* Grade Section */}
                      <div className="bg-gray-800/50 rounded-lg p-6">
                        <div className="flex items-center justify-between">
                          <div>
                            <h3 className="text-lg font-semibold text-white mb-2">Overall Draft Grade</h3>
                            <div className="flex items-center gap-4">
                              <div className={`text-4xl font-bold ${getGradeColor(summary.overallGrade || summary.grade || 'B')}`}>
                                {summary.overallGrade || summary.grade || 'B'}
                              </div>
                              <div className="text-gray-300">
                                Score: {summary.gradeScore || '85'}/100
                              </div>
                            </div>
                          </div>
                          <TooltipProvider>
                            <div className="grid grid-cols-3 gap-6 text-center">
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <div className="cursor-help">
                                    <div className="flex items-center justify-center gap-1">
                                      <div className="text-xl font-bold text-blue-400">{Math.round(summary.strategyAdherence || 78)}%</div>
                                      <Info className="h-4 w-4 text-gray-400" />
                                    </div>
                                    <div className="text-sm text-gray-400">Strategy</div>
                                  </div>
                                </TooltipTrigger>
                                <TooltipContent>
                                  How well your picks align with your selected draft strategies. Based on positional priorities, round targeting, and strategic consistency. Maximum: 25 points.
                                </TooltipContent>
                              </Tooltip>

                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <div className="cursor-help">
                                    <div className="flex items-center justify-center gap-1">
                                      <div className="text-xl font-bold text-green-400">{Math.round(summary.valueGrabbed || 85)}%</div>
                                      <Info className="h-4 w-4 text-gray-400" />
                                    </div>
                                    <div className="text-sm text-gray-400">Value</div>
                                  </div>
                                </TooltipTrigger>
                                <TooltipContent>
                                  How much draft value you captured by selecting players ahead of their Average Draft Position (ADP). Measures your ability to find steals and avoid reaches. Maximum: 25 points.
                                </TooltipContent>
                              </Tooltip>

                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <div className="cursor-help">
                                    <div className="flex items-center justify-center gap-1">
                                      <div className="text-xl font-bold text-purple-400">{Math.round(summary.positionBalance || 82)}%</div>
                                      <Info className="h-4 w-4 text-gray-400" />
                                    </div>
                                    <div className="text-sm text-gray-400">Balance</div>
                                  </div>
                                </TooltipTrigger>
                                <TooltipContent>
                                  How well-balanced your roster construction is across all positions. Evaluates depth, starter quality, and positional distribution for optimal lineup flexibility. Maximum: 25 points.
                                </TooltipContent>
                              </Tooltip>
                            </div>
                          </TooltipProvider>
                        </div>
                      </div>

                      {/* Tabs */}
                      <Tabs defaultValue="overview" className="space-y-4">
                        <TabsList className="grid w-full grid-cols-4">
                          <TabsTrigger value="overview">Overview</TabsTrigger>
                          <TabsTrigger value="missed">Missed Ops</TabsTrigger>
                          <TabsTrigger value="stacks">Stacks</TabsTrigger>
                          <TabsTrigger value="team">My Team</TabsTrigger>
                        </TabsList>

                        <TabsContent value="overview" className="space-y-4">
                          <div className="grid gap-6 md:grid-cols-2">
                            {/* Best Stacks */}
                            <div className="bg-gray-800/30 rounded-lg p-4">
                              <h4 className="flex items-center gap-2 font-medium text-white mb-4">
                                <Award className="h-5 w-5 text-green-400" />
                                Best Stacks
                              </h4>
                              <div className="space-y-3">
                                {(() => {
                                  const stacks = summary.topPicks || summary.bestPicks || [];
                                  console.log('🔍 Overview Debug - picks data:', stacks.length, stacks);
                                  return stacks.slice(0, 3).map((stack: any, index: number) => {
                                    // Handle team stack format
                                    if (stack.type && stack.players) {
                                      return (
                                        <div key={index} className="p-3 bg-green-500/10 rounded border border-green-500/20">
                                          <div className="flex items-center justify-between mb-2">
                                            <div>
                                              <div className="font-medium text-white">{stack.title || `${stack.nflTeam} Team Stack`}</div>
                                              <div className="text-sm text-gray-300">{stack.nflTeam} • {stack.playerCount} players</div>
                                            </div>
                                            <div className="text-xs bg-green-500/20 text-green-400 px-2 py-1 rounded">
                                              {stack.strength}
                                            </div>
                                          </div>
                                          <div className="text-xs text-gray-300 mb-2">
                                            {stack.description}
                                          </div>
                                          <div className="flex flex-wrap gap-1">
                                            {stack.players.map((player: any, pIndex: number) => (
                                              <span key={pIndex} className="text-xs bg-gray-700/50 text-gray-300 px-2 py-1 rounded">
                                                {player.playerName} ({player.position})
                                              </span>
                                            ))}
                                          </div>
                                          {stack.roundSpread && (
                                            <div className="text-xs text-gray-400 mt-1">{stack.roundSpread}</div>
                                          )}
                                        </div>
                                      );
                                    }
                                    
                                    // Fallback to individual player format
                                    return (
                                      <div key={index} className="flex items-center justify-between p-3 bg-green-500/10 rounded border border-green-500/20">
                                        <div>
                                          <div className="font-medium text-white">{stack.playerName || stack.name}</div>
                                          <div className="text-sm text-gray-300">{stack.position} • {stack.team || stack.playerTeam}</div>
                                        </div>
                                        <div className="text-sm text-green-400">
                                          Round {Math.ceil((stack.pick || stack.round || index + 1) / 12)}
                                        </div>
                                      </div>
                                    );
                                  });
                                })()}
                              </div>
                            </div>

                            {/* Areas for Improvement */}
                            <div className="bg-gray-800/30 rounded-lg p-4">
                              <h4 className="flex items-center gap-2 font-medium text-white mb-4">
                                <TrendingDown className="h-5 w-5 text-orange-400" />
                                Areas for Improvement
                              </h4>
                              <div className="space-y-3">
                                {(() => {
                                  const improvements = summary.improvementAreas || summary.questionablePicks || [];
                                  console.log('🔍 Overview Debug - improvements data:', improvements.length, improvements);
                                  return improvements.slice(0, 4).map((item: any, index: number) => (
                                    <div key={index} className="p-3 bg-orange-500/10 rounded border border-orange-500/20">
                                      <div className="font-medium text-white">{item.playerName || item.area || item}</div>
                                      <div className="text-sm text-gray-300">{item.reasoning || 'Consider alternative strategy'}</div>
                                    </div>
                                  ));
                                })()}
                              </div>
                            </div>
                          </div>
                        </TabsContent>

                        <TabsContent value="missed" className="space-y-4">
                          <div className="bg-gray-800/30 rounded-lg p-4">
                            <h4 className="font-medium text-white mb-4">Strategic Stack-Building Recommendations</h4>
                            <div className="space-y-4">
                              {(() => {
                                const opportunities = summary.missedOpportunities || [];
                                console.log('🔍 Missed Ops Debug - opportunities data:', opportunities.length, opportunities);
                                if (opportunities.length === 0) {
                                  return (
                                    <div className="text-center py-6 text-gray-400">
                                      <p>Great drafting so far! No major missed opportunities detected.</p>
                                      <p className="text-sm mt-2">Continue building your team strategically.</p>
                                    </div>
                                  );
                                }
                                return opportunities.map((opportunity: any, index: number) => (
                                  <div key={index} className="border border-gray-700 rounded-lg p-4">
                                    <div className="flex items-center justify-between mb-3">
                                      <h5 className="font-medium text-white">Round {opportunity.round}</h5>
                                      <div className="flex gap-2">
                                        {opportunity.strategyFocus && (
                                          <span className="px-2 py-1 text-xs bg-blue-500/20 text-blue-400 rounded">
                                            {opportunity.strategyFocus}
                                          </span>
                                        )}
                                        <span className="px-2 py-1 text-xs bg-orange-500/20 text-orange-400 rounded">
                                          Stack Build
                                        </span>
                                      </div>
                                    </div>
                                    
                                    <div className="grid grid-cols-2 gap-4 mb-3">
                                      <div className="text-center">
                                        <div className="text-xs text-gray-400 mb-1">Your Pick</div>
                                        <div className="font-medium text-white">{opportunity.userPick?.playerName || 'N/A'}</div>
                                        <div className="text-sm text-gray-300">{opportunity.userPick?.position || 'N/A'}</div>
                                      </div>
                                      <div className="text-center">
                                        <div className="text-xs text-gray-400 mb-1">Recommended Stack Build</div>
                                        <div className="font-medium text-blue-400">
                                          {opportunity.recommendedPlayer?.playerName || opportunity.recommendedPlayer || 'Position Target'}
                                        </div>
                                        <div className="text-sm text-gray-300">
                                          {opportunity.recommendedPlayer?.position || opportunity.position || ''}
                                        </div>
                                      </div>
                                    </div>

                                    {opportunity.stackReason && (
                                      <div className="bg-blue-500/10 border border-blue-500/20 rounded p-3 mb-3">
                                        <div className="text-sm text-blue-400 font-medium mb-1">Stack Building Strategy</div>
                                        <p className="text-sm text-gray-300">{opportunity.stackReason}</p>
                                      </div>
                                    )}

                                    <p className="text-sm text-gray-300">{opportunity.reasoning}</p>
                                  </div>
                                ));
                              })()}
                            </div>
                          </div>
                        </TabsContent>

                        <TabsContent value="stacks" className="space-y-4">
                          <StackAnalysis stacks={summary.stackAnalysis || summary.stacks || []} />
                        </TabsContent>

                        <TabsContent value="team" className="space-y-4">
                          <div className="bg-gray-800/30 rounded-lg p-4">
                            <div className="flex items-center justify-between mb-4">
                              <h4 className="font-medium text-white">My Draft Selections ({(summary.userTeam || []).length} picks)</h4>
                              <Button onClick={exportUserTeamOnly} size="sm" className="modern-button">
                                <Download className="h-4 w-4 mr-2" />
                                Export CSV
                              </Button>
                            </div>
                            <div className="space-y-2">
                              {(summary.userTeam || []).map((pick: any, index: number) => (
                                <div key={index} className="flex items-center justify-between p-3 bg-gray-700/50 rounded">
                                  <div className="flex items-center gap-4">
                                    <div className="text-sm font-medium text-gray-400 w-16">
                                      R{Math.ceil((pick.pick || pick.round || index + 1) / 12)}.{(((pick.pick || pick.round || index + 1) - 1) % 12) + 1}
                                    </div>
                                    <div>
                                      <div className="font-medium text-white">{pick.playerName || pick.name}</div>
                                      <div className="text-sm text-gray-300">{pick.position} • {pick.team || pick.playerTeam}</div>
                                    </div>
                                  </div>
                                  {pick.adp && (
                                    <div className="text-sm text-blue-400">
                                      ADP {pick.adp}
                                    </div>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        </TabsContent>
                      </Tabs>
                    </div>
                  );
                })()
              )}
            </div>
          </div>
        </div>
      )}

      {/* Main Content - Add padding top for fixed header */}
      <div className="max-w-7xl mx-auto p-4 pt-24 space-y-6 lg:grid lg:grid-cols-3 lg:gap-6 lg:space-y-0">
        {/* Available Players - Mobile First */}
        <div className="order-1 lg:order-3 lg:col-span-1 space-y-4">
          <Card className="glass-card h-fit">
            <CardHeader className="pb-4">
              <CardTitle className="text-white">Available Players</CardTitle>
              <div className="flex flex-col sm:flex-row gap-2">
                <Input
                  placeholder="Search players..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="flex-1 bg-background/50 border-border text-white placeholder:text-gray-400"
                />
                <div className="flex gap-1">
                  {POSITIONS.map((pos) => (
                    <button
                      key={pos}
                      onClick={() => setSelectedPosition(pos)}
                      className={`px-3 py-2 text-xs font-medium rounded transition-colors ${
                        selectedPosition === pos
                          ? 'bg-primary text-white border border-primary'
                          : 'bg-gray-700 text-gray-300 hover:bg-gray-600 border border-gray-600'
                      }`}
                    >
                      {pos}
                    </button>
                  ))}
                </div>
              </div>
            </CardHeader>
            <CardContent 
              className="max-h-[400px] lg:max-h-[600px] overflow-y-auto"
              id="available-players-scroll"
              onScroll={(e) => {
                const target = e.target as HTMLElement;
                localStorage.setItem('draftcaster_scroll_position', target.scrollTop.toString());
              }}
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
                {filteredPlayers.slice(0, 30).map((player) => {
                  const highlights = getPlayerHighlights(player);
                  const userPicks = draftState?.teams[draftState.userTeamIndex]?.picks || [];
                  const strategyBadges = getRosterStrategies(userPicks);
                  const exposureHighlight = null; // Simplified - removed non-existent function
                  const advancedGuidance = analyzeAdvancedGuidance(player);
                  
                  return (
                    <div
                      key={player.id}
                      onClick={() => isUserTurn && handleDraftPick(player)}
                      className={`p-3 rounded-lg border transition-all cursor-pointer relative group ${
                        isUserTurn
                          ? "hover:border-primary hover:bg-primary/10"
                          : "opacity-60 cursor-not-allowed"
                      } ${
                        player.position === "QB"
                          ? "border-red-500/30 bg-red-500/5"
                          : player.position === "RB"
                          ? "border-green-500/30 bg-green-500/5"
                          : player.position === "WR"
                          ? "border-yellow-500/30 bg-yellow-500/5"
                          : "border-blue-500/30 bg-blue-500/5"
                      }`}
                    >
                      {/* Strategy Completion Badges - Top Right Corner */}
                      {strategyBadges.length > 0 && (
                        <div className="absolute -top-1 -right-1 flex flex-col gap-1 z-10">
                          {strategyBadges.slice(0, 3).map((badge, index) => {
                            const getCompletionBadgeStyle = (color: string) => {
                              switch (color) {
                                case "indigo":
                                  return "bg-indigo-600 border-indigo-400";
                                case "emerald":
                                  return "bg-emerald-600 border-emerald-400";
                                case "green":
                                  return "bg-green-600 border-green-400";
                                case "lime":
                                  return "bg-lime-600 border-lime-400";
                                case "cyan":
                                  return "bg-cyan-600 border-cyan-400";
                                case "sky":
                                  return "bg-sky-600 border-sky-400";
                                case "slate":
                                  return "bg-slate-600 border-slate-400";
                                case "amber":
                                  return "bg-amber-600 border-amber-400";
                                default:
                                  return "bg-primary border-primary";
                              }
                            };

                            const getCompletionEmoji = (type: string) => {
                              switch (type) {
                                case 'ZeroRB': return '🚫';
                                case 'HeroRB': return '🦸';
                                case 'DoubleHeroRB': return '👯';
                                case 'RobustRB': return '💪';
                                case 'WRAvalanche': return '🌊';
                                case '4WREarly': return '⚡';
                                case 'LateQB': return '⏰';
                                case 'Hyperfragile': return '🔺';
                                default: return '✓';
                              }
                            };

                            return (
                              <div
                                key={index}
                                className={`w-6 h-6 rounded-full border-2 ${getCompletionBadgeStyle(badge.color)} text-white flex items-center justify-center text-xs font-bold shadow-lg backdrop-blur-sm relative group cursor-help`}
                                title={badge.text}
                              >
                                {getCompletionEmoji(badge.type)}
                                
                                {/* Strategy Completion Tooltip */}
                                <div className="absolute bottom-full right-0 mb-2 px-3 py-2 bg-gray-900 text-white text-xs rounded-md shadow-lg opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none whitespace-nowrap z-50">
                                  <div className="font-semibold">{badge.text}</div>
                                  <div className="text-gray-300 mt-1 text-[10px]">
                                    {badge.type === 'ZeroRB' && 'No RBs in first 5 rounds - prioritizing WR depth'}
                                    {badge.type === 'HeroRB' && '1 elite RB + WR heavy - balanced upside approach'}
                                    {badge.type === 'DoubleHeroRB' && '2 RBs early then WR focus - stability strategy'}
                                    {badge.type === 'RobustRB' && '3+ RBs early - position strength approach'}
                                    {badge.type === 'WRAvalanche' && '5+ WRs by round 7 - ceiling maximizing'}
                                    {badge.type === '4WREarly' && '4 WRs in first 6 rounds - receiver priority'}
                                    {badge.type === 'LateQB' && 'QB after round 8 - streaming approach'}
                                    {badge.type === 'Hyperfragile' && 'Few RBs + many WRs - high risk/reward'}
                                  </div>
                                  <div className="absolute top-full right-2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-gray-900"></div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Badge
                              variant="secondary"
                              className={`text-xs ${
                                player.position === "QB"
                                  ? "bg-red-500/20 text-red-400 border-red-500/30"
                                  : player.position === "RB"
                                  ? "bg-green-500/20 text-green-400 border-green-500/30"
                                  : player.position === "WR"
                                  ? "bg-yellow-500/20 text-yellow-400 border-yellow-500/30"
                                  : "bg-blue-500/20 text-blue-400 border-blue-500/30"
                              }`}
                            >
                              {player.position}
                            </Badge>
                            <span className="text-gray-300 text-xs">{player.team}</span>
                          </div>
                          {player.adp && (
                            <div className="text-right">
                              <div className="text-xs text-gray-400">ADP</div>
                              <div className="text-lg font-bold text-primary">{Number(player.adp).toFixed(2)}</div>
                            </div>
                          )}
                        </div>
                        <div className="font-medium text-white text-base">{player.name}</div>
                        
                        {/* Advanced Guidance Indicators - Only show when guided */}
                        {isGuidedDraft && advancedGuidance && (
                          <div className="flex flex-wrap gap-1 mt-2">
                            {advancedGuidance.magnetPick && (
                              <TooltipProvider>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <div className="flex items-center gap-1 bg-purple-600/20 text-purple-400 px-2 py-1 rounded text-xs border border-purple-500/30 cursor-help">
                                      <span>{advancedGuidance.magnetPick.icon}</span>
                                      <span>{advancedGuidance.magnetPick.title}</span>
                                    </div>
                                  </TooltipTrigger>
                                  <TooltipContent className="max-w-xs">
                                    <div className="space-y-1">
                                      <p className="font-semibold">{advancedGuidance.magnetPick.description}</p>
                                      {advancedGuidance.magnetPick.stacks.map((stack: string, idx: number) => (
                                        <p key={idx} className="text-xs">• {stack}</p>
                                      ))}
                                    </div>
                                  </TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                            )}
                            
                            {advancedGuidance.fieldLeverage && (
                              <TooltipProvider>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <div className="flex items-center gap-1 bg-yellow-600/20 text-yellow-400 px-2 py-1 rounded text-xs border border-yellow-500/30 cursor-help">
                                      <span>{advancedGuidance.fieldLeverage.icon}</span>
                                      <span>{advancedGuidance.fieldLeverage.exposure}</span>
                                    </div>
                                  </TooltipTrigger>
                                  <TooltipContent>
                                    <div>
                                      <p className="font-semibold">{advancedGuidance.fieldLeverage.title}</p>
                                      <p className="text-xs mt-1">{advancedGuidance.fieldLeverage.edge}</p>
                                    </div>
                                  </TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                            )}
                            
                            {advancedGuidance.smartStack && (
                              <div className="flex items-center gap-1 bg-green-600/20 text-green-400 px-2 py-1 rounded text-xs border border-green-500/30">
                                <span>{advancedGuidance.smartStack.icon}</span>
                                <span className="text-[10px]">{advancedGuidance.smartStack.advice[0]?.text}</span>
                              </div>
                            )}
                          </div>
                        )}
                        
                        {/* Draft Path Hover Effect */}
                        {isGuidedDraft && advancedGuidance?.draftPath && (
                          <div className="absolute inset-0 bg-gradient-to-r from-purple-500/10 to-blue-500/10 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none rounded-lg">
                            <div className="absolute top-2 left-2 right-2 bg-gray-900/95 rounded p-2 text-xs text-white">
                              <div className="flex items-center gap-1 mb-1">
                                <span>{advancedGuidance.draftPath.icon}</span>
                                <span className="font-semibold">{advancedGuidance.draftPath.title}</span>
                              </div>
                              <div className="text-gray-300">{advancedGuidance.draftPath.change}</div>
                              <div className="text-gray-400 text-[10px] mt-1">{advancedGuidance.draftPath.impact}</div>
                            </div>
                          </div>
                        )}

                        {/* Exposure Badge - Only in Guided Mode */}
                        {exposureHighlight && (
                          <div className="mt-2">
                            <Badge 
                              variant="outline" 
                              className={`text-xs border ${
                                exposureHighlight.color === 'green' 
                                  ? 'border-green-500 bg-green-500/10 text-green-400' 
                                  : exposureHighlight.color === 'yellow'
                                  ? 'border-yellow-500 bg-yellow-500/10 text-yellow-400'
                                  : 'border-red-500 bg-red-500/10 text-red-400'
                              }`}
                            >
                              {exposureHighlight.message}
                            </Badge>
                          </div>
                        )}
                        
                        {/* Stack & Strategy Guidance Badges (Bottom Area) */}
                        {(highlights.stackBadges?.length > 0 || highlights.strategyGuidance?.length > 0) && (
                          <div className="space-y-1">
                            {/* Strategy Guidance Badges */}
                            {highlights.strategyGuidance && highlights.strategyGuidance.length > 0 && (
                              <div className="flex flex-wrap gap-1">
                                {highlights.strategyGuidance.slice(0, 2).map((badge, index) => (
                                  <span
                                    key={index}
                                    className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium shadow-lg backdrop-blur-sm ${
                                      badge.color === 'green' ? 'bg-green-600/90 text-white border border-green-400/30' :
                                      badge.color === 'orange' ? 'bg-orange-600/90 text-white border border-orange-400/30' :
                                      'bg-gray-600/90 text-white border border-gray-400/30'
                                    } relative group cursor-help`}
                                  >
                                    {badge.text}
                                  </span>
                                ))}
                              </div>
                            )}
                            
                            {/* Stack Badges */}
                            {highlights.stackBadges && highlights.stackBadges.length > 0 && (
                              <div className="flex flex-wrap gap-1">
                                {highlights.stackBadges.slice(0, 4).map((badge, index) => {
                                  const getBadgeStyle = (color: string) => {
                                    switch (color) {
                                      case "gradient-blue-green":
                                        return "bg-gradient-to-r from-blue-500/90 to-green-500/90 text-white border border-blue-400/30";
                                      case "gradient-blue":
                                        return "bg-gradient-to-r from-blue-600/90 to-blue-400/90 text-white border border-blue-400/30";
                                      case "gradient-rainbow":
                                        return "bg-gradient-to-r from-purple-500/90 via-blue-500/90 to-green-500/90 text-white border border-purple-400/30";
                                      case "amber":
                                        return "bg-gradient-to-r from-amber-500/90 to-orange-500/90 text-white border border-amber-400/30";
                                      case "orange":
                                        return "bg-gradient-to-r from-orange-500/90 to-red-500/90 text-white border border-orange-400/30";
                                      case "gold":
                                        return "bg-gradient-to-r from-yellow-500/90 to-yellow-600/90 text-black border border-yellow-400/30";
                                      case "red":
                                        return "bg-gradient-to-r from-red-500/90 to-pink-500/90 text-white border border-red-400/30";
                                      case "purple":
                                        return "bg-gradient-to-r from-purple-600/90 to-purple-400/90 text-white border border-purple-400/30";
                                      case "gradient-purple":
                                        return "bg-gradient-to-r from-purple-500/90 to-indigo-500/90 text-white border border-purple-400/30";
                                      case "teal":
                                        return "bg-gradient-to-r from-teal-500/90 to-cyan-500/90 text-white border border-teal-400/30";
                                      default:
                                        return "bg-primary/20 text-primary border border-primary/30";
                                    }
                                  };

                                  return (
                                    <span
                                      key={index}
                                      className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium shadow-lg backdrop-blur-sm ${getBadgeStyle(badge.color)} relative group cursor-help`}
                                    >
                                      {badge.text.length > 16 ? badge.text.substring(0, 14) + '...' : badge.text}
                                      {/* Tooltip */}
                                      {badge.text.length > 18 && (
                                        <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 bg-gray-900 text-white text-xs rounded-md shadow-lg opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none whitespace-nowrap z-50">
                                          {badge.text}
                                          <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-gray-900"></div>
                                        </div>
                                      )}
                                    </span>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
              
              {/* Mini Correlation Grid - Show when guided and have QB + pass catchers */}
              {isGuidedDraft && draftState && (() => {
                const picks = draftState.teams[draftState.userTeamIndex]?.picks || [];
                const qb = picks.find(p => p.position === 'QB');
                if (!qb) return null;
                
                const teamPassCatchers = picks.filter(p => 
                  p.playerTeam === qb.playerTeam && 
                  (p.position === 'WR' || p.position === 'TE')
                );
                
                if (teamPassCatchers.length === 0) return null;
                
                return (
                  <Card className="mt-4 p-3 bg-gradient-to-br from-purple-900/20 to-blue-900/20 border-purple-500/30">
                    <div className="text-xs font-semibold text-purple-300 mb-2">QB/Pass Catcher Correlation</div>
                    <div className="flex items-center gap-2">
                      <div className="text-center">
                        <div className="text-[10px] text-gray-400">QB</div>
                        <div className="bg-red-500/20 text-red-400 px-2 py-1 rounded text-xs font-medium border border-red-500/30">
                          {qb.playerName.split(' ').pop()}
                        </div>
                      </div>
                      
                      <div className="text-gray-500">→</div>
                      
                      <div className="flex gap-1">
                        {teamPassCatchers.map((player, idx) => (
                          <div key={idx} className="text-center">
                            <div className="text-[10px] text-gray-400">{player.position}</div>
                            <div className={`px-2 py-1 rounded text-xs font-medium border ${
                              player.position === 'WR' 
                                ? 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30'
                                : 'bg-blue-500/20 text-blue-400 border-blue-500/30'
                            }`}>
                              {player.playerName.split(' ').pop()}
                            </div>
                          </div>
                        ))}
                      </div>
                      
                      <div className="ml-auto text-right">
                        <div className="text-[10px] text-gray-400">Stack</div>
                        <div className="text-xs font-bold text-green-400">{qb.playerTeam}</div>
                      </div>
                    </div>
                  </Card>
                );
              })()}
            </CardContent>
          </Card>

          {/* New Guidance Panel - Only show when token is provided */}
          {draftcasterToken && (
            <NewGuidancePanel
              currentPicks={draftState?.teams[draftState.userTeamIndex]?.picks || []}
              draftPosition={setupOptions.draftPosition}
              token={draftcasterToken}
            />
          )}

          {/* Guidance Error Alert - Temporarily disabled */}
          {false && (
            <Alert className="border-red-500/50 bg-red-500/10">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription className="text-sm">
                {guidanceError}
              </AlertDescription>
            </Alert>
          )}
        </div>

        {/* Draft Board - Smaller on mobile */}
        <div className="order-2 lg:order-1 lg:col-span-2 space-y-4">
          <Card className="glass-card">
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span className="gradient-text">Draft Board</span>
                <div className="text-sm text-muted-foreground">
                  Round {Math.ceil((totalPicks + 1) / 12)} • Pick {totalPicks + 1}/240
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <div className="min-w-[320px] sm:min-w-[600px] lg:min-w-[900px]">
                  {/* Team Headers */}
                  <div className="grid grid-cols-13 gap-0.5 sm:gap-1 glass-card p-1">
                    <div className="text-[8px] sm:text-[9px] font-bold text-center text-white h-10 sm:h-12 flex items-center justify-center bg-primary/30 border border-primary/50 rounded">
                      <span className="hidden sm:inline">Round {Math.ceil((totalPicks + 1) / 12)}</span>
                      <span className="sm:hidden">R{Math.ceil((totalPicks + 1) / 12)}</span>
                    </div>
                    {draftState.teams.map((team, index) => {
                      const nextPickNumber = totalPicks + 1; // Next pick number (1-based)
                      const currentPickingTeam = getSnakeTeamIndex(nextPickNumber);
                      const isCurrentTeam = currentPickingTeam === (index + 1); // Convert to 1-based team number
                      const isUserTeam = team.isUser;
                      return (
                        <div
                          key={team.id}
                          className={`text-center px-0.5 py-1 text-[7px] sm:text-[8px] font-bold glass-card h-10 sm:h-12 flex flex-col justify-center overflow-hidden ${
                            isUserTeam 
                              ? 'border-primary bg-primary/20 text-primary' 
                              : isCurrentTeam
                              ? 'border-red-500 bg-red-500/20 text-red-400'
                              : 'border-border/30 text-foreground'
                          }`}
                        >
                          <div className="truncate text-[6px] sm:text-[7px] leading-tight">
                            {team.name.length > 6 ? team.name.substring(0, 6) : team.name}
                          </div>
                          <div className="text-[5px] sm:text-[6px] leading-tight mb-0.5">
                            {isCurrentTeam && <span className="bg-red-500 text-white px-0.5 rounded text-[5px] sm:text-[6px]">PICK</span>}
                            {isUserTeam && !isCurrentTeam && <span className="bg-blue-500 text-white px-0.5 rounded text-[5px] sm:text-[6px]">YOU</span>}
                          </div>
                          <div className="flex justify-center space-x-0.5 leading-tight">
                            <span className="bg-red-500 text-white rounded text-[5px] sm:text-[6px] w-3 h-3 flex items-center justify-center">{team.picks.filter((p: any) => p.position === "QB").length}</span>
                            <span className="bg-green-500 text-white rounded text-[5px] sm:text-[6px] w-3 h-3 flex items-center justify-center">{team.picks.filter((p: any) => p.position === "RB").length}</span>
                            <span className="bg-yellow-500 text-black rounded text-[5px] sm:text-[6px] w-3 h-3 flex items-center justify-center">{team.picks.filter((p: any) => p.position === "WR").length}</span>
                            <span className="bg-blue-500 text-white rounded text-[5px] sm:text-[6px] w-3 h-3 flex items-center justify-center">{team.picks.filter((p: any) => p.position === "TE").length}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Draft Grid - 20 Rounds with proper snake order */}
                  <div className="p-1 sm:p-2 space-y-0.5 sm:space-y-1">
                    {Array.from({ length: 20 }, (_, roundIndex) => {
                      const round = roundIndex + 1;
                      const currentRound = Math.ceil((totalPicks + 1) / 12);
                      const isActiveRound = round === currentRound;
                      
                      return (
                        <div key={`round-${round}`} className="grid grid-cols-13 gap-0.5 sm:gap-1">
                          {/* Round number */}
                          <div className={`flex items-center justify-center glass-card text-[8px] sm:text-[9px] font-bold h-10 sm:h-12 rounded-lg ${
                            isActiveRound 
                              ? 'bg-red-500/50 border-red-400 text-red-200 animate-pulse' 
                              : 'bg-primary/30 border-primary/50 text-white'
                          }`}>
                            {round}
                          </div>
                          
                          {/* Draft slots arranged by team columns (1-12) but filled with snake-ordered picks */}
                          {Array.from({ length: 12 }, (_, teamColumnIndex) => {
                            const teamNumber = teamColumnIndex + 1; // Team 1-12 in columns
                            
                            // Find which pick number goes in this round/team slot
                            let pickNumber = 0;
                            for (let pick = 1; pick <= 240; pick++) {
                              const pickTeam = getSnakeTeamIndex(pick, 12);
                              const pickRound = Math.ceil(pick / 12);
                              if (pickTeam === teamNumber && pickRound === round) {
                                pickNumber = pick;
                                break;
                              }
                            }
                            
                            if (pickNumber === 0) return null; // No pick for this slot
                            const team = draftState.teams[teamNumber - 1];
                            // Find the actual pick made for this pick number
                            const pick = draftState?.allPicks?.find((p: any) => p.pick === pickNumber);
                            const isCurrentPick = totalPicks + 1 === pickNumber;
                            const isUserTeam = team?.isUser;
                            
                            // Position colors (DraftKings style)
                            const getPositionColor = (position: string) => {
                              switch(position) {
                                case 'QB': return 'bg-red-500 text-white';
                                case 'RB': return 'bg-green-500 text-white';
                                case 'WR': return 'bg-yellow-400 text-black';
                                case 'TE': return 'bg-blue-500 text-white';
                                default: return 'bg-gray-300 text-black';
                              }
                            };
                            
                            return (
                              <div
                                id={`pick-${pickNumber}`}
                                key={`round-${round}-team-${teamNumber}-pick-${pickNumber}`}
                                className={`
                                  h-10 sm:h-12 border border-gray-300 text-xs p-0.5 sm:p-1 overflow-hidden relative
                                  ${isCurrentPick && isUserTeam ? 'bg-red-200 border-red-500 border-2 animate-pulse' : 
                                    isCurrentPick ? 'bg-yellow-200 border-yellow-500 border-2' : 'bg-white'}
                                  ${isUserTeam ? 'border-blue-500 border-2' : ''}
                                `}
                              >
                                {/* Pick number in top left */}
                                <div className="absolute top-0 left-0 bg-gray-600 text-white text-[8px] sm:text-[10px] px-0.5 sm:px-1 rounded-br">
                                  #{pickNumber}
                                </div>
                                
                                {/* Team indicator in top right */}
                                <div className="absolute top-0 right-0 bg-blue-600 text-white text-[8px] sm:text-[10px] px-0.5 sm:px-1 rounded-bl">
                                  T{teamNumber}
                                </div>
                                
                                {/* Pick content */}
                                {pick ? (
                                  <div className="mt-2 sm:mt-3 text-center">
                                    <div className={`font-bold text-[8px] sm:text-[10px] ${getPositionColor(pick.position)} rounded px-0.5`}>
                                      {pick.playerName.length > 12 ? pick.playerName.substring(0, 12) + '...' : pick.playerName}
                                    </div>
                                    <div className="text-[7px] sm:text-[9px] text-gray-400 mt-0.5">
                                      {pick.position} - {pick.playerTeam}
                                    </div>
                                  </div>
                                ) : (
                                  <div className="mt-4 sm:mt-6 text-center text-[8px] sm:text-[10px]">
                                    {isCurrentPick ? (
                                      <div className="font-bold text-red-600 animate-pulse">
                                        {isUserTeam ? "YOUR PICK!" : "PICKING"}
                                      </div>
                                    ) : (
                                      <div className="text-gray-400">Available</div>
                                    )}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}