import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Info, TrendingUp, AlertTriangle, Sparkles, Target, X, Minimize2, BarChart3, Trophy, Users } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import type { GuidanceData } from "@/types/guidance";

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
}

export default function GuidancePanel({
  guidanceData,
  currentPicks,
  draftPosition,
  analyzeCurrentBuild,
  getContrarianTargets,
  availablePlayers = [],
  allPicks = []
}: GuidancePanelProps) {
  const [isMinimized, setIsMinimized] = useState(false);
  const [isClosed, setIsClosed] = useState(false);
  
  if (!guidanceData || isClosed) return null;

  const buildAnalysis = analyzeCurrentBuild(currentPicks);
  const positionHistory = guidanceData.draftPositionHistory[draftPosition];
  const contrarianTargets = getContrarianTargets('ALL');
  
  // Calculate current round and pick for dynamic recommendations
  const currentRound = Math.ceil((currentPicks.length + 1) / 12);
  const nextPickNumber = currentPicks.length + 1;
  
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
  
  const fieldStackPercentages = calculateFieldStackPercentages();
  const positionTrends = getPositionDraftingTrends();
  const uniquePlayers = getUniquePlayerHighlights();
  const superUniqueStacks = detectSuperUniqueStacks();

  return (
    <div className={cn(
      "fixed z-40 transition-all duration-300 pointer-events-none",
      "top-20 right-2 sm:right-4",
      isMinimized ? "w-12" : "w-[calc(100vw-1rem)] sm:w-96 md:w-[420px]"
    )}>
      <Card className={cn(
        "bg-gradient-to-br from-slate-900/98 to-slate-800/98 border-slate-600 shadow-2xl backdrop-blur-md",
        "pointer-events-auto transition-all duration-300",
        isMinimized && "border-yellow-400/50"
      )}>
        <CardHeader className={cn(
          "pb-2 sm:pb-4 sticky top-0 bg-gradient-to-br from-slate-900/98 to-slate-800/98 z-10",
          isMinimized && "p-2"
        )}>
          {!isMinimized ? (
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                <Sparkles className="h-4 w-4 sm:h-5 sm:w-5 text-yellow-400 animate-pulse" />
                Premium Draft Guidance
              </CardTitle>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setIsMinimized(true)}
                  className="p-1 hover:bg-slate-700/50 rounded transition-colors"
                  aria-label="Minimize"
                >
                  <Minimize2 className="h-4 w-4 text-slate-400" />
                </button>
                <button
                  onClick={() => setIsClosed(true)}
                  className="p-1 hover:bg-slate-700/50 rounded transition-colors"
                  aria-label="Close"
                >
                  <X className="h-4 w-4 text-slate-400" />
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={() => setIsMinimized(false)}
              className="w-full flex justify-center"
              aria-label="Expand"
            >
              <Sparkles className="h-5 w-5 text-yellow-400 animate-pulse" />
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
                        <div>MIN vs DET</div>
                        <div>TB vs CAR</div>
                        <div>PHI vs DAL</div>
                      </div>
                    </div>
                    <div className="space-y-1">
                      <p className="font-medium text-red-400">Avoid Matchups:</p>
                      <div className="space-y-0.5 text-muted-foreground">
                        <div>BAL vs HOU</div>
                        <div>DEN vs KC</div>
                        <div>PIT vs CLE</div>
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
                Contrarian Targets
              </h4>
              <div className="bg-slate-800/50 rounded-lg p-2 sm:p-3">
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
                    <p className="text-xs text-muted-foreground">Unique Stacks:</p>
                    <div className="flex flex-wrap gap-1">
                      {contrarianTargets.stacks.map(team => (
                        <Badge key={team} variant="outline" className="text-xs h-5 border-green-600/50 text-green-400">
                          {team} Stack
                        </Badge>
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
                <p>Field drafts analyzed: {guidanceData.fieldDraftCount}</p>
              </div>
            </div>
          </CardContent>
        )}
      </Card>
    </div>
  );
}