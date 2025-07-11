import { useState, useEffect, useCallback } from 'react';
import type { GuidanceData, PlayerHighlight, StackRecommendation } from '@/types/guidance';
import type { Player } from '@shared/schema';

export function useGuidanceClean() {
  const [guidanceData, setGuidanceData] = useState<GuidanceData | null>(null);
  const [isGuidedDraft, setIsGuidedDraft] = useState(false);
  const [guidanceError, setGuidanceError] = useState<string | null>(null);
  const [pollInterval, setPollInterval] = useState<NodeJS.Timeout | null>(null);

  // Initialize guidance when component mounts or token changes
  useEffect(() => {
    const initializeGuidance = async () => {
      const urlParams = new URLSearchParams(window.location.search);
      let token = urlParams.get('token');
      let guided = urlParams.get('guided');
      
      // If not in URL, check localStorage
      if (!token) {
        token = localStorage.getItem('draftcaster_auth_token');
        guided = localStorage.getItem('draftcaster_guided_draft');
      }

      if (token && guided === 'true') {
        setIsGuidedDraft(true);
        
        try {
          const response = await fetch(`/api/draft-guidance/data/${token}`, {
            headers: {
              'Accept': 'application/json',
              'Content-Type': 'application/json',
            }
          });
          
          if (response.ok) {
            const data = await response.json();
            setGuidanceData(data);
            setGuidanceError(null);
            console.log('✅ Draft guidance data loaded successfully');
          } else {
            const errorText = await response.text();
            console.error('❌ API Error Response:', errorText);
            
            let errorMessage = 'Failed to load guidance data';
            try {
              const errorJson = JSON.parse(errorText);
              // Handle the enhanced error messages from the server
              if (errorJson.error?.includes('token has expired') || 
                  errorJson.error?.includes('Token expired') ||
                  errorJson.statusCode === 401) {
                errorMessage = 'Your DraftCaster token has expired. Please get a new token from DraftCaster.com';
              } else if (errorJson.error?.includes('API endpoint not found')) {
                errorMessage = 'DraftCaster API has been updated. Please get a new token from DraftCaster.com';
              } else if (errorJson.error?.includes('Too many requests')) {
                errorMessage = 'Too many requests. Please wait and try again.';
              } else if (errorJson.statusCode >= 500) {
                errorMessage = 'DraftCaster service is temporarily unavailable. Please try again later.';
              } else {
                errorMessage = errorJson.error || `API error (${response.status})`;
              }
            } catch {
              errorMessage = `HTTP ${response.status} error`;
            }
            
            setGuidanceError(errorMessage);
            setGuidanceData(null);
          }
        } catch (error) {
          console.error('❌ Guidance initialization error:', error);
          setGuidanceError('Failed to connect to guidance service');
          setGuidanceData(null);
        }
      } else {
        // No token provided - this is a regular user, not a paid premium user
        setIsGuidedDraft(false);
        setGuidanceData(null);
        setGuidanceError(null);
      }
    };

    initializeGuidance();
  }, []);

  // Start polling for updates when guidance is active
  const startPolling = useCallback(() => {
    if (pollInterval) return; // Already polling
    
    const interval = setInterval(async () => {
      const token = localStorage.getItem('draftcaster_auth_token');
      const guided = localStorage.getItem('draftcaster_guided_draft');
      
      if (!token || guided !== 'true') {
        stopPolling();
        return;
      }

      try {
        const response = await fetch(`/api/draft-guidance/data/${token}`);
        if (response.ok) {
          const data = await response.json();
          setGuidanceData(data);
          setGuidanceError(null);
        }
      } catch (error) {
        console.warn('Polling update failed:', error);
      }
    }, 5000); // Poll every 5 seconds

    setPollInterval(interval);
  }, [pollInterval]);

  const stopPolling = useCallback(() => {
    if (pollInterval) {
      clearInterval(pollInterval);
      setPollInterval(null);
    }
  }, [pollInterval]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (pollInterval) {
        clearInterval(pollInterval);
      }
    };
  }, [pollInterval]);

  const analyzeCurrentBuild = useCallback((picks: any[]) => {
    // Only analyze for users with tokens (paid feature)
    const hasToken = localStorage.getItem('draftcaster_auth_token');
    if (!hasToken) {
      return { strategy: 'Standard', isRepeating: false };
    }
    
    if (!picks.length) {
      return { strategy: 'Waiting for first pick', isRepeating: false };
    }

    const positions = picks.map(p => p.position);
    const rbCount = positions.filter(p => p === 'RB').length;
    const wrCount = positions.filter(p => p === 'WR').length;
    const qbCount = positions.filter(p => p === 'QB').length;

    if (rbCount === 0 && picks.length >= 4) {
      return { strategy: 'Zero RB', isRepeating: false };
    } else if (rbCount >= 3 && picks.length >= 5) {
      return { strategy: 'Robust RB', isRepeating: false };
    } else if (wrCount >= 4 && picks.length >= 6) {
      return { strategy: 'WR Avalanche', isRepeating: false };
    } else if (qbCount === 0 && picks.length >= 8) {
      return { strategy: 'Late QB', isRepeating: false };
    } else {
      return { strategy: 'Balanced', isRepeating: false };
    }
  }, []);

  const getContrarianTargets = useCallback((position: string) => {
    // Only provide contrarian targets for users with tokens (paid feature)
    const hasToken = localStorage.getItem('draftcaster_auth_token');
    if (!hasToken || !guidanceData?.contrarianTargets) {
      return { players: [], stacks: [] };
    }

    // Filter contrarian targets based on position
    const players = guidanceData.contrarianTargets.filter(target => 
      position === 'ALL' || target.position === position
    ).map(target => target.name);

    return {
      players: players.slice(0, 5),
      stacks: guidanceData.stackTargets?.slice(0, 3) || []
    };
  }, [guidanceData]);

  const evaluateStack = useCallback((teamAbbr: string): StackRecommendation => {
    if (!guidanceData) {
      return {
        type: 'neutral',
        strength: 0,
        recommendation: 'No guidance data available',
        reasoning: 'Guidance service not connected'
      };
    }

    // Simple stack evaluation logic
    const fieldRate = guidanceData.stackExposures?.[teamAbbr] || 0;
    
    if (fieldRate < 5) {
      return {
        type: 'contrarian',
        strength: 8,
        recommendation: `Strong contrarian play - ${teamAbbr} stack only ${fieldRate}% field rate`,
        reasoning: 'Low field ownership creates tournament leverage'
      };
    } else if (fieldRate < 15) {
      return {
        type: 'balanced',
        strength: 6,
        recommendation: `Solid play - ${teamAbbr} stack at ${fieldRate}% field rate`,
        reasoning: 'Moderate ownership with upside potential'
      };
    } else {
      return {
        type: 'popular',
        strength: 4,
        recommendation: `Popular choice - ${teamAbbr} stack at ${fieldRate}% field rate`,
        reasoning: 'High ownership reduces tournament upside'
      };
    }
  }, [guidanceData]);

  return {
    guidanceData,
    isGuidedDraft,
    guidanceError,
    analyzeCurrentBuild,
    getContrarianTargets,
    evaluateStack,
    startPolling,
    stopPolling
  };
}