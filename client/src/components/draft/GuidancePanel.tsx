import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Info, TrendingUp, AlertTriangle, Sparkles } from "lucide-react";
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

  return (
    <Card className="bg-gradient-to-br from-slate-900/95 to-slate-800/95 border-slate-700">
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center gap-2 text-lg">
          <Sparkles className="h-5 w-5 text-yellow-400" />
          Draft Guidance
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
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

        {/* Contrarian Opportunities */}
        <div className="space-y-2">
          <h4 className="text-sm font-medium flex items-center gap-1">
            <TrendingUp className="h-4 w-4 text-green-400" />
            Contrarian Targets
          </h4>
          
          {contrarianTargets.players.length > 0 && (
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground">Players:</p>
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
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground">Stacks:</p>
              <div className="flex flex-wrap gap-1">
                {contrarianTargets.stacks.map(team => (
                  <Badge key={team} variant="outline" className="text-xs border-green-600/50 text-green-400">
                    {team}
                  </Badge>
                ))}
              </div>
            </div>
          )}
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
  );
}