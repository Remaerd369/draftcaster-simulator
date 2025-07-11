import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { getPositionColor } from "@/lib/draft-utils";
import type { DraftState } from "@/types/draft";

interface DraftBoardProps {
  draftState: DraftState;
  totalPicks: number;
  currentPickTeam: number;
  getSnakeTeamIndex: (pickNumber: number, teams?: number) => number;
}

export default function DraftBoard({
  draftState,
  totalPicks,
  currentPickTeam,
  getSnakeTeamIndex
}: DraftBoardProps) {
  return (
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
            <div className="grid grid-cols-12 border-b bg-gradient-to-r from-gray-800/50 to-gray-900/50">
              {draftState.teams.map((team) => {
                const teamPicks = (team.picks || []).length;
                const isCurrentPick = team.id === currentPickTeam && totalPicks < 240;
                const positionCounts = {
                  QB: (team.picks || []).filter((p: any) => p.position === 'QB').length,
                  RB: (team.picks || []).filter((p: any) => p.position === 'RB').length,
                  WR: (team.picks || []).filter((p: any) => p.position === 'WR').length,
                  TE: (team.picks || []).filter((p: any) => p.position === 'TE').length,
                };

                return (
                  <div
                    key={team.id}
                    className={`p-1 sm:p-2 text-center relative border-r border-gray-700 ${
                      isCurrentPick ? 'bg-gradient-to-b from-primary/20 to-primary/5 animate-pulse' : ''
                    } ${team.isUser ? 'bg-gradient-to-b from-blue-500/10 to-transparent' : ''}`}
                  >
                    <div className="text-[10px] sm:text-xs font-semibold truncate">
                      {team.name}
                    </div>
                    <div className="flex gap-0.5 justify-center mt-0.5">
                      {positionCounts.QB > 0 && (
                        <Badge variant="outline" className="text-[8px] px-1 py-0 bg-green-500/20 text-green-400 border-green-500/30">
                          {positionCounts.QB}QB
                        </Badge>
                      )}
                      {positionCounts.RB > 0 && (
                        <Badge variant="outline" className="text-[8px] px-1 py-0 bg-red-500/20 text-red-400 border-red-500/30">
                          {positionCounts.RB}RB
                        </Badge>
                      )}
                      {positionCounts.WR > 0 && (
                        <Badge variant="outline" className="text-[8px] px-1 py-0 bg-yellow-500/20 text-yellow-400 border-yellow-500/30">
                          {positionCounts.WR}WR
                        </Badge>
                      )}
                      {positionCounts.TE > 0 && (
                        <Badge variant="outline" className="text-[8px] px-1 py-0 bg-blue-500/20 text-blue-400 border-blue-500/30">
                          {positionCounts.TE}TE
                        </Badge>
                      )}
                    </div>
                    {draftState.timeRemaining && isCurrentPick && (
                      <div className="absolute -bottom-6 left-1/2 transform -translate-x-1/2 bg-primary text-primary-foreground text-xs px-2 py-1 rounded-full animate-bounce">
                        {draftState.timeRemaining}s
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Draft Grid */}
            <div className="max-h-[400px] lg:max-h-[500px] overflow-y-auto">
              {Array.from({ length: 20 }, (_, round) => (
                <div key={round} className="grid grid-cols-12 border-b border-gray-800 hover:bg-gray-800/20">
                  {Array.from({ length: 12 }, (_, col) => {
                    const pickNumber = round * 12 + col + 1;
                    const teamIndex = getSnakeTeamIndex(pickNumber, 12);
                    const team = draftState.teams[teamIndex - 1];
                    const pick = draftState.allPicks?.find((p: any) => p.pick === pickNumber);
                    const isCurrentPick = pickNumber === totalPicks + 1 && totalPicks < 240;

                    return (
                      <div
                        key={col}
                        className={`p-1 sm:p-2 text-center border-r border-gray-700 relative group transition-all ${
                          isCurrentPick ? 'bg-primary/10 ring-2 ring-primary ring-inset animate-pulse' : ''
                        } ${team?.isUser && pick ? 'bg-blue-500/5' : ''} 
                          hover:bg-gray-700/30 min-h-[40px] sm:min-h-[50px]`}
                      >
                        {isCurrentPick && totalPicks < 240 && (
                          <div className="absolute inset-0 bg-gradient-to-b from-primary/20 to-transparent pointer-events-none" />
                        )}
                        {pick ? (
                          <div className="space-y-0.5">
                            <div className={`text-[10px] sm:text-xs font-medium truncate px-1 py-0.5 rounded ${
                              getPositionColor(pick.position)
                            }`}>
                              {pick.playerName?.split(' ').pop()}
                            </div>
                            <div className="text-[8px] text-gray-500">
                              {round + 1}.{col + 1}
                            </div>
                          </div>
                        ) : (
                          <div className="text-[8px] sm:text-xs text-gray-600">
                            {round + 1}.{col + 1}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}