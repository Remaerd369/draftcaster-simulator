import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AlertTriangle, Minimize2, Sparkles } from "lucide-react";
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
  guidanceError?: string | null;
}

export default function GuidancePanelClean({
  guidanceData,
  currentPicks,
  draftPosition,
  analyzeCurrentBuild,
  getContrarianTargets,
  availablePlayers = [],
  allPicks = [],
  guidanceError = null
}: GuidancePanelProps) {
  const [isMinimized, setIsMinimized] = useState(false);
  
  // Only show if user has explicitly provided a token - this is a paid feature
  const hasToken = localStorage.getItem('draftcaster_auth_token');
  if (!hasToken) {
    return null; // No token = no guidance panel at all
  }
  
  // Safety check: return null if guidanceData exists but is not in expected format
  if (guidanceData && typeof guidanceData !== 'object') {
    return null;
  }

  // Show error state if token exists but no guidance data is available
  if (!guidanceData) {
    return (
      <div className={cn(
        "fixed z-30 transition-all duration-300 pointer-events-none",
        "top-16 right-1 sm:top-20 sm:right-4",
        isMinimized ? "w-10 sm:w-12" : "w-[280px] sm:w-96"
      )}>
        <Card className="bg-gradient-to-br from-slate-900/98 to-slate-800/98 border-slate-600 shadow-2xl backdrop-blur-md pointer-events-auto">
          <CardHeader className="pb-2 sm:pb-4">
            {!isMinimized ? (
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-1 sm:gap-2 text-sm sm:text-base">
                  <AlertTriangle className="h-4 w-4 text-yellow-400" />
                  <span className="hidden sm:inline">Guidance Unavailable</span>
                  <span className="sm:hidden">Offline</span>
                </CardTitle>
                <button
                  onClick={() => setIsMinimized(true)}
                  className="p-2 hover:bg-slate-700/50 rounded transition-colors"
                  aria-label="Minimize"
                >
                  <Minimize2 className="h-4 w-4 text-slate-400" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => setIsMinimized(false)}
                className="p-2 hover:bg-slate-700/50 rounded transition-colors w-full flex justify-center"
                aria-label="Expand"
              >
                <AlertTriangle className="h-4 w-4 text-yellow-400" />
              </button>
            )}
          </CardHeader>
          {!isMinimized && (
            <CardContent className="space-y-3">
              <Alert>
                <AlertDescription className="text-sm">
                  {guidanceError || "Token expired or invalid. Please get a new token from DraftCaster.com"}
                </AlertDescription>
              </Alert>
            </CardContent>
          )}
        </Card>
      </div>
    );
  }

  // Show guidance panel with data
  if (!guidanceData?.userDraftCount || !guidanceData?.fieldDraftCount) {
    return null;
  }

  // Try to get build analysis and contrarian targets safely
  let buildAnalysis;
  let contrarianTargets;
  
  try {
    buildAnalysis = analyzeCurrentBuild(currentPicks);
    contrarianTargets = getContrarianTargets('ALL');
    
    // Safety check for contrarianTargets structure
    if (!contrarianTargets || typeof contrarianTargets !== 'object' || !Array.isArray(contrarianTargets.players)) {
      console.warn('Invalid contrarianTargets structure:', contrarianTargets);
      contrarianTargets = { players: [], stacks: [] };
    }
  } catch (error) {
    console.warn('Error in guidance analysis:', error);
    buildAnalysis = { strategy: 'Standard', isRepeating: false };
    contrarianTargets = { players: [], stacks: [] };
  }

  return (
    <div className={cn(
      "fixed z-30 transition-all duration-300 pointer-events-none",
      "top-16 right-1 sm:top-20 sm:right-4",
      isMinimized ? "w-10 sm:w-12" : "w-[280px] sm:w-96"
    )}>
      <Card className="bg-gradient-to-br from-blue-950/98 to-green-950/98 border-blue-500/30 shadow-2xl backdrop-blur-md pointer-events-auto">
        <CardHeader className="pb-2 sm:pb-4">
          {!isMinimized ? (
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-1 sm:gap-2 text-sm sm:text-base text-blue-100">
                <Sparkles className="h-4 w-4 text-blue-400" />
                <span className="hidden sm:inline">Premium Guidance</span>
                <span className="sm:hidden">Guidance</span>
              </CardTitle>
              <button
                onClick={() => setIsMinimized(true)}
                className="p-2 hover:bg-blue-800/50 rounded transition-colors"
                aria-label="Minimize"
              >
                <Minimize2 className="h-4 w-4 text-blue-300" />
              </button>
            </div>
          ) : (
            <button
              onClick={() => setIsMinimized(false)}
              className="p-2 hover:bg-blue-800/50 rounded transition-colors w-full flex justify-center"
              aria-label="Expand"
            >
              <Sparkles className="h-4 w-4 text-blue-400" />
            </button>
          )}
        </CardHeader>
        {!isMinimized && (
          <CardContent className="space-y-3 max-h-[500px] overflow-y-auto text-xs">
            {/* Quick Stats Overview */}
            <div className="grid grid-cols-2 gap-2 p-2 bg-slate-800/50 rounded border border-blue-500/20">
              <div className="text-center">
                <div className="text-blue-300 font-semibold text-base">{guidanceData.userDraftCount}</div>
                <div className="text-blue-200 text-xs">Your Drafts</div>
              </div>
              <div className="text-center">
                <div className="text-blue-300 font-semibold text-base">{guidanceData.fieldDraftCount}</div>
                <div className="text-blue-200 text-xs">Field</div>
              </div>
            </div>

            {/* Tabbed Interface */}
            <Tabs defaultValue="exposure" className="w-full">
              <TabsList className="grid w-full grid-cols-4 bg-slate-800/50 h-8">
                <TabsTrigger value="exposure" className="text-xs py-1">Exposure</TabsTrigger>
                <TabsTrigger value="stacks" className="text-xs py-1">Stacks</TabsTrigger>
                <TabsTrigger value="value" className="text-xs py-1">Value</TabsTrigger>
                <TabsTrigger value="strategy" className="text-xs py-1">Strategy</TabsTrigger>
              </TabsList>

              <TabsContent value="exposure" className="space-y-2 mt-3">
                <h4 className="text-sm font-medium text-blue-100 border-b border-blue-500/30 pb-1">Player Exposure Analysis</h4>
                {guidanceData.playerExposures && Object.keys(guidanceData.playerExposures.user).length > 0 ? (
                  <div className="space-y-1">
                    {Object.entries(guidanceData.playerExposures.user)
                      .sort(([,a], [,b]) => b.exposureRate - a.exposureRate)
                      .slice(0, 6)
                      .map(([player, userExp]) => {
                        const userRate = userExp.exposureRate > 1 ? Math.round(userExp.exposureRate) : Math.round(userExp.exposureRate * 100);
                        const fieldExp = guidanceData.playerExposures.field?.[player];
                        const fieldRate = fieldExp ? (fieldExp.exposureRate > 1 ? Math.round(fieldExp.exposureRate) : Math.round(fieldExp.exposureRate * 100)) : 0;
                        
                        let badge = "STANDARD";
                        let badgeColor = "text-blue-300";
                        if (userRate > fieldRate * 2) {
                          badge = "OVEREXPOSED";
                          badgeColor = "text-red-400";
                        } else if (userRate > 0 && fieldRate === 0) {
                          badge = "UNIQUE";
                          badgeColor = "text-green-400";
                        } else if (userRate === 0 && fieldRate > 20) {
                          badge = "CONTRARIAN";
                          badgeColor = "text-purple-400";
                        } else if (userRate < fieldRate * 0.5) {
                          badge = "UNDEREXPOSED";
                          badgeColor = "text-yellow-400";
                        }

                        return (
                          <div key={player} className="p-2 bg-slate-800/30 rounded space-y-1">
                            <div className="flex justify-between items-center">
                              <span className="text-blue-200 truncate font-medium text-xs">{player}</span>
                              <span className={`text-xs font-bold ${badgeColor}`}>{badge}</span>
                            </div>
                            <div className="flex justify-between text-xs">
                              <span className="text-gray-400">You: {userRate}%</span>
                              <span className="text-gray-400">Field: {fieldRate}%</span>
                            </div>
                          </div>
                        );
                      })}
                  </div>
                ) : (
                  <div className="text-gray-400 text-xs">No exposure data available</div>
                )}
              </TabsContent>

              <TabsContent value="stacks" className="space-y-2 mt-3">
                <h4 className="text-sm font-medium text-blue-100 border-b border-green-500/30 pb-1">Team Stack Intelligence</h4>
                {guidanceData.teamStacks && Object.keys(guidanceData.teamStacks).length > 0 ? (
                  <div className="space-y-1">
                    {Object.entries(guidanceData.teamStacks)
                      .sort(([,a], [,b]) => b.userRate - a.userRate)
                      .slice(0, 5)
                      .map(([team, stackData]) => (
                        <div key={team} className="p-2 bg-green-900/20 rounded border border-green-500/20">
                          <div className="flex justify-between items-center">
                            <span className="text-green-300 font-medium text-xs">{team}</span>
                            <span className="text-green-400 font-bold text-xs">{Math.round(stackData.userRate)}%</span>
                          </div>
                          <div className="text-xs text-green-200">
                            Field: {Math.round(stackData.fieldRate)}% • {stackData.players?.join(', ')}
                          </div>
                        </div>
                      ))}
                    
                    {contrarianTargets.stacks && contrarianTargets.stacks.length > 0 && (
                      <>
                        <h5 className="text-xs font-medium text-purple-200 mt-3 mb-1">Contrarian Opportunities</h5>
                        {contrarianTargets.stacks.slice(0, 3).map((stack, idx) => (
                          <div key={idx} className="p-2 bg-purple-900/20 rounded border border-purple-500/20">
                            <div className="text-xs text-purple-300">{stack}</div>
                            <div className="text-xs text-purple-200">Low field ownership</div>
                          </div>
                        ))}
                      </>
                    )}
                  </div>
                ) : (
                  <div className="text-gray-400 text-xs">No stack data available</div>
                )}
              </TabsContent>

              <TabsContent value="value" className="space-y-2 mt-3">
                <h4 className="text-sm font-medium text-blue-100 border-b border-purple-500/30 pb-1">ADP Value Analysis</h4>
                {currentPicks && currentPicks.length > 0 ? (
                  <div className="space-y-1">
                    {currentPicks.slice(-5).map((pick, idx) => {
                      const adpDelta = pick.adp ? (pick.pick - pick.adp) : 0;
                      const isValue = adpDelta < -10;
                      const isReach = adpDelta > 15;
                      
                      return (
                        <div key={idx} className="p-2 bg-slate-800/30 rounded">
                          <div className="flex justify-between items-center">
                            <span className="text-blue-200 text-xs font-medium truncate">{pick.playerName}</span>
                            <span className={`text-xs font-bold ${
                              isValue ? 'text-green-400' : isReach ? 'text-red-400' : 'text-gray-400'
                            }`}>
                              {isValue ? 'VALUE' : isReach ? 'REACH' : 'FAIR'}
                            </span>
                          </div>
                          <div className="flex justify-between text-xs">
                            <span className="text-gray-400">Pick {pick.pick}</span>
                            <span className="text-gray-400">ADP {pick.adp?.toFixed(1) || 'N/A'}</span>
                            {adpDelta !== 0 && (
                              <span className={adpDelta > 0 ? 'text-red-300' : 'text-green-300'}>
                                {adpDelta > 0 ? '+' : ''}{adpDelta.toFixed(1)}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                    
                    {/* Week 17 Correlations */}
                    {guidanceData.weekSeventeenCorrelations && (
                      <>
                        <h5 className="text-xs font-medium text-orange-200 mt-3 mb-1">Championship Week</h5>
                        {guidanceData.weekSeventeenCorrelations.slice(0, 3).map((correlation, idx) => (
                          <div key={idx} className="p-2 bg-orange-900/20 rounded border border-orange-500/20">
                            <div className="flex justify-between items-center">
                              <span className="text-orange-300 font-medium text-xs">{correlation.matchup}</span>
                              <span className="text-orange-400 font-bold text-xs">{Math.round(correlation.fieldRate)}% field</span>
                            </div>
                            <div className="text-xs text-orange-200">
                              {correlation.players?.join(', ') || 'Game stack correlation'}
                            </div>
                          </div>
                        ))}
                      </>
                    )}
                  </div>
                ) : (
                  <div className="text-gray-400 text-xs">No picks to analyze yet</div>
                )}
              </TabsContent>

              <TabsContent value="strategy" className="space-y-2 mt-3">
                <h4 className="text-sm font-medium text-blue-100 border-b border-yellow-500/30 pb-1">Build Strategy Analysis</h4>
                <div className="space-y-2">
                  {/* Build Analysis */}
                  <div className="p-2 bg-slate-800/30 rounded space-y-1">
                    <div className="flex justify-between items-center">
                      <Badge variant="outline" className="text-xs border-blue-400/50 text-blue-100 bg-blue-900/30">
                        {buildAnalysis.strategy}
                      </Badge>
                      {guidanceData.buildUniqueness && (
                        <span className={`text-xs font-bold ${
                          guidanceData.buildUniqueness.isChalk ? 'text-red-400' : 'text-green-400'
                        }`}>
                          {guidanceData.buildUniqueness.isChalk ? 'CHALK' : 'UNIQUE'}
                        </span>
                      )}
                    </div>
                    {guidanceData.buildUniqueness && (
                      <div className="text-xs text-gray-400">
                        {Math.round(guidanceData.buildUniqueness.fieldPercentage)}% of field from position {draftPosition}
                      </div>
                    )}
                    {buildAnalysis.isRepeating && (
                      <div className="text-xs text-yellow-400 font-medium">⚠️ Repeating previous build</div>
                    )}
                  </div>

                  {/* Position Trends */}
                  {guidanceData.positionTrends && (
                    <>
                      <h5 className="text-xs font-medium text-yellow-200 mt-2 mb-1">Position {draftPosition} Trends</h5>
                      <div className="space-y-1">
                        {Object.entries(guidanceData.positionTrends)
                          .sort(([,a], [,b]) => b.percentage - a.percentage)
                          .slice(0, 4)
                          .map(([strategy, data]) => (
                            <div key={strategy} className="flex justify-between items-center p-1 bg-yellow-900/20 rounded">
                              <span className="text-yellow-300 text-xs">{strategy}</span>
                              <span className="text-yellow-400 text-xs font-bold">{Math.round(data.percentage)}%</span>
                            </div>
                          ))}
                      </div>
                    </>
                  )}

                  {/* Draft Analytics */}
                  {guidanceData.dataInsights && (
                    <>
                      <h5 className="text-xs font-medium text-blue-200 mt-2 mb-1">Draft Analytics</h5>
                      <div className="grid grid-cols-2 gap-2">
                        <div className="p-2 bg-slate-800/30 rounded text-center">
                          <div className="text-blue-200 text-xs">Avg Pick:</div>
                          <div className="text-blue-300 font-semibold">{guidanceData.dataInsights.avgDraftPosition || draftPosition}</div>
                        </div>
                        <div className="p-2 bg-slate-800/30 rounded text-center">
                          <div className="text-blue-200 text-xs">Game Stacks:</div>
                          <div className="text-blue-300 font-semibold">{guidanceData.dataInsights.gameStacksUsed || 0}</div>
                        </div>
                      </div>
                    </>
                  )}
                </div>

                {buildAnalysis.warning && (
                  <Alert className="bg-amber-900/30 border-amber-600/50 mt-2">
                    <AlertDescription className="text-xs text-amber-200">
                      {buildAnalysis.warning}
                    </AlertDescription>
                  </Alert>
                )}
              </TabsContent>
            </Tabs>
            
            {/* Build Strategy & Uniqueness */}
            <div className="space-y-2">
              <h4 className="text-sm font-medium text-blue-100 border-b border-blue-500/30 pb-1">Build Analysis</h4>
              <div className="p-2 bg-slate-800/30 rounded space-y-1">
                <div className="flex justify-between items-center">
                  <Badge variant="outline" className="text-xs border-blue-400/50 text-blue-100 bg-blue-900/30">
                    {buildAnalysis.strategy}
                  </Badge>
                  {guidanceData.buildUniqueness && (
                    <span className={`text-xs font-bold ${
                      guidanceData.buildUniqueness.isChalk ? 'text-red-400' : 'text-green-400'
                    }`}>
                      {guidanceData.buildUniqueness.isChalk ? 'CHALK' : 'UNIQUE'}
                    </span>
                  )}
                </div>
                {guidanceData.buildUniqueness && (
                  <div className="text-xs text-gray-400">
                    {Math.round(guidanceData.buildUniqueness.fieldPercentage)}% of field from position {draftPosition}
                  </div>
                )}
                {buildAnalysis.isRepeating && (
                  <div className="text-xs text-yellow-400 font-medium">⚠️ Repeating previous build</div>
                )}
              </div>
              {buildAnalysis.warning && (
                <Alert className="bg-amber-900/30 border-amber-600/50">
                  <AlertDescription className="text-xs text-amber-200">
                    {buildAnalysis.warning}
                  </AlertDescription>
                </Alert>
              )}
            </div>

            {/* Player Exposures with Field Comparison */}
            {guidanceData.playerExposures && Object.keys(guidanceData.playerExposures.user).length > 0 && (
              <div className="space-y-2">
                <h4 className="text-sm font-medium text-blue-100 border-b border-blue-500/30 pb-1">Exposure Analysis</h4>
                <div className="space-y-1.5">
                  {Object.entries(guidanceData.playerExposures.user)
                    .sort(([,a], [,b]) => b.exposureRate - a.exposureRate)
                    .slice(0, 4)
                    .map(([player, userExp]) => {
                      const userRate = userExp.exposureRate > 1 ? Math.round(userExp.exposureRate) : Math.round(userExp.exposureRate * 100);
                      const fieldExp = guidanceData.playerExposures.field?.[player];
                      const fieldRate = fieldExp ? (fieldExp.exposureRate > 1 ? Math.round(fieldExp.exposureRate) : Math.round(fieldExp.exposureRate * 100)) : 0;
                      
                      // Determine exposure type
                      let badge = "";
                      let badgeColor = "text-blue-300";
                      if (userRate > fieldRate * 2) {
                        badge = "OVEREXPOSED";
                        badgeColor = "text-red-400";
                      } else if (userRate > 0 && fieldRate === 0) {
                        badge = "UNIQUE";
                        badgeColor = "text-green-400";
                      } else if (userRate === 0 && fieldRate > 20) {
                        badge = "CONTRARIAN";
                        badgeColor = "text-purple-400";
                      } else if (userRate < fieldRate * 0.5) {
                        badge = "UNDEREXPOSED";
                        badgeColor = "text-yellow-400";
                      }

                      return (
                        <div key={player} className="p-2 bg-slate-800/30 rounded space-y-1">
                          <div className="flex justify-between items-center">
                            <span className="text-blue-200 truncate font-medium text-xs">{player}</span>
                            {badge && <span className={`text-xs font-bold ${badgeColor}`}>{badge}</span>}
                          </div>
                          <div className="flex justify-between text-xs">
                            <span className="text-blue-300">You: {userRate}%</span>
                            <span className="text-gray-400">Field: {fieldRate}%</span>
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>
            )}

            {/* Stack Exposures */}
            {guidanceData.stackExposures && Object.keys(guidanceData.stackExposures.user).length > 0 && (
              <div className="space-y-2">
                <h4 className="text-sm font-medium text-blue-100 border-b border-blue-500/30 pb-1">Team Stacks</h4>
                <div className="space-y-1.5">
                  {Object.entries(guidanceData.stackExposures.user)
                    .sort(([,a], [,b]) => b.exposureRate - a.exposureRate)
                    .slice(0, 3)
                    .map(([team, stack]) => {
                      const displayRate = stack.exposureRate > 1 
                        ? Math.round(stack.exposureRate) 
                        : Math.round(stack.exposureRate * 100);
                      return (
                        <div key={team} className="flex justify-between items-center p-2 bg-slate-800/30 rounded">
                          <span className="text-blue-200 font-bold">{team}</span>
                          <span className="text-blue-300 font-semibold">{displayRate}%</span>
                        </div>
                      );
                    })}
                </div>
              </div>
            )}

            {/* Contrarian Targets */}
            {guidanceData.contrarianTargets && guidanceData.contrarianTargets.players.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-sm font-medium text-blue-100 border-b border-green-500/30 pb-1">Contrarian Targets</h4>
                <div className="text-xs text-green-300 mb-2 italic">Low field ownership opportunities</div>
                <div className="space-y-1.5">
                  {guidanceData.contrarianTargets.players.slice(0, 4).map((player, idx) => {
                    const fieldRate = player.fieldRate > 1 
                      ? Math.round(player.fieldRate) 
                      : Math.round(player.fieldRate * 100);
                    return (
                      <div key={idx} className="flex justify-between items-center p-2 bg-green-900/20 rounded border border-green-500/20">
                        <span className="text-green-300 font-medium">{player.player}</span>
                        <span className="text-green-400 font-semibold">{fieldRate}% field</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Contrarian Stacks */}
            {guidanceData.contrarianTargets && guidanceData.contrarianTargets.stacks.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-sm font-medium text-blue-100 border-b border-green-500/30 pb-1">Rare Stacks</h4>
                <div className="space-y-1.5">
                  {guidanceData.contrarianTargets.stacks.slice(0, 3).map((stack, idx) => {
                    const fieldRate = stack.fieldRate > 1 
                      ? Math.round(stack.fieldRate) 
                      : Math.round(stack.fieldRate * 100);
                    return (
                      <div key={idx} className="flex justify-between items-center p-2 bg-green-900/20 rounded border border-green-500/20">
                        <span className="text-green-300 font-bold">{stack.team}</span>
                        <span className="text-green-400 font-semibold">{fieldRate}% field</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ADP Value Analysis */}
            {currentPicks && currentPicks.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-sm font-medium text-blue-100 border-b border-purple-500/30 pb-1">Value Analysis</h4>
                <div className="space-y-1.5">
                  {currentPicks.slice(-3).map((pick, idx) => {
                    const adpDelta = pick.adp ? (pick.pick - pick.adp) : 0;
                    const isValue = adpDelta < -10;
                    const isReach = adpDelta > 15;
                    
                    return (
                      <div key={idx} className="p-2 bg-slate-800/30 rounded">
                        <div className="flex justify-between items-center">
                          <span className="text-blue-200 text-xs font-medium">{pick.playerName}</span>
                          <span className={`text-xs font-bold ${
                            isValue ? 'text-green-400' : isReach ? 'text-red-400' : 'text-gray-400'
                          }`}>
                            {isValue ? 'VALUE' : isReach ? 'REACH' : 'FAIR'}
                          </span>
                        </div>
                        <div className="flex justify-between text-xs">
                          <span className="text-gray-400">Pick {pick.pick}</span>
                          <span className="text-gray-400">ADP {pick.adp?.toFixed(1) || 'N/A'}</span>
                          {adpDelta !== 0 && (
                            <span className={adpDelta > 0 ? 'text-red-300' : 'text-green-300'}>
                              {adpDelta > 0 ? '+' : ''}{adpDelta.toFixed(1)}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Week 17 & Correlations */}
            {guidanceData.weekSeventeenCorrelations && (
              <div className="space-y-2">
                <h4 className="text-sm font-medium text-blue-100 border-b border-orange-500/30 pb-1">Championship Week</h4>
                <div className="space-y-1.5">
                  {guidanceData.weekSeventeenCorrelations.slice(0, 2).map((correlation, idx) => (
                    <div key={idx} className="p-2 bg-orange-900/20 rounded border border-orange-500/20">
                      <div className="flex justify-between items-center">
                        <span className="text-orange-300 font-medium text-xs">{correlation.matchup}</span>
                        <span className="text-orange-400 font-bold text-xs">{Math.round(correlation.fieldRate)}% field</span>
                      </div>
                      <div className="text-xs text-orange-200">
                        {correlation.players?.join(', ') || 'Game stack'}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Data Insights */}
            {guidanceData.dataInsights && (
              <div className="space-y-2">
                <h4 className="text-sm font-medium text-blue-100 border-b border-blue-500/30 pb-1">Draft Analytics</h4>
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-2 bg-slate-800/30 rounded text-center">
                    <div className="text-blue-200 text-xs">Most Common Pos:</div>
                    <div className="text-blue-300 font-semibold">Pick {guidanceData.dataInsights.mostCommonPosition}</div>
                  </div>
                  <div className="p-2 bg-slate-800/30 rounded text-center">
                    <div className="text-blue-200 text-xs">Game Stacks:</div>
                    <div className="text-blue-300 font-semibold">{guidanceData.dataInsights.gameStacksUsed || 0}</div>
                  </div>
                </div>
              </div>
            )}

            {/* Fallback when no detailed data */}
            {(!guidanceData.contrarianTargets || guidanceData.contrarianTargets.players.length === 0) && 
             contrarianTargets.players.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-sm font-medium text-blue-100">Contrarian Targets</h4>
                <div className="flex flex-wrap gap-1">
                  {contrarianTargets.players.slice(0, 3).map((player, idx) => (
                    <Badge key={idx} variant="secondary" className="text-xs">
                      {player}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        )}
      </Card>
    </div>
  );
}