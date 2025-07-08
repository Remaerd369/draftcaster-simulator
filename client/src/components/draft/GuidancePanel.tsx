import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Info, TrendingUp, AlertTriangle, Sparkles, Target } from "lucide-react";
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
}

export default function GuidancePanel({
  guidanceData,
  currentPicks,
  draftPosition,
  analyzeCurrentBuild,
  getContrarianTargets
}: GuidancePanelProps) {
  if (!guidanceData) return null;

  const buildAnalysis = analyzeCurrentBuild(currentPicks);
  const positionHistory = guidanceData.draftPositionHistory[draftPosition];
  const contrarianTargets = getContrarianTargets('ALL');
  
  // Calculate current round and pick for dynamic recommendations
  const currentRound = Math.ceil((currentPicks.length + 1) / 12);
  const nextPickNumber = currentPicks.length + 1;

  return (
    <div className="fixed top-20 right-4 w-80 max-h-[calc(100vh-6rem)] overflow-y-auto z-50">
      <Card className="bg-gradient-to-br from-slate-900/98 to-slate-800/98 border-slate-600 shadow-2xl backdrop-blur-md">
        <CardHeader className="pb-4 sticky top-0 bg-gradient-to-br from-slate-900/98 to-slate-800/98 z-10">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Sparkles className="h-5 w-5 text-yellow-400 animate-pulse" />
            Premium Draft Guidance
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
        {/* Current Pick Context */}
        <div className="bg-slate-800/50 rounded-lg p-3">
          <div className="text-sm font-medium text-yellow-400 mb-1">Round {currentRound} • Pick {nextPickNumber}</div>
          <div className="text-xs text-muted-foreground">
            {currentRound <= 3 ? "Foundation Building" : 
             currentRound <= 8 ? "Core Construction" :
             currentRound <= 14 ? "Depth & Upside" :
             "Lottery Tickets"}
          </div>
        </div>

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

        {/* Current Build Analysis */}
        {currentPicks.length >= 3 && (
          <div className="space-y-2">
            <h4 className="text-sm font-medium">Current Build</h4>
            <div className="flex items-center gap-2">
              <Badge variant={buildAnalysis.isRepeating ? "destructive" : "secondary"}>
                {buildAnalysis.strategy}
              </Badge>
              {buildAnalysis.isRepeating && (
                <span className="text-xs text-red-400">Repeating</span>
              )}
            </div>
            {buildAnalysis.warning && (
              <p className="text-xs text-yellow-400">{buildAnalysis.warning}</p>
            )}
          </div>
        )}

        {/* Top Recommendations */}
        {guidanceData.topRecommendations && guidanceData.topRecommendations.length > 0 && (
          <div className="space-y-2">
            <h4 className="text-sm font-semibold flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-yellow-400" />
              Premium Recommendations
            </h4>
            <div className="bg-slate-800/50 rounded-lg p-3 space-y-2">
              {guidanceData.topRecommendations.slice(0, 3).map((rec, idx) => (
                <div key={idx} className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="text-sm font-medium text-white">{rec.player}</div>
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
              ))}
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
            <div className="bg-slate-800/50 rounded-lg p-3">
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
          <div className="bg-slate-800/50 rounded-lg p-3">
            {contrarianTargets.players.length > 0 && (
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">Low-Owned Players:</p>
                <div className="flex flex-wrap gap-1">
                  {contrarianTargets.players.slice(0, 5).map(player => (
                    <Badge key={player} variant="outline" className="text-xs border-green-600/50 text-green-400">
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
                    <Badge key={team} variant="outline" className="text-xs border-green-600/50 text-green-400">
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
    </Card>
    </div>
  );
}