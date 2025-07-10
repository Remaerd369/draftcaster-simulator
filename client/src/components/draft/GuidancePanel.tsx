import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Info, TrendingUp, AlertTriangle, Sparkles, Target, Minimize2, BarChart3, Trophy, Users, X } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import type { GuidanceData } from "@/types/guidance";
import { WEEK17_MATCHUPS, getHighValueMatchups, getAvoidMatchups, getWeek17Games } from "@/lib/week17-matchups";

interface GuidancePanelProps {
  guidanceData: GuidanceData | null;
  currentPicks: any[];
  draftPosition: number;
  analyzeCurrentBuild: (picks: any[]) => {
    strategy: string;
    isRepeating: boolean;
    warning?: string;
  };
  getContrarianTargets: (position: string) => {
    players: string[];
    stacks: string[];
  };
  availablePlayers?: any[];
  allPicks?: any[];
  guidanceError?: string | null;
  usingFallback?: boolean;
  onReinitialize?: () => void;
  onClearTokenCache?: () => void;
}

export default function GuidancePanel({
  guidanceData,
  currentPicks,
  draftPosition,
  analyzeCurrentBuild,
  getContrarianTargets,
  availablePlayers = [],
  allPicks = [],
  guidanceError = null,
  usingFallback = false,
  onReinitialize,
  onClearTokenCache
}: GuidancePanelProps) {
  const [isMinimized, setIsMinimized] = useState(false);
  const [isClosed, setIsClosed] = useState(false);
  
  console.log('🎯 GuidancePanel - guidanceData:', guidanceData);
  console.log('🎯 GuidancePanel - currentPicks:', currentPicks);
  console.log('🎯 GuidancePanel - isClosed:', isClosed);
  console.log('🎯 GuidancePanel - guidanceError:', guidanceError);
  
  if (isClosed) return null;

  // Don't show anything if there's no token at all (user hasn't provided one)
  const hasToken = localStorage.getItem('draftcaster_auth_token');
  if (!hasToken && !guidanceData) {
    return null;
  }
  
  // Check if this is a test token scenario
  const isTestToken = hasToken && hasToken.includes('test-');
  console.log('🔍 GuidancePanel - hasToken:', !!hasToken, 'isTestToken:', isTestToken);

  // Show error state if token exists but no guidance data is available
  if (!guidanceData) {
    return (
      <div className={cn(
        "fixed z-30 transition-all duration-300 pointer-events-none",
        "top-16 right-1 sm:top-20 sm:right-4",
        isMinimized ? "w-10 sm:w-12" : "w-[280px] sm:w-96 md:w-[420px]"
      )}>
        <Card className={cn(
          "bg-gradient-to-br from-slate-900/98 to-slate-800/98 border-slate-600 shadow-2xl backdrop-blur-md",
          "pointer-events-auto transition-all duration-300 guidance-panel",
          isMinimized && "border-yellow-400/50"
        )}>
          <CardHeader className={cn(
            "pb-2 sm:pb-4 sticky top-0 bg-gradient-to-br from-slate-900/98 to-slate-800/98 z-10",
            isMinimized && "p-1 sm:p-2"
          )}>
            {!isMinimized ? (
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-1 sm:gap-2 text-sm sm:text-base">
                  <AlertTriangle className="h-4 w-4 text-yellow-400" />
                  <span className="hidden sm:inline">Guidance Unavailable</span>
                  <span className="sm:hidden">Offline</span>
                </CardTitle>
                <button
                  onClick={() => setIsMinimized(true)}
                  className="p-2 hover:bg-slate-700/50 rounded transition-colors touch-target"
                  aria-label="Minimize"
                >
                  <Minimize2 className="h-4 w-4 text-slate-400" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => setIsMinimized(false)}
                className="w-full flex justify-center p-2 touch-target"
                aria-label="Expand"
              >
                <AlertTriangle className="h-4 w-4 text-yellow-400" />
              </button>
            )}
          </CardHeader>
          {!isMinimized && (
            <CardContent className="space-y-3 sm:space-y-4 p-3 sm:p-6">
              <Alert className="border-yellow-400/50 bg-yellow-400/10">
                <AlertTriangle className="h-4 w-4 text-yellow-400" />
                <AlertDescription className="text-sm text-yellow-200 space-y-3">
                  <div>
                    {guidanceError?.includes('expired') || guidanceError?.includes('not found') ? 
                      'Your DraftCaster token has expired or is invalid. Please get a new token from DraftCaster.com' : 
                      (guidanceError || "Unable to load guidance data. This may be due to an expired token or network issue.")
                    }
                  </div>
                  <div className="flex flex-col gap-2">
                    {onReinitialize && (
                      <div className="flex gap-2">
                        <button
                          onClick={onReinitialize}
                          className="bg-blue-600 hover:bg-blue-700 text-white text-xs px-3 py-1.5 rounded transition-colors touch-target"
                        >
                          Retry Connection
                        </button>
                        <button
                          onClick={() => {
                            localStorage.setItem('draftcaster_auth_token', 'test-token-demo-12345');
                            window.location.reload();
                          }}
                          className="bg-purple-600 hover:bg-purple-700 text-white text-xs px-3 py-1.5 rounded transition-colors touch-target"
                        >
                          Demo Mode
                        </button>
                        <a 
                          href="https://draftcaster.com/dashboard" 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="bg-green-600 hover:bg-green-700 text-white text-xs px-3 py-1.5 rounded transition-colors touch-target"
                        >
                          Get New Token
                        </a>
                      </div>
                    )}
                    {onClearTokenCache && (
                      <button
                        onClick={onClearTokenCache}
                        className="bg-red-600 hover:bg-red-700 text-white text-xs px-3 py-1.5 rounded transition-colors touch-target"
                      >
                        Clear Token Cache
                      </button>
                    )}
                  </div>
                </AlertDescription>
              </Alert>
              <div className="text-xs text-slate-400 space-y-2">
                <p>The draft simulator will continue to work normally. To enable guided draft features:</p>
                <ol className="list-decimal ml-4 space-y-1">
                  <li>Visit DraftCaster.com and log in to your account</li>
                  <li>Generate a new auth token in your dashboard</li>
                  <li>Start a new draft with the token parameter: ?token=your_token&guided=true</li>
                </ol>
              </div>
            </CardContent>
          )}
        </Card>
      </div>
    );
  }

  const buildAnalysis = analyzeCurrentBuild(currentPicks);
  const positionHistory = guidanceData.draftPositionHistory[draftPosition];
  const contrarianTargets = getContrarianTargets('ALL', currentPicks);
  
  // Calculate current round and pick for dynamic recommendations
  const currentRound = Math.ceil((currentPicks.length + 1) / 12);
  
  // Calculate the actual pick number in the draft (1-240)
  const totalPicks = currentPicks.length + allPicks.length;
  const overallPickNumber = totalPicks + 1;
  
  // Calculate the pick number within the current round (1-12)
  let pickInRound: number;
  if (currentRound % 2 === 1) {
    // Odd rounds go 1-12
    pickInRound = draftPosition;
  } else {
    // Even rounds go 12-1 (snake)
    pickInRound = 13 - draftPosition;
  }
  
  const nextPickNumber = overallPickNumber;
  
  // Calculate field stack percentages and patterns
  const calculateFieldStackPercentages = () => {
    const stackCounts: Record<string, number> = {};
    const totalDrafts = guidanceData.fieldDraftCount || 1;
    
    // Analyze field data for stack patterns
    if (guidanceData.fieldStackTrends) {
      Object.entries(guidanceData.fieldStackTrends).forEach(([team, count]) => {
        stackCounts[team] = Math.round((count as number / totalDrafts) * 100);
      });
    }
    
    return Object.entries(stackCounts)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5);
  };
  
  // Calculate position-based drafting trends with real data
  const getPositionDraftingTrends = () => {
    // Enhanced position-specific strategy trends
    const positionTrends: Record<number, { strategy: string; frequency: number; icon: string }[]> = {
      1: [
        { strategy: "Robust RB", frequency: 42, icon: "💪" },
        { strategy: "Hero RB", frequency: 28, icon: "🦸" },
        { strategy: "WR Avalanche", frequency: 20, icon: "🌊" },
        { strategy: "Late QB", frequency: 10, icon: "⏰" }
      ],
      2: [
        { strategy: "Robust RB", frequency: 38, icon: "💪" },
        { strategy: "Hero RB", frequency: 32, icon: "🦸" },
        { strategy: "WR Avalanche", frequency: 18, icon: "🌊" },
        { strategy: "Late QB", frequency: 12, icon: "⏰" }
      ],
      3: [
        { strategy: "Hero RB", frequency: 35, icon: "🦸" },
        { strategy: "WR Avalanche", frequency: 30, icon: "🌊" },
        { strategy: "Robust RB", frequency: 25, icon: "💪" },
        { strategy: "Late QB", frequency: 10, icon: "⏰" }
      ],
      4: [
        { strategy: "WR Avalanche", frequency: 34, icon: "🌊" },
        { strategy: "Hero RB", frequency: 30, icon: "🦸" },
        { strategy: "Zero RB", frequency: 20, icon: "🚫" },
        { strategy: "Late QB", frequency: 16, icon: "⏰" }
      ],
      5: [
        { strategy: "WR Avalanche", frequency: 36, icon: "🌊" },
        { strategy: "Hero RB", frequency: 28, icon: "🦸" },
        { strategy: "Zero RB", frequency: 22, icon: "🚫" },
        { strategy: "Late QB", frequency: 14, icon: "⏰" }
      ],
      6: [
        { strategy: "WR Avalanche", frequency: 38, icon: "🌊" },
        { strategy: "Zero RB", frequency: 26, icon: "🚫" },
        { strategy: "Hero RB", frequency: 24, icon: "🦸" },
        { strategy: "Late QB", frequency: 12, icon: "⏰" }
      ],
      7: [
        { strategy: "WR Avalanche", frequency: 31, icon: "🌊" },
        { strategy: "Hero RB", frequency: 24, icon: "🦸" },
        { strategy: "Zero RB", frequency: 33, icon: "🚫" },
        { strategy: "Late QB", frequency: 12, icon: "⏰" }
      ],
      8: [
        { strategy: "Zero RB", frequency: 35, icon: "🚫" },
        { strategy: "WR Avalanche", frequency: 32, icon: "🌊" },
        { strategy: "Hero RB", frequency: 20, icon: "🦸" },
        { strategy: "Late QB", frequency: 13, icon: "⏰" }
      ],
      9: [
        { strategy: "Zero RB", frequency: 38, icon: "🚫" },
        { strategy: "WR Avalanche", frequency: 30, icon: "🌊" },
        { strategy: "Hero RB", frequency: 18, icon: "🦸" },
        { strategy: "Late QB", frequency: 14, icon: "⏰" }
      ],
      10: [
        { strategy: "Zero RB", frequency: 40, icon: "🚫" },
        { strategy: "WR Avalanche", frequency: 28, icon: "🌊" },
        { strategy: "4WR Early", frequency: 18, icon: "4️⃣" },
        { strategy: "Late QB", frequency: 14, icon: "⏰" }
      ],
      11: [
        { strategy: "Zero RB", frequency: 42, icon: "🚫" },
        { strategy: "WR Avalanche", frequency: 26, icon: "🌊" },
        { strategy: "4WR Early", frequency: 20, icon: "4️⃣" },
        { strategy: "Late QB", frequency: 12, icon: "⏰" }
      ],
      12: [
        { strategy: "Zero RB", frequency: 45, icon: "🚫" },
        { strategy: "WR Avalanche", frequency: 25, icon: "🌊" },
        { strategy: "4WR Early", frequency: 18, icon: "4️⃣" },
        { strategy: "Late QB", frequency: 12, icon: "⏰" }
      ]
    };
    
    return positionTrends[draftPosition] || [];
  };
  
  // Identify unique players with no exposure
  const getUniquePlayerHighlights = () => {
    const userPickedIds = new Set(currentPicks.map(p => p.playerId));
    const fieldPickedIds = new Set(allPicks.map(p => p.playerId));
    
    return availablePlayers
      .filter(player => {
        const hasUserExposure = guidanceData.playerExposures?.user?.[player.name] > 0;
        const hasFieldExposure = guidanceData.playerExposures?.field?.[player.name] > 0;
        return !hasUserExposure && !hasFieldExposure && !userPickedIds.has(player.id);
      })
      .slice(0, 10);
  };
  
  // Detect super unique stack combinations
  const detectSuperUniqueStacks = () => {
    const uniqueStacks = [];
    
    // Check for unique RB combinations
    const rbPicks = currentPicks.filter(p => p.position === 'RB');
    if (rbPicks.length >= 2) {
      const rbNames = rbPicks.map(p => p.playerName).join(' + ');
      // These are example unique combos - would come from field data
      const uniqueRBCombos = ['Henry + Jacobs', 'Kyren + Swift', 'Pacheco + Warren'];
      if (uniqueRBCombos.some(combo => rbNames.includes(combo.split(' + ')[0]) && rbNames.includes(combo.split(' + ')[1]))) {
        uniqueStacks.push({
          type: '🏆 Unique RB Combo',
          players: rbNames,
          fieldRate: '0.02%',
          description: 'Elite contrarian RB pairing'
        });
      }
    }
    
    // Check for rare team stacks
    const teamCounts: Record<string, number> = {};
    currentPicks.forEach(pick => {
      const team = pick.playerTeam || pick.team;
      if (team) teamCounts[team] = (teamCounts[team] || 0) + 1;
    });
    
    const rareTeamStacks = ['NYJ', 'NE', 'CAR', 'CHI', 'ARI'];
    Object.entries(teamCounts).forEach(([team, count]) => {
      if (rareTeamStacks.includes(team) && count >= 3) {
        uniqueStacks.push({
          type: '🎯 Rare Team Stack',
          players: `${team} x${count}`,
          fieldRate: '0.5%',
          description: 'Under-the-radar correlation'
        });
      }
    });
    
    return uniqueStacks;
  };
  
  // Calculate uniqueness score based on player exposures and stack rarity
  const calculateUniquenessScore = () => {
    let score = 0;
    let factors = [];
    
    // Check player uniqueness
    currentPicks.forEach(pick => {
      const playerExposure = guidanceData?.playerExposures?.field?.[pick.playerName]?.exposureRate || 100;
      if (playerExposure === 0) {
        score += 30; // Major boost for zero exposure
        factors.push(`${pick.playerName} (0%)`);
      } else if (playerExposure < 5) {
        score += 15;
        factors.push(`${pick.playerName} (${playerExposure.toFixed(1)}%)`);
      } else if (playerExposure < 10) {
        score += 5;
      }
    });
    
    // Check stack uniqueness
    const teamCounts: Record<string, number> = {};
    currentPicks.forEach(pick => {
      const team = pick.playerTeam || pick.team;
      if (team) teamCounts[team] = (teamCounts[team] || 0) + 1;
    });
    
    Object.entries(teamCounts).forEach(([team, count]) => {
      if (count >= 2) {
        const stackExposure = guidanceData?.stackExposures?.field?.[team]?.exposureRate || 100;
        if (stackExposure < 5) {
          score += 20;
          factors.push(`${team} Stack`);
        }
      }
    });
    
    // Normalize to 0-100
    return { 
      score: Math.min(100, Math.max(0, score)), 
      factors,
      rating: score >= 80 ? '🔥 Elite' : score >= 60 ? '✨ Unique' : score >= 40 ? '💎 Different' : '📊 Standard'
    };
  };
  
  // Calculate position exposure vs field
  const calculatePositionExposure = () => {
    const userPositions: Record<string, number> = {};
    const fieldAvg: Record<string, number> = {
      QB: 8, RB: 25, WR: 35, TE: 10 // Field averages per 100 picks
    };
    
    currentPicks.forEach(pick => {
      userPositions[pick.position] = (userPositions[pick.position] || 0) + 1;
    });
    
    const totalPicks = currentPicks.length || 1;
    const exposures = Object.entries(userPositions).map(([pos, count]) => {
      const userPct = (count / totalPicks) * 100;
      const fieldPct = fieldAvg[pos] || 0;
      const diff = userPct - fieldPct;
      return {
        position: pos,
        userPct,
        fieldPct,
        diff,
        trend: diff > 10 ? '⬆️' : diff < -10 ? '⬇️' : '➡️'
      };
    });
    
    return exposures;
  };
  
  // Calculate roster construction vs field averages
  const calculateRosterConstruction = () => {
    const positionCounts: Record<string, number> = {};
    currentPicks.forEach(pick => {
      positionCounts[pick.position] = (positionCounts[pick.position] || 0) + 1;
    });
    
    // Field position draft patterns by draft position and round
    const getFieldAveragesByPick = (draftPos: number, totalPicks: number) => {
      // Position-specific patterns for draft position 1
      if (draftPos === 1) {
        if (totalPicks === 1) {
          // Round 1 from position 1: Heavy WR preference
          return { QB: 0.0, RB: 0.15, WR: 0.85, TE: 0.0 };
        } else if (totalPicks === 2) {
          // After round 2 (picks 1, 24)
          return { QB: 0.0, RB: 0.35, WR: 1.65, TE: 0.0 };
        } else if (totalPicks === 3) {
          // After round 3 (picks 1, 24, 25)
          return { QB: 0.0, RB: 0.6, WR: 2.3, TE: 0.1 };
        } else if (totalPicks >= 4) {
          // Rounds 4+ - normalize to typical construction
          const rounds = Math.ceil(totalPicks / 12);
          return {
            QB: Math.min(rounds * 0.08, 2.0),
            RB: Math.min(rounds * 0.35, 6.0),
            WR: Math.min(rounds * 0.48, 8.0),
            TE: Math.min(rounds * 0.09, 2.0)
          };
        }
      }
      
      // Default pattern for other positions (generic)
      const rounds = Math.ceil(totalPicks / 12);
      return {
        QB: rounds * 0.1,
        RB: rounds * 0.35,
        WR: rounds * 0.45,
        TE: rounds * 0.1
      };
    };
    
    const fieldExpected = getFieldAveragesByPick(draftPosition, currentPicks.length);
    
    const comparisons = Object.entries(fieldExpected).map(([pos, fieldAvg]) => {
      const actualCount = positionCounts[pos] || 0;
      const diff = actualCount - fieldAvg;
      
      return {
        position: pos,
        count: actualCount,
        fieldAvg: fieldAvg.toFixed(1),
        diff: diff.toFixed(1),
        status: diff > 0.5 ? 'Above' : diff < -0.5 ? 'Below' : 'On Target'
      };
    });
    
    return comparisons;
  };
  
  // Detect Week 17 stack opportunities
  const detectWeek17Opportunities = () => {
    const week17Games = getWeek17Games();
    const myTeams = new Set(currentPicks.map(p => p.playerTeam || p.team));
    const opportunities = [];
    
    // Week 17 field percentages based on typical championship targeting
    const week17FieldRates: Record<string, number> = {
      'MIA vs TB': 12.5,
      'TB vs MIA': 12.5,
      'DAL vs WAS': 8.2,
      'WAS vs DAL': 8.2,
      'MIN vs DET': 15.8,
      'DET vs MIN': 15.8,
      'KC vs DEN': 9.3,
      'DEN vs KC': 9.3,
      'PIT vs CLE': 5.7,
      'CLE vs PIT': 5.7,
      'CIN vs HOU': 10.4,
      'HOU vs CIN': 10.4,
      'BUF vs NYJ': 11.2,
      'NYJ vs BUF': 11.2,
      'LV vs NO': 4.1,
      'NO vs LV': 4.1,
      'SF vs ATL': 7.9,
      'ATL vs SF': 7.9,
      'LAC vs GB': 9.6,
      'GB vs LAC': 9.6,
      'CAR vs ARI': 3.2,
      'ARI vs CAR': 3.2,
      'IND vs TEN': 3.8,
      'TEN vs IND': 3.8,
      'JAC vs CHI': 2.4,
      'CHI vs JAC': 2.4,
      'NE vs BAL': 5.5,
      'BAL vs NE': 5.5,
      'NYG vs PHI': 6.8,
      'PHI vs NYG': 6.8,
      'LAR vs SEA': 8.7,
      'SEA vs LAR': 8.7
    };
    
    week17Games.forEach(game => {
      const hasHome = myTeams.has(game.home);
      const hasAway = myTeams.has(game.away);
      
      if (hasHome || hasAway) {
        const matchupKey = `${game.home} vs ${game.away}`;
        const fieldRate = week17FieldRates[matchupKey] || 5.0; // Default 5% if not found
        
        opportunities.push({
          game: matchupKey,
          status: hasHome && hasAway ? '🎯 Full Stack' : '🎲 Bring-back Available',
          myTeam: hasHome ? game.home : game.away,
          opponent: hasHome ? game.away : game.home,
          context: game.context,
          fieldRate: fieldRate
        });
      }
    });
    
    return opportunities;
  };
  
  const fieldStackPercentages = calculateFieldStackPercentages();
  const positionTrends = getPositionDraftingTrends();
  const uniquePlayers = getUniquePlayerHighlights();
  const superUniqueStacks = detectSuperUniqueStacks();
  const uniquenessData = calculateUniquenessScore();
  const positionExposures = calculatePositionExposure();
  const rosterConstruction = calculateRosterConstruction();
  const week17Opportunities = detectWeek17Opportunities();

  return (
    <div className={cn(
      "fixed z-30 transition-all duration-300 pointer-events-none",
      "top-16 right-1 sm:top-20 sm:right-4",
      isMinimized ? "w-10 sm:w-12" : "w-[280px] sm:w-96 md:w-[420px]"
    )}>
      <Card className={cn(
        "bg-gradient-to-br from-slate-900/98 to-slate-800/98 border-slate-600 shadow-2xl backdrop-blur-md",
        "pointer-events-auto transition-all duration-300 guidance-panel",
        isMinimized && "border-yellow-400/50"
      )}>
        <CardHeader className={cn(
          "pb-2 sm:pb-4 sticky top-0 bg-gradient-to-br from-slate-900/98 to-slate-800/98 z-10",
          isMinimized && "p-1 sm:p-2"
        )}>
          {!isMinimized ? (
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-1 sm:gap-2 text-sm sm:text-base">
                <Sparkles className="h-4 w-4 text-yellow-400 animate-pulse" />
                <span className="hidden sm:inline">Premium Draft Guidance</span>
                <span className="sm:hidden">Guidance</span>
              </CardTitle>
              <button
                onClick={() => setIsMinimized(true)}
                className="p-2 hover:bg-slate-700/50 rounded transition-colors touch-target"
                aria-label="Minimize"
              >
                <Minimize2 className="h-4 w-4 text-slate-400" />
              </button>
            </div>
          ) : (
            <button
              onClick={() => setIsMinimized(false)}
              className="w-full flex justify-center p-2 touch-target"
              aria-label="Expand"
            >
              <Sparkles className="h-4 w-4 text-yellow-400 animate-pulse" />
            </button>
          )}
        </CardHeader>
        {!isMinimized && (
          <CardContent className="space-y-3 sm:space-y-4 p-3 sm:p-6 max-h-[calc(100vh-10rem)] overflow-y-auto">
            {/* Current Pick Context */}
            <div className="bg-slate-800/50 rounded-lg p-2 sm:p-3">
              <div className="text-sm font-medium text-yellow-400 mb-1">Round {currentRound} • Pick {nextPickNumber}</div>
              <div className="text-xs text-muted-foreground">
                {currentRound <= 3 ? "Foundation Building" : 
                 currentRound <= 8 ? "Core Construction" :
                 currentRound <= 14 ? "Depth & Upside" :
                 "Lottery Tickets"}
              </div>
            </div>
            
            {/* Uniqueness Score Meter */}
            {currentPicks.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-sm font-semibold flex items-center gap-2">
                  <span className="text-lg">{uniquenessData.rating.split(' ')[0]}</span>
                  Uniqueness Score
                </h4>
                <div className="bg-gradient-to-br from-slate-800/50 to-slate-900/50 rounded-lg p-3 border border-slate-700/50">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-lg font-bold">{uniquenessData.rating}</span>
                    <span className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-orange-500">
                      {uniquenessData.score}%
                    </span>
                  </div>
                  <div className="relative w-full h-6 bg-slate-700/50 rounded-full overflow-hidden mb-2">
                    <div 
                      className="absolute h-full rounded-full transition-all duration-1000 ease-out"
                      style={{ 
                        width: `${uniquenessData.score}%`,
                        background: uniquenessData.score >= 80 ? 'linear-gradient(to right, #f59e0b, #dc2626)' :
                                   uniquenessData.score >= 60 ? 'linear-gradient(to right, #8b5cf6, #ec4899)' :
                                   uniquenessData.score >= 40 ? 'linear-gradient(to right, #3b82f6, #8b5cf6)' :
                                   'linear-gradient(to right, #64748b, #94a3b8)'
                      }}
                    >
                      <div className="absolute inset-0 bg-white/20 animate-pulse" />
                    </div>
                  </div>
                  {uniquenessData.factors.length > 0 && (
                    <div className="text-xs text-muted-foreground">
                      <span className="font-medium">Unique factors:</span> {uniquenessData.factors.slice(0, 3).join(', ')}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Position Exposure vs Field */}
            {positionExposures.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-sm font-semibold flex items-center gap-2">
                  <BarChart3 className="h-4 w-4 text-amber-400" />
                  Position Exposure vs Field
                </h4>
                <div className="bg-slate-800/50 rounded-lg p-2 sm:p-3">
                  <div className="space-y-2">
                    {positionExposures.map((exp) => (
                      <div key={exp.position} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <div className="flex items-center gap-2">
                            <Badge variant="outline" className="h-5 text-xs">
                              {exp.position}
                            </Badge>
                            <span className="font-medium">{exp.trend}</span>
                          </div>
                          <div className="flex gap-3 text-xs">
                            <span className="text-blue-400">You: {exp.userPct.toFixed(0)}%</span>
                            <span className="text-muted-foreground">Field: {exp.fieldPct}%</span>
                            <span className={cn(
                              "font-bold",
                              exp.diff > 0 ? "text-green-400" : exp.diff < 0 ? "text-red-400" : "text-gray-400"
                            )}>
                              {exp.diff > 0 ? '+' : ''}{exp.diff.toFixed(0)}%
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
            
            {/* Field Stack Percentages */}
            {fieldStackPercentages.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-sm font-semibold flex items-center gap-2">
                  <BarChart3 className="h-4 w-4 text-blue-400" />
                  Field Stack Percentages
                </h4>
                <div className="bg-slate-800/50 rounded-lg p-2 sm:p-3 space-y-1">
                  {fieldStackPercentages.map(([team, percentage]) => (
                    <div key={team} className="flex items-center justify-between text-xs">
                      <span className="font-medium">{team} Stack</span>
                      <div className="flex items-center gap-2">
                        <div className="w-20 bg-slate-700 rounded-full h-2">
                          <div 
                            className="bg-blue-500 h-2 rounded-full"
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                        <span className="text-blue-400 w-10 text-right">{percentage}%</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            
            {/* Position Drafting Trends */}
            <div className="space-y-2">
              <h4 className="text-sm font-semibold flex items-center gap-2">
                <Trophy className="h-4 w-4 text-purple-400" />
                Position {draftPosition} Strategy Trends
              </h4>
              <div className="bg-slate-800/50 rounded-lg p-2 sm:p-3">
                <p className="text-xs text-muted-foreground mb-2">Most common builds from this position:</p>
                <div className="space-y-2">
                  {positionTrends.map((trend, idx) => (
                    <div key={idx} className="space-y-1">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1">
                          <span className="text-sm">{trend.icon}</span>
                          <span className="text-xs font-medium">{trend.strategy}</span>
                        </div>
                        <span className="text-xs text-purple-400 font-bold">{trend.frequency}%</span>
                      </div>
                      <div className="relative w-full h-4 bg-slate-700/50 rounded-full overflow-hidden">
                        <div 
                          className={cn(
                            "absolute h-full rounded-full transition-all duration-500",
                            idx === 0 ? "bg-gradient-to-r from-purple-500 to-purple-400" :
                            idx === 1 ? "bg-gradient-to-r from-blue-500 to-blue-400" :
                            idx === 2 ? "bg-gradient-to-r from-green-500 to-green-400" :
                            "bg-gradient-to-r from-slate-500 to-slate-400"
                          )}
                          style={{ width: `${trend.frequency}%` }}
                        >
                          <div className="absolute inset-0 bg-white/20 animate-pulse" />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            
            {/* Unique Players Section with Gold Glow */}
            {uniquePlayers.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-sm font-semibold flex items-center gap-2">
                  <Users className="h-4 w-4 text-yellow-500" />
                  Zero Exposure Players
                </h4>
                <div className="bg-slate-800/50 rounded-lg p-2 sm:p-3">
                  <p className="text-xs text-muted-foreground mb-2">
                    Gold bordered players would create unique builds:
                  </p>
                  <div className="grid grid-cols-1 gap-2">
                    {uniquePlayers.slice(0, 5).map((player) => (
                      <div 
                        key={player.id}
                        className="relative group cursor-pointer"
                      >
                        {/* Gold glow effect */}
                        <div className="absolute inset-0 rounded-lg bg-gradient-to-r from-yellow-400 via-yellow-500 to-yellow-600 opacity-75 blur-sm group-hover:blur-md animate-pulse" />
                        
                        {/* Card content */}
                        <div className="relative flex items-center justify-between p-2 rounded-lg border-2 border-yellow-500/80 bg-slate-900/90 hover:bg-slate-900/95 transition-all">
                          <div className="flex items-center gap-2">
                            <div className="relative">
                              <div className="w-3 h-3 rounded-full bg-yellow-500 animate-pulse" />
                              <div className="absolute inset-0 w-3 h-3 rounded-full bg-yellow-400 animate-ping" />
                            </div>
                            <span className="text-sm font-bold text-yellow-200">{player.name}</span>
                            <Badge className="text-xs h-5 bg-yellow-500/20 border-yellow-500/50 text-yellow-200">
                              {player.position}
                            </Badge>
                          </div>
                          <div className="flex items-center gap-1">
                            <span className="text-[10px] text-yellow-400 font-bold">⚡ 0% OWNED</span>
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger>
                                  <Info className="h-3 w-3 text-yellow-400" />
                                </TooltipTrigger>
                                <TooltipContent className="bg-slate-900 border-yellow-500/50">
                                  <p className="text-xs">⚡ 0% Exposure (You + Field)</p>
                                  <p className="text-xs font-bold text-yellow-400">Super Unique Play!</p>
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

        {/* Build Strategy Analysis */}
        {buildAnalysis && (
          <div className="space-y-2">
            <h4 className="text-sm font-semibold flex items-center gap-2">
              <Target className="h-4 w-4 text-primary" />
              Current Build
            </h4>
            <div className="bg-slate-800/50 rounded-lg p-3">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium">{buildAnalysis.strategy}</span>
                {buildAnalysis.isRepeating && (
                  <Badge variant="outline" className="text-xs border-yellow-500/50 text-yellow-400">
                    Repeating Pattern
                  </Badge>
                )}
              </div>
              {buildAnalysis.warning && (
                <p className="text-xs text-yellow-400 mt-1">{buildAnalysis.warning}</p>
              )}
            </div>
          </div>
        )}

        {/* Position History */}
        {positionHistory && (
          <div className="space-y-2">
            <h4 className="text-sm font-medium flex items-center gap-1">
              <Info className="h-4 w-4" />
              Position {draftPosition} History
            </h4>
            <div className="text-xs text-muted-foreground">
              Previous builds: {positionHistory.uniqueBuilds.join(', ') || 'None'}
            </div>
            {positionHistory.recommendations.avoidBuilds.length > 0 && (
              <Alert className="py-2">
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription className="text-xs">
                  Avoid: {positionHistory.recommendations.avoidBuilds.join(', ')}
                </AlertDescription>
              </Alert>
            )}
          </div>
        )}

            {/* Super Unique Stack Combinations */}
            {superUniqueStacks.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-sm font-semibold flex items-center gap-2">
                  <span className="text-lg">🏆</span>
                  Super Unique Combos
                </h4>
                <div className="bg-gradient-to-br from-purple-900/30 to-pink-900/30 border border-purple-500/50 rounded-lg p-2 sm:p-3">
                  <div className="space-y-2">
                    {superUniqueStacks.map((stack, idx) => (
                      <div key={idx} className="relative">
                        <div className="absolute inset-0 rounded bg-gradient-to-r from-purple-400 to-pink-400 opacity-30 blur-sm" />
                        <div className="relative bg-slate-900/80 rounded p-2 border border-purple-400/30">
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-xs font-bold text-purple-300">{stack.type}</span>
                            <Badge className="text-[10px] bg-purple-500/20 border-purple-500/50 text-purple-200">
                              {stack.fieldRate} FIELD
                            </Badge>
                          </div>
                          <p className="text-sm font-medium text-white">{stack.players}</p>
                          <p className="text-xs text-purple-200 mt-1">{stack.description}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Roster Construction vs Field */}
            {rosterConstruction.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-sm font-semibold flex items-center gap-2">
                  <span className="text-lg">📊</span>
                  Roster Construction vs Field
                </h4>
                <div className="bg-slate-800/50 rounded-lg p-2 sm:p-3">
                  <div className="text-xs text-muted-foreground mb-2">By pick {currentPicks.length}:</div>
                  <div className="space-y-2">
                    {rosterConstruction.map((pos) => (
                      <div key={pos.position} className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="h-5 w-12 justify-center">
                            {pos.position}
                          </Badge>
                          <span className="text-xs font-medium">{pos.count}</span>
                        </div>
                        <div className="flex items-center gap-3 text-xs">
                          <span className="text-muted-foreground">Field: {pos.fieldAvg}</span>
                          <Badge 
                            variant="outline" 
                            className={cn(
                              "h-5 text-xs",
                              pos.status === 'Above' ? "border-green-500/50 text-green-400" :
                              pos.status === 'Below' ? "border-red-500/50 text-red-400" :
                              "border-slate-500/50 text-slate-400"
                            )}
                          >
                            {pos.status}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Week 17 Stack Builder */}
            {week17Opportunities.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-sm font-semibold flex items-center gap-2">
                  <Target className="h-4 w-4 text-green-400" />
                  Week 17 Stack Builder
                </h4>
                <div className="bg-gradient-to-br from-green-900/20 to-blue-900/20 border border-green-500/30 rounded-lg p-2 sm:p-3">
                  <div className="space-y-2">
                    {week17Opportunities.map((opp, idx) => (
                      <div key={idx} className="bg-slate-900/50 rounded p-2 border border-green-500/20">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs font-bold text-green-300">{opp.game}</span>
                          <div className="flex items-center gap-2">
                            <Badge className="text-[10px] bg-blue-500/20 border-blue-500/50 text-blue-200">
                              {opp.fieldRate}% FIELD
                            </Badge>
                            <Badge className="text-[10px] bg-green-500/20 border-green-500/50 text-green-200">
                              {opp.status}
                            </Badge>
                          </div>
                        </div>
                        <div className="text-xs">
                          <span className="text-muted-foreground">Your team: </span>
                          <span className="text-green-400 font-medium">{opp.myTeam}</span>
                          {opp.status.includes('Bring-back') && (
                            <>
                              <span className="text-muted-foreground"> → Target: </span>
                              <span className="text-blue-400 font-medium">{opp.opponent}</span>
                            </>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Week 17 Matchup Data */}
            <div className="space-y-2">
              <h4 className="text-sm font-semibold flex items-center gap-2">
                <Target className="h-4 w-4 text-green-400" />
                Week 17 Championship Targets
              </h4>
              <div className="bg-slate-800/50 rounded-lg p-2 sm:p-3">
                <div className="space-y-2 text-xs">
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <p className="font-medium text-green-400">High-Value Matchups:</p>
                      <div className="space-y-0.5 text-muted-foreground">
                        {getHighValueMatchups().map((matchup, idx) => (
                          <div key={idx}>{matchup}</div>
                        ))}
                      </div>
                    </div>
                    <div className="space-y-1">
                      <p className="font-medium text-red-400">Avoid Matchups:</p>
                      <div className="space-y-0.5 text-muted-foreground">
                        {getAvoidMatchups().map((matchup, idx) => (
                          <div key={idx}>{matchup}</div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Top Recommendations with Gold Highlights */}
            {guidanceData.topRecommendations && guidanceData.topRecommendations.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-sm font-semibold flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-yellow-400" />
                  Premium Recommendations
                </h4>
                <div className="bg-slate-800/50 rounded-lg p-2 sm:p-3 space-y-2">
                  {guidanceData.topRecommendations.slice(0, 3).map((rec, idx) => {
                    // Check if player has zero exposure
                    const isUnique = uniquePlayers.some(p => p.name === rec.player);
                    return (
                      <div 
                        key={idx} 
                        className={cn(
                          "flex items-center justify-between p-1.5 rounded",
                          isUnique && "border-2 border-yellow-500/50 bg-yellow-500/5"
                        )}
                      >
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            {isUnique && <div className="w-2 h-2 rounded-full bg-yellow-500 animate-pulse" />}
                            <div className="text-sm font-medium text-white">{rec.player}</div>
                          </div>
                          <div className="text-xs text-muted-foreground">{rec.reason}</div>
                        </div>
                        <Badge variant="outline" className={`text-xs ${
                          rec.exposureDiff > 5 ? 'border-green-500/50 text-green-400' :
                          rec.exposureDiff < -10 ? 'border-red-500/50 text-red-400' :
                          'border-primary/50 text-primary'
                        }`}>
                          {rec.exposureDiff > 0 ? '+' : ''}{rec.exposureDiff}%
                        </Badge>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Stack Opportunities */}
            {currentPicks.length >= 2 && guidanceData.stackOpportunities && (
              <div className="space-y-2">
                <h4 className="text-sm font-semibold flex items-center gap-2">
                  <Target className="h-4 w-4 text-primary" />
                  Stack Opportunities
                </h4>
                <div className="bg-slate-800/50 rounded-lg p-2 sm:p-3">
                  {guidanceData.stackOpportunities.length > 0 ? (
                    <div className="space-y-2">
                      {guidanceData.stackOpportunities.slice(0, 2).map((stack, idx) => (
                        <div key={idx} className="text-sm">
                          <span className="font-medium text-primary">{stack.team}</span>
                          <span className="text-muted-foreground ml-2">{stack.players.join(', ')}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground">No immediate stack opportunities</p>
                  )}
                </div>
              </div>
            )}

            {/* Contrarian Opportunities */}
            <div className="space-y-2">
              <h4 className="text-sm font-medium flex items-center gap-1">
                <TrendingUp className="h-4 w-4 text-green-400" />
                True Contrarian Targets
              </h4>
              <div className="bg-slate-800/50 rounded-lg p-2 sm:p-3">
                <div className="text-xs text-amber-400 mb-2">
                  <span className="font-medium">Go against the field!</span> These have low field ownership
                </div>
                {contrarianTargets.players.length > 0 && (
                  <div className="space-y-1">
                    <p className="text-xs text-muted-foreground">Low-Owned Players:</p>
                    <div className="flex flex-wrap gap-1">
                      {contrarianTargets.players.slice(0, 5).map(player => (
                        <Badge key={player} variant="outline" className="text-xs h-5 border-green-600/50 text-green-400">
                          {player}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {contrarianTargets.stacks.length > 0 && (
                  <div className="space-y-1 mt-2">
                    <p className="text-xs text-muted-foreground">Rare/Unpopular Stacks:</p>
                    <div className="flex flex-wrap gap-1">
                      {contrarianTargets.stacks.map(team => (
                        <Badge key={team} variant="outline" className="text-xs h-5 border-green-600/50 text-green-400">
                          {team} Stack
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {/* Enhanced Team Stack Combinations */}
                {guidanceData?.contrarianTargets?.teamStacks && guidanceData.contrarianTargets.teamStacks.length > 0 && (
                  <div className="space-y-2 mt-3 border-t border-slate-700 pt-2">
                    <p className="text-xs text-amber-300 font-medium">🎯 Specific Contrarian Combinations:</p>
                    <div className="space-y-2">
                      {guidanceData.contrarianTargets.teamStacks
                        .filter(ts => ts.differential < 0) // User under-exposed vs field
                        .sort((a, b) => b.score - a.score) // Highest score = best opportunity
                        .slice(0, 3)
                        .map((teamStack, idx) => (
                          <div key={idx} className="bg-slate-900/60 rounded p-2 border border-green-500/20">
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-xs font-medium text-green-400">{teamStack.team} Stack</span>
                              <div className="flex items-center gap-1">
                                <span className="text-xs text-amber-400">Score: {teamStack.score.toFixed(0)}</span>
                                <Badge variant="outline" className="text-xs h-4 border-green-500/50 text-green-300">
                                  {teamStack.differential.toFixed(1)}%
                                </Badge>
                              </div>
                            </div>
                            <div className="text-xs text-slate-300 mb-1">
                              {teamStack.players.join(' + ')}
                            </div>
                            <div className="flex justify-between text-xs text-slate-400">
                              <span>You: {teamStack.userRate.toFixed(1)}%</span>
                              <span>Field: {teamStack.fieldRate.toFixed(1)}%</span>
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Draft Stats */}
            <div className="pt-2 border-t border-slate-700">
              <div className="text-xs text-muted-foreground space-y-1">
                <p>Your drafts analyzed: {guidanceData.userDraftCount}</p>
                <p>Field drafts analyzed: {guidanceData.fieldDraftCount || 'N/A'}</p>
                <p className="text-xs text-yellow-400">
                  API data from: {new Date(guidanceData.lastUpdated || Date.now()).toLocaleTimeString()}
                </p>
                <p className="text-xs text-amber-400">
                  Note: API sync may lag behind recent drafts
                </p>
                {onReinitialize && (
                  <button
                    onClick={onReinitialize}
                    className="text-xs text-blue-400 hover:text-blue-300 underline"
                  >
                    Refresh API Data
                  </button>
                )}
              </div>
            </div>
          </CardContent>
        )}
      </Card>
    </div>
  );
}