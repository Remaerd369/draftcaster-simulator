import { useState, useEffect, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Pause, Lightbulb, CheckCircle, Info, Play } from "lucide-react";
import PlayerPool from "./player-pool";
import { DraftGuide } from "./draft-guide";
import { useDraft } from "@/hooks/use-draft";
import { useWebSocket } from "@/hooks/use-websocket";
import type { DraftPick } from "@shared/schema";

export default function DraftBoard() {
  const { draftState, currentRoom, roomKey } = useDraft();
  const { sendMessage } = useWebSocket();
  const [isDraftPaused, setIsDraftPaused] = useState(false);
  const [isGuideExpanded, setIsGuideExpanded] = useState(false);

  console.log('🎯 DraftBoard render - picks:', currentRoom?.picks?.length || 0, 'team:', currentRoom?.currentTeam, 'key:', roomKey);
  console.log('🎯 DraftBoard - picks array:', currentRoom?.picks);
  
  // Force re-render by using roomKey in a useEffect or useMemo
  const memoizedPicks = useMemo(() => {
    const picks = currentRoom?.picks || [];
    console.log('🎯 Memoized picks updated - length:', picks.length);
    return picks;
  }, [currentRoom?.picks, roomKey, currentRoom?._updateKey]);

  const handlePauseDraft = () => {
    setIsDraftPaused(!isDraftPaused);
    // In a real implementation, this would pause the timer
  };

  const handleStartDraft = () => {
    if (!currentRoom) return;
    
    sendMessage({
      type: 'start_draft',
      roomCode: currentRoom.roomCode,
      userId: draftState.userId,
    });
  };

  const getGradeClass = (grade: string) => {
    if (grade.startsWith('A')) return 'grade-a';
    if (grade.startsWith('B')) return 'grade-b';
    if (grade.startsWith('C')) return 'grade-c';
    return 'grade-d';
  };

  const getTimerClass = () => {
    if (!currentRoom) return '';
    return currentRoom.timeRemaining <= 10 ? 'timer-critical' : '';
  };

  const renderDraftSlot = (team: number, round: number) => {
    if (!currentRoom) return null;
    
    // Use memoized picks to ensure React detects changes
    const pick = memoizedPicks.find(p => p.team === team && p.round === round);
    const isCurrentPick = currentRoom.currentTeam === team && currentRoom.currentRound === round;
    const isUserTeam = team === draftState.userPosition;
    
    let slotClass = "draft-slot w-24 h-16 border-2 rounded-lg flex flex-col items-center justify-center text-xs cursor-pointer transition-all";
    
    if (pick) {
      slotClass += isUserTeam ? " user-pick" : " drafted";
    } else if (isCurrentPick) {
      slotClass += " on-clock";
    } else {
      slotClass += " available";
    }

    return (
      <div key={`${team}-${round}`} className={slotClass}>
        {pick ? (
          <>
            <div className="font-medium">{pick.playerName}</div>
            <div>{pick.position}-{pick.playerTeam}</div>
          </>
        ) : isCurrentPick ? (
          <>
            <div className="font-medium">ON CLOCK</div>
            <div>{currentRoom.timeRemaining}s</div>
          </>
        ) : (
          <div className="text-gray-400">Available</div>
        )}
      </div>
    );
  };

  const renderDraftBoard = () => {
    if (!currentRoom) return null;

    return (
      <div className="overflow-x-auto">
        <table className="min-w-full">
          <thead className="bg-muted">
            <tr>
              <th className="px-3 py-2 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                Round
              </th>
              {Array.from({ length: 12 }, (_, i) => (
                <th key={i + 1} className="px-3 py-2 text-center text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Team {i + 1}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="bg-background divide-y divide-border">
            {Array.from({ length: 20 }, (_, round) => (
              <tr key={round + 1} className="hover:bg-muted/50">
                <td className="px-3 py-2 whitespace-nowrap text-sm font-medium bg-muted">
                  {round + 1}
                </td>
                {Array.from({ length: 12 }, (_, team) => {
                  // Snake draft order
                  const actualTeam = (round + 1) % 2 === 1 ? team + 1 : 12 - team;
                  return (
                    <td key={actualTeam} className="px-2 py-2 text-center">
                      {renderDraftSlot(actualTeam, round + 1)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Draft Status Bar */}
      <Card className="mb-6">
        <CardContent className="p-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center space-x-6">
              <div className="text-center">
                <div className="text-2xl font-bold text-primary">
                  {currentRoom?.currentRound || 1}
                </div>
                <div className="text-xs text-muted-foreground">Round</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-secondary">
                  {currentRoom?.currentPick || 1}
                </div>
                <div className="text-xs text-muted-foreground">Pick</div>
              </div>
              <div className="text-center">
                <div className={`text-2xl font-bold text-accent ${getTimerClass()}`}>
                  {currentRoom?.timeRemaining || 30}
                </div>
                <div className="text-xs text-muted-foreground">Seconds</div>
              </div>
              <div className="text-center">
                <div className="text-lg font-semibold">
                  Team {currentRoom?.currentTeam || 1}
                </div>
                <div className="text-xs text-muted-foreground">On the Clock</div>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <div className="text-center">
                <div className={`text-lg font-bold ${getGradeClass(draftState.strategyGrade)}`}>
                  {draftState.strategyGrade}
                </div>
                <div className="text-xs text-muted-foreground">Strategy Grade</div>
              </div>
              {currentRoom?.status === "waiting" ? (
                <Button 
                  variant="default" 
                  size="sm"
                  onClick={handleStartDraft}
                >
                  <Play className="w-4 h-4 mr-2" />
                  Start Draft
                </Button>
              ) : (
                <Button 
                  variant="destructive" 
                  size="sm"
                  onClick={handlePauseDraft}
                >
                  <Pause className="w-4 h-4 mr-2" />
                  {isDraftPaused ? 'Resume' : 'Pause'} Draft
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid lg:grid-cols-4 gap-6">
        {/* Player Pool Sidebar */}
        <div className="lg:col-span-1">
          <PlayerPool />
        </div>

        {/* Draft Board */}
        <div className="lg:col-span-3">
          <Card className="overflow-hidden">
            <CardHeader>
              <CardTitle>Draft Board</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {renderDraftBoard()}
            </CardContent>
          </Card>

          {/* Strategy Recommendations */}
          <Card className="mt-6 strategy-recommendation">
            <CardContent className="p-4">
              <h4 className="font-medium text-green-800 mb-2 flex items-center">
                <Lightbulb className="w-4 h-4 mr-2" />
                Strategy Recommendations
              </h4>
              <div className="space-y-2 text-sm">
                <div className="flex items-center text-green-700">
                  <CheckCircle className="w-4 h-4 mr-2" />
                  <span>Consider RB here to maintain positional balance</span>
                </div>
                <div className="flex items-center text-blue-700">
                  <Info className="w-4 h-4 mr-2" />
                  <span>Next KC stack player: Xavier Worthy (ADP 4.2)</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Draft Guide */}
      {currentRoom && (
        <DraftGuide
          draftPicks={currentRoom.picks || []}
          userTeam={currentRoom.teams?.find(t => t.isUser) || { id: 1, name: "Your Team", isUser: true, picks: [] }}
          availablePlayers={[]} // This would come from the player pool
          currentPick={currentRoom.currentPick || 1}
          isExpanded={isGuideExpanded}
          onToggle={() => setIsGuideExpanded(!isGuideExpanded)}
        />
      )}
    </div>
  );
}
