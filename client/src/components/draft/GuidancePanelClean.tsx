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
  currentPicks = [],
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
  const guidedFlag = localStorage.getItem('draftcaster_guided_draft');
  
  // Only show guidance panel if BOTH token AND guided flag exist
  if (!hasToken || guidedFlag !== 'true') {
    return null; // No token or not in guided mode = no guidance panel at all
  }
  
  // Safety check: return null if guidanceData exists but is not in expected format
  if (guidanceData && typeof guidanceData !== 'object') {
    console.log('⚠️ Guidance data format invalid - returning null to prevent UI interference');
    return null;
  }
  
  // Additional safety checks for critical data structures
  if (guidanceData?.playerExposures && !guidanceData.playerExposures.user) {
    console.log('⚠️ Guidance data missing user exposures - returning null to prevent UI interference');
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
                  {guidanceError || "Your DraftCaster token has expired. Please get a new token from DraftCaster.com"}
                </AlertDescription>
              </Alert>
              <div className="text-xs text-slate-400 bg-slate-800/50 p-3 rounded-md">
                <p className="font-medium mb-1">To get a new token:</p>
                <ol className="list-decimal list-inside space-y-1 text-xs">
                  <li>Visit DraftCaster.com dashboard</li>
                  <li>Generate a new auth token</li>
                  <li>Add ?token=YOUR_TOKEN&guided=true to the URL</li>
                </ol>
              </div>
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

  // Safely get build analysis and contrarian targets with fallbacks
  const buildAnalysis = analyzeCurrentBuild ? analyzeCurrentBuild(currentPicks || []) : { strategy: 'Standard', isRepeating: false };
  const contrarianTargets = getContrarianTargets ? getContrarianTargets('ALL') : { players: [], stacks: [] };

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

            {/* Advanced Tabbed Interface */}
            <Tabs defaultValue="exposure" className="w-full">
              <TabsList className="grid w-full grid-cols-6 bg-slate-800/50 h-8 text-[10px]">
                <TabsTrigger value="exposure" className="text-[10px] py-1 px-1">Exposure</TabsTrigger>
                <TabsTrigger value="build" className="text-[10px] py-1 px-1">Build</TabsTrigger>
                <TabsTrigger value="week17" className="text-[10px] py-1 px-1">Week17</TabsTrigger>
                <TabsTrigger value="value" className="text-[10px] py-1 px-1">Value</TabsTrigger>
                <TabsTrigger value="contrarian" className="text-[10px] py-1 px-1">Field</TabsTrigger>
                <TabsTrigger value="limits" className="text-[10px] py-1 px-1">Limits</TabsTrigger>
              </TabsList>

              <TabsContent value="exposure" className="space-y-2 mt-3">
                <h4 className="text-sm font-medium text-blue-100 border-b border-blue-500/30 pb-1">Player Exposure Analysis</h4>
                {guidanceData.playerExposures && guidanceData.playerExposures.user && Object.keys(guidanceData.playerExposures.user).length > 0 ? (
                  <div className="space-y-1">
                    {Object.entries(guidanceData.playerExposures.user)
                      .filter(([player, userExp]) => userExp && typeof userExp === 'object' && typeof userExp.exposureRate === 'number')
                      .sort(([,a], [,b]) => (b?.exposureRate || 0) - (a?.exposureRate || 0))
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

              <TabsContent value="build" className="space-y-2 mt-3">
                <h4 className="text-sm font-medium text-blue-100 border-b border-green-500/30 pb-1">Build/Strategy Uniqueness</h4>
                <div className="space-y-2">
                  {/* Build Uniqueness Score */}
                  <div className="p-2 bg-slate-800/30 rounded space-y-1">
                    <div className="flex justify-between items-center">
                      <span className="text-blue-200 text-xs">Uniqueness Score</span>
                      {guidanceData.buildUniqueness ? (
                        <span className={`text-xs font-bold ${
                          guidanceData.buildUniqueness.isChalk ? 'text-red-400' : 'text-green-400'
                        }`}>
                          {Math.round(guidanceData.buildUniqueness.uniquenessScore || 0)}%
                        </span>
                      ) : (
                        <span className="text-gray-400 text-xs">N/A</span>
                      )}
                    </div>
                    {guidanceData.buildUniqueness && (
                      <div className="text-xs text-gray-400">
                        {guidanceData.buildUniqueness.isChalk ? 'Common build' : 'Unique from field'} • {Math.round(guidanceData.buildUniqueness.fieldPercentage)}% similarity
                      </div>
                    )}
                  </div>

                  {/* Strategy Type */}
                  <div className="p-2 bg-slate-800/30 rounded">
                    <div className="flex justify-between items-center">
                      <Badge variant="outline" className="text-xs border-blue-400/50 text-blue-100 bg-blue-900/30">
                        {buildAnalysis.strategy}
                      </Badge>
                      {buildAnalysis.isRepeating && (
                        <span className="text-xs text-yellow-400">REPEAT</span>
                      )}
                    </div>
                  </div>

                  {/* Position Trends for Draft Slot */}
                  {guidanceData.positionTrends && (
                    <>
                      <h5 className="text-xs font-medium text-green-200 mt-2 mb-1">Position {draftPosition} Trends</h5>
                      <div className="space-y-1">
                        {Object.entries(guidanceData.positionTrends)
                          .sort(([,a], [,b]) => b.percentage - a.percentage)
                          .slice(0, 3)
                          .map(([strategy, data]) => (
                            <div key={strategy} className="flex justify-between items-center p-1 bg-green-900/20 rounded">
                              <span className="text-green-300 text-xs">{strategy}</span>
                              <div className="flex items-center gap-2">
                                <div className="w-8 bg-gray-700 rounded-full h-1.5">
                                  <div className="bg-green-400 h-1.5 rounded-full" style={{width: `${Math.min(data.percentage, 100)}%`}}></div>
                                </div>
                                <span className="text-green-400 text-xs font-bold">{Math.round(data.percentage)}%</span>
                              </div>
                            </div>
                          ))}
                      </div>
                    </>
                  )}
                </div>
              </TabsContent>

              <TabsContent value="week17" className="space-y-2 mt-3">
                <h4 className="text-sm font-medium text-blue-100 border-b border-orange-500/30 pb-1">Week 17/Playoff Correlations</h4>
                {guidanceData.weekSeventeenCorrelations && guidanceData.weekSeventeenCorrelations.length > 0 ? (
                  <div className="space-y-1">
                    {guidanceData.weekSeventeenCorrelations.slice(0, 4).map((correlation, idx) => (
                      <div key={idx} className="p-2 bg-orange-900/20 rounded border border-orange-500/20">
                        <div className="flex justify-between items-center">
                          <span className="text-orange-300 font-medium text-xs">{correlation.matchup}</span>
                          <span className="text-orange-400 font-bold text-xs">{Math.round(correlation.fieldRate)}% field</span>
                        </div>
                        <div className="flex justify-between text-xs">
                          <span className="text-orange-200">{correlation.players?.join(', ') || 'Game stack'}</span>
                          <span className={`font-bold ${
                            correlation.fieldRate < 5 ? 'text-green-400' : correlation.fieldRate > 20 ? 'text-red-400' : 'text-yellow-400'
                          }`}>
                            {correlation.fieldRate < 5 ? 'LEVERAGE' : correlation.fieldRate > 20 ? 'CHALKY' : 'POPULAR'}
                          </span>
                        </div>
                      </div>
                    ))}
                    
                    {/* Championship Week Analysis */}
                    <div className="mt-2 p-2 bg-slate-800/30 rounded">
                      <div className="text-xs text-orange-200">Championship Week Strategy</div>
                      <div className="text-xs text-gray-400 mt-1">
                        Week 17 game correlations with playoff implications. Low field ownership = leverage opportunity.
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="text-gray-400 text-xs">No Week 17 correlations detected yet</div>
                    <div className="p-2 bg-slate-800/30 rounded">
                      <div className="text-xs text-orange-200">Key Matchups to Target</div>
                      <div className="text-xs text-gray-400 mt-1 space-y-1">
                        <div>• WAS vs DAL</div>
                        <div>• MIN vs DET</div>
                        <div>• KC vs DEN</div>
                        <div>• Game stack correlations provide leverage</div>
                      </div>
                    </div>
                  </div>
                )}
              </TabsContent>

              <TabsContent value="value" className="space-y-2 mt-3">
                <h4 className="text-sm font-medium text-blue-100 border-b border-purple-500/30 pb-1">Value & ADP Leverage</h4>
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

                    {/* ADP Leverage Summary */}
                    <div className="mt-2 p-2 bg-purple-900/20 rounded border border-purple-500/20">
                      <div className="text-xs text-purple-200 font-medium">Value Summary</div>
                      <div className="grid grid-cols-3 gap-2 mt-1">
                        <div className="text-center">
                          <div className="text-green-400 text-xs font-bold">
                            {currentPicks.filter(pick => pick.adp && (pick.pick - pick.adp) < -10).length}
                          </div>
                          <div className="text-green-300 text-[10px]">Values</div>
                        </div>
                        <div className="text-center">
                          <div className="text-gray-400 text-xs font-bold">
                            {currentPicks.filter(pick => pick.adp && Math.abs(pick.pick - pick.adp) <= 15).length}
                          </div>
                          <div className="text-gray-300 text-[10px]">Fair</div>
                        </div>
                        <div className="text-center">
                          <div className="text-red-400 text-xs font-bold">
                            {currentPicks.filter(pick => pick.adp && (pick.pick - pick.adp) > 15).length}
                          </div>
                          <div className="text-red-300 text-[10px]">Reaches</div>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-gray-400 text-xs">No picks to analyze yet</div>
                )}
              </TabsContent>

              <TabsContent value="contrarian" className="space-y-2 mt-3">
                <h4 className="text-sm font-medium text-blue-100 border-b border-purple-500/30 pb-1">Contrarian/Field Opportunities</h4>
                <div className="space-y-1">
                  {/* Contrarian Players */}
                  {contrarianTargets.players && contrarianTargets.players.length > 0 ? (
                    <>
                      <h5 className="text-xs font-medium text-purple-200 mt-1 mb-1">Low Ownership Targets</h5>
                      {contrarianTargets.players.slice(0, 4).map((player, idx) => (
                        <div key={idx} className="p-2 bg-purple-900/20 rounded border border-purple-500/20">
                          <div className="flex justify-between items-center">
                            <span className="text-purple-300 font-medium text-xs">{player}</span>
                            <span className="text-purple-400 font-bold text-xs">CONTRARIAN</span>
                          </div>
                          <div className="text-xs text-purple-200">Low field ownership opportunity</div>
                        </div>
                      ))}
                    </>
                  ) : null}

                  {/* Field Opportunity Analysis */}
                  {guidanceData.fieldOpportunities && (
                    <>
                      <h5 className="text-xs font-medium text-green-200 mt-2 mb-1">Field Leverage</h5>
                      {guidanceData.fieldOpportunities.slice(0, 3).map((opp, idx) => (
                        <div key={idx} className="p-2 bg-green-900/20 rounded border border-green-500/20">
                          <div className="flex justify-between items-center">
                            <span className="text-green-300 font-medium text-xs">{opp.player}</span>
                            <span className="text-green-400 font-bold text-xs">{Math.round(opp.fieldRate)}% field</span>
                          </div>
                          <div className="text-xs text-green-200">{opp.leverageType || 'Leverage opportunity'}</div>
                        </div>
                      ))}
                    </>
                  )}

                  {/* Contrarian Stacks */}
                  {contrarianTargets.stacks && contrarianTargets.stacks.length > 0 && (
                    <>
                      <h5 className="text-xs font-medium text-purple-200 mt-2 mb-1">Rare Stack Combos</h5>
                      {contrarianTargets.stacks.slice(0, 3).map((stack, idx) => (
                        <div key={idx} className="p-2 bg-purple-900/20 rounded border border-purple-500/20">
                          <div className="text-xs text-purple-300">{stack}</div>
                          <div className="text-xs text-purple-200">Unique stack correlation</div>
                        </div>
                      ))}
                    </>
                  )}

                  {(!contrarianTargets.players?.length && !guidanceData.fieldOpportunities?.length && !contrarianTargets.stacks?.length) && (
                    <div className="p-2 bg-slate-800/30 rounded">
                      <div className="text-xs text-gray-400">Building field analysis...</div>
                      <div className="text-xs text-purple-200 mt-1">Contrarian opportunities will appear as data builds</div>
                    </div>
                  )}
                </div>
              </TabsContent>

              <TabsContent value="limits" className="space-y-2 mt-3">
                <h4 className="text-sm font-medium text-blue-100 border-b border-red-500/30 pb-1">Exposure Limits</h4>
                <div className="space-y-2">
                  {/* Exposure Warnings */}
                  {guidanceData.exposureLimits ? (
                    <div className="space-y-1">
                      {Object.entries(guidanceData.exposureLimits)
                        .filter(([, data]) => data.currentExposure > 60)
                        .map(([category, data]) => (
                          <div key={category} className="p-2 bg-red-900/20 rounded border border-red-500/20">
                            <div className="flex justify-between items-center">
                              <span className="text-red-300 font-medium text-xs">{category}</span>
                              <span className="text-red-400 font-bold text-xs">{Math.round(data.currentExposure)}%</span>
                            </div>
                            <div className="w-full bg-gray-700 rounded-full h-1.5 mt-1">
                              <div 
                                className={`h-1.5 rounded-full ${
                                  data.currentExposure > 80 ? 'bg-red-500' : 
                                  data.currentExposure > 60 ? 'bg-yellow-500' : 'bg-green-500'
                                }`} 
                                style={{width: `${Math.min(data.currentExposure, 100)}%`}}
                              ></div>
                            </div>
                            <div className="text-xs text-red-200 mt-1">
                              {data.currentExposure > 80 ? 'OVEREXPOSED' : 'HIGH EXPOSURE'} • Consider diversification
                            </div>
                          </div>
                        ))}
                    </div>
                  ) : (
                    <div className="p-2 bg-slate-800/30 rounded">
                      <div className="text-xs text-gray-400">No exposure warnings yet</div>
                    </div>
                  )}

                  {/* Position Distribution */}
                  <div className="p-2 bg-slate-800/30 rounded">
                    <div className="text-xs text-blue-200 font-medium mb-2">Position Distribution</div>
                    {currentPicks && currentPicks.length > 0 ? (
                      <div className="grid grid-cols-4 gap-2">
                        {['QB', 'RB', 'WR', 'TE'].map(pos => {
                          const count = currentPicks.filter(pick => pick.position === pos).length;
                          const percentage = currentPicks.length > 0 ? (count / currentPicks.length) * 100 : 0;
                          return (
                            <div key={pos} className="text-center">
                              <div className="text-blue-300 text-xs font-bold">{count}</div>
                              <div className="text-blue-200 text-[10px]">{pos}</div>
                              <div className="text-gray-400 text-[10px]">{Math.round(percentage)}%</div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="text-xs text-gray-400">No picks yet</div>
                    )}
                  </div>

                  {/* Draft Pace Warning */}
                  {currentPicks && currentPicks.length > 0 && (
                    <div className="p-2 bg-slate-800/30 rounded">
                      <div className="text-xs text-blue-200 font-medium">Draft Progress</div>
                      <div className="flex justify-between text-xs mt-1">
                        <span className="text-gray-400">Picks: {currentPicks.length}/15</span>
                        <span className={`font-bold ${
                          currentPicks.length < 5 ? 'text-green-400' : 
                          currentPicks.length < 10 ? 'text-yellow-400' : 'text-red-400'
                        }`}>
                          {currentPicks.length < 5 ? 'EARLY' : 
                           currentPicks.length < 10 ? 'MID' : 'LATE'}
                        </span>
                      </div>
                      <div className="w-full bg-gray-700 rounded-full h-1.5 mt-1">
                        <div className="bg-blue-400 h-1.5 rounded-full" style={{width: `${(currentPicks.length / 15) * 100}%`}}></div>
                      </div>
                    </div>
                  )}
                </div>
              </TabsContent>
            </Tabs>

            {/* Error State */}
            {guidanceError && (
              <Alert className="bg-red-900/30 border-red-600/50">
                <AlertDescription className="text-xs text-red-200">
                  {guidanceError}
                </AlertDescription>
              </Alert>
            )}
          </CardContent>
        )}
      </Card>
    </div>
  );
}
