import { useState, useEffect, useCallback } from 'react';
import type { GuidanceData, PlayerHighlight, StackRecommendation } from '@/types/guidance';
import type { Player } from '@shared/schema';
import { generateFallbackGuidance } from '@/lib/fallbackGuidance';

export function useGuidance() {
  const [guidanceData, setGuidanceData] = useState<GuidanceData | null>(null);
  const [isGuidedDraft, setIsGuidedDraft] = useState(false);
  const [guidanceError, setGuidanceError] = useState<string | null>(null);
  const [checkCounter, setCheckCounter] = useState(0);
  const [usingFallback, setUsingFallback] = useState(false);

  // Poll localStorage for changes - but only activate if explicitly set
  useEffect(() => {
    const interval = setInterval(() => {
      const token = localStorage.getItem('draftcaster_auth_token');
      const guided = localStorage.getItem('draftcaster_guided_draft');
      
      // Only activate and log when both token and guided flag exist
      if (token && guided === 'true') {
        console.log('🔍 Polling localStorage - token:', 'exists', 'guided:', guided, 'isGuidedDraft:', isGuidedDraft);
        
        if (!isGuidedDraft) {
          console.log('🎯 Detected token in localStorage, triggering guidance initialization');
          setCheckCounter(prev => prev + 1);
        }
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [isGuidedDraft]);

  useEffect(() => {
    async function initializeGuidance() {
      // Log current URL for debugging
      console.log('🔍 Current URL:', window.location.href);
      console.log('🔍 URL Search params:', window.location.search);
      
      const urlParams = new URLSearchParams(window.location.search);
      let token = urlParams.get('token');
      let guided = urlParams.get('guided');
      
      // If not in URL, check localStorage
      if (!token) {
        token = localStorage.getItem('draftcaster_auth_token');
        guided = localStorage.getItem('draftcaster_guided_draft');
        console.log('📱 Checking localStorage - token:', token ? `${token.substring(0, 20)}...` : 'null', 'guided:', guided);
      }
      
      console.log('🔍 Parsed params - token:', token ? `${token.substring(0, 20)}...` : 'null');
      console.log('🔍 Parsed params - guided:', guided);

      if (token && guided === 'true') {
        console.log('🎯 Guided draft mode activated with token');
        setIsGuidedDraft(true);
        
        // Use local proxy endpoint to bypass CORS (or test endpoint for demo)
        const apiUrl = token.includes('test-') ? '/api/guidance-test' : `/api/draft-guidance/data/${token}`;
        console.log('🔗 Fetching guidance data from:', apiUrl);
        console.log('🔍 Token check - is test token?', token.includes('test-'));
        
        try {
          const response = await fetch(apiUrl, {
            headers: {
              'Accept': 'application/json',
              'Content-Type': 'application/json',
            }
          });
          
          console.log('📡 API Response status:', response.status);
          console.log('📡 API Response headers:', response.headers);
          
          if (response.ok) {
            const data = await response.json();
            setGuidanceData(data);
            setGuidanceError(null); // Clear any previous errors
            console.log('✅ Draft guidance data loaded successfully');
            console.log('📊 Guidance data summary:', {
              userDraftCount: data.userDraftCount,
              fieldDraftCount: data.fieldDraftCount,
              hasExposures: !!data.playerExposures,
              hasContrarianTargets: !!data.contrarianTargets
            });
          } else {
            const errorText = await response.text();
            console.error('❌ API Error Response:', errorText);
            
            let errorMessage = 'Failed to load guidance data';
            try {
              const errorJson = JSON.parse(errorText);
              const details = errorJson.details ? JSON.parse(errorJson.details) : {};
              
              // Check for specific token errors
              if (details.error === 'Token expired or not found') {
                errorMessage = 'Your DraftCaster token has expired or is invalid. Please get a new token from DraftCaster.com';
              } else if (response.status === 404) {
                errorMessage = 'DraftCaster token not found or expired. Please verify your token.';
              } else {
                errorMessage = errorJson.error || `API error (${response.status})`;
              }
            } catch {
              errorMessage = `Failed to load guidance data (HTTP ${response.status})`;
            }
            setGuidanceError(errorMessage);
            console.error('Guidance API error:', errorMessage);
            
            // Clear guidance data to force user to get fresh token
            setGuidanceData(null);
            setUsingFallback(false);
          }
        } catch (error) {
          console.error('❌ Failed to connect to guidance API:', error);
          console.error('Error type:', error instanceof TypeError ? 'TypeError' : error.constructor.name);
          console.error('Error message:', error.message);
          
          // More descriptive error message
          if (error instanceof TypeError && error.message.includes('Failed to fetch')) {
            setGuidanceError('Unable to connect to DraftCaster API - please check your connection.');
            console.error('🚫 Network connection error');
          } else {
            setGuidanceError('Connection failed - please verify your DraftCaster token.');
          }
          
          // Clear guidance data to force fresh token
          setGuidanceData(null);
          setUsingFallback(false);
        }
      } else {
        // Only log when we actually expect guidance but don't have proper token
        if (token || guided) {
          console.log('ℹ️ Not in guided draft mode - token:', !!token, 'guided:', guided);
        }
        setIsGuidedDraft(false);
        setGuidanceData(null);
        setGuidanceError(null);
      }
    }

    initializeGuidance();
  }, [checkCounter]); // Re-run when checkCounter changes

  const getPlayerHighlight = useCallback((playerName: string): PlayerHighlight | null => {
    if (!guidanceData) return null;

    const userExposure = guidanceData.playerExposures.user[playerName];
    const fieldExposure = guidanceData.playerExposures.field[playerName];

    // Contrarian opportunity - field uses but user doesn't
    if (!userExposure && fieldExposure && fieldExposure.exposureRate > 20) {
      return {
        type: 'contrarian',
        message: `Field: ${fieldExposure.exposureRate.toFixed(1)}%, You: 0%`,
        color: 'green'
      };
    }

    // Heavily overexposed
    if (userExposure && userExposure.exposureRate >= 60) {
      return {
        type: 'heavily-overexposed',
        message: `You: ${userExposure.exposureRate.toFixed(1)}% (${userExposure.count}/${guidanceData.userDraftCount})`,
        color: 'red'
      };
    }

    // Overexposed
    if (userExposure && userExposure.exposureRate >= 40) {
      return {
        type: 'overexposed',
        message: `You: ${userExposure.exposureRate.toFixed(1)}% (${userExposure.count}/${guidanceData.userDraftCount})`,
        color: 'yellow'
      };
    }

    return null;
  }, [guidanceData]);

  const evaluateStack = useCallback((teamAbbr: string): StackRecommendation => {
    if (!guidanceData) {
      return { recommendation: 'neutral', message: '' };
    }

    const userStack = guidanceData.stackExposures.user[teamAbbr];
    const fieldStack = guidanceData.stackExposures.field[teamAbbr];
    const contrarianStack = guidanceData.contrarianTargets.stacks.find(s => s.team === teamAbbr);

    // Contrarian stack opportunity
    if (contrarianStack && contrarianStack.userRate === 0) {
      return {
        recommendation: 'strong',
        message: `💎 Contrarian stack! Field: ${contrarianStack.fieldRate.toFixed(1)}%, You: 0%`
      };
    }

    // Overused stack
    if (userStack && userStack.exposureRate > 30) {
      return {
        recommendation: 'caution',
        message: `⚠️ You've used ${teamAbbr} stack in ${userStack.count}/${guidanceData.userDraftCount} drafts (${userStack.exposureRate.toFixed(1)}%)`
      };
    }

    // Neutral
    return {
      recommendation: 'neutral',
      message: fieldStack 
        ? `Field uses ${teamAbbr} stack at ${fieldStack.exposureRate.toFixed(1)}%`
        : ''
    };
  }, [guidanceData]);

  const getPositionRecommendations = useCallback((position: number): {
    avoidBuilds: string[];
    avoidStacks: string[];
    previousBuilds: string[];
  } => {
    if (!guidanceData || !guidanceData.draftPositionHistory[position]) {
      return { avoidBuilds: [], avoidStacks: [], previousBuilds: [] };
    }

    const history = guidanceData.draftPositionHistory[position];
    return {
      avoidBuilds: history.recommendations.avoidBuilds,
      avoidStacks: history.recommendations.avoidStacks,
      previousBuilds: history.uniqueBuilds
    };
  }, [guidanceData]);

  const analyzeCurrentBuild = useCallback((picks: any[]): {
    strategy: string;
    isRepeating: boolean;
    warning?: string;
  } => {
    if (!guidanceData) {
      return { strategy: 'Balanced', isRepeating: false };
    }

    const rbCount = picks.filter(p => p.position === 'RB').length;
    const wrCount = picks.filter(p => p.position === 'WR').length;
    const qbCount = picks.filter(p => p.position === 'QB').length;

    let strategy = 'Balanced';
    if (picks.length >= 5) {
      if (rbCount === 0) strategy = 'Zero RB';
      else if (rbCount === 1 && picks.slice(0, 5).filter(p => p.position === 'RB').length <= 1) strategy = 'Hero RB';
      else if (rbCount >= 3 && picks.slice(0, 5).filter(p => p.position === 'RB').length >= 2) strategy = 'RB Heavy';
      else if (wrCount >= 4 && picks.slice(0, 5).filter(p => p.position === 'WR').length >= 3) strategy = 'WR Heavy';
      else if (qbCount === 0 && picks.length >= 8) strategy = 'Late Round QB';
    }

    const userPosition = picks[0]?.draftPosition || 1;
    const positionHistory = guidanceData.draftPositionHistory[userPosition];
    const isRepeating = positionHistory?.recommendations.avoidBuilds.includes(strategy) || false;

    return {
      strategy,
      isRepeating,
      warning: isRepeating 
        ? `You're building another ${strategy} from position ${userPosition}. Consider diversifying.`
        : undefined
    };
  }, [guidanceData]);

  const getContrarianTargets = useCallback((position: string, currentPicks: any[] = []): {
    players: string[];
    stacks: string[];
  } => {
    if (!guidanceData) {
      return { players: [], stacks: [] };
    }

    // Get teams that user has already drafted from
    const draftedTeams = new Set(currentPicks.map(pick => pick.team).filter(Boolean));
    
    const players = guidanceData.contrarianTargets.players
      .filter(p => p.position === position || position === 'ALL')
      .slice(0, 10)
      .map(p => p.player);

    // Filter out stacks for teams already drafted
    const stacks = guidanceData.contrarianTargets.stacks
      .filter(s => !draftedTeams.has(s.team))
      .slice(0, 5)
      .map(s => s.team);

    return { players, stacks };
  }, [guidanceData]);

  const clearTokenCache = () => {
    console.log('🗑️ Clearing cached DraftCaster token');
    localStorage.removeItem('draftcaster_auth_token');
    localStorage.removeItem('draftcaster_guided_draft');
    setGuidanceData(null);
    setGuidanceError('Token cleared. Please provide a fresh token via URL: ?token=YOUR_TOKEN&guided=true');
    setIsGuidedDraft(false);
  };

  return {
    guidanceData,
    isGuidedDraft,
    guidanceError,
    usingFallback,
    getPlayerHighlight,
    evaluateStack,
    getPositionRecommendations,
    analyzeCurrentBuild,
    getContrarianTargets,
    reinitialize: () => setCheckCounter(prev => prev + 1),
    clearTokenCache
  };
}