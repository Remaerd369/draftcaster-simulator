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
    console.log('🎯 Memoized picks updated - length:', picks.length, 'picks:', picks);
    return picks;
  }, [currentRoom?.picks, roomKey, currentRoom?._updateKey]);

  // Debug the first pick specifically
  const firstPick = memoizedPicks.find(p => p.team === 1 && p.round === 1);
  console.log('🎯 First pick (team 1, round 1):', firstPick);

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
    if (!currentRoom) {
      return (
        <div className="text-center text-gray-500 py-8">
          Start a draft to see the draft board
        </div>
      );
    }

    return (
      <div className="overflow-x-auto">
        <div className="min-w-[1000px]">
          {/* Team Headers */}
          <div className="grid grid-cols-13 gap-1 mb-2">
            <div></div> {/* Empty corner */}
            {Array.from({ length: 12 }, (_, i) => {
              const teamNum = i + 1;
              const isUserTeam = teamNum === draftState.userPosition;
              return (
                <div
                  key={`header-${teamNum}`}
                  className={`text-center font-bold p-2 rounded border text-xs ${
                    isUserTeam 
                      ? 'bg-blue-600 text-white border-blue-700' 
                      : 'bg-gray-700 text-white border-gray-600'
                  }`}
                >
                  <div>{isUserTeam ? 'YOU' : `Team ${teamNum}`}</div>
                </div>
              );
            })}
          </div>

          {/* Draft Rows */}
          {Array.from({ length: 20 }, (_, roundIndex) => {
            const round = roundIndex + 1;
            
            return (
              <div key={`round-${round}`} className="grid grid-cols-13 gap-1 mb-1">
                {/* Round number */}
                <div className="flex items-center justify-center bg-gray-100 rounded border text-xs font-bold">
                  {round}
                </div>
                
                {/* Draft slots for each team */}
                {Array.from({ length: 12 }, (_, teamIndex) => {
                  const team = teamIndex + 1;
                  const pick = memoizedPicks.find(p => p.team === team && p.round === round);
                  
                  const isCurrentPick = currentRoom.currentTeam === team && currentRoom.currentRound === round;
                  const isUserTeam = team === draftState.userPosition;
                  
                  return (
                    <div
                      key={`${round}-${team}`}
                      className={`
                        h-16 border rounded flex flex-col items-center justify-center text-xs p-1
                        transition-all duration-200 cursor-pointer
                        ${isCurrentPick ? 'border-yellow-400 bg-yellow-50 shadow-md animate-pulse' : ''}
                        ${pick ? 'border-green-400 bg-green-50' : 'border-gray-300 bg-white'}
                        ${isUserTeam && !pick ? 'border-blue-400 bg-blue-50' : ''}
                        hover:shadow-sm
                      `}
                    >
                      {pick ? (
                        <div className="text-center w-full">
                          <div className="font-semibold text-gray-800 truncate">
                            {pick.playerName.split(' ').pop()}
                          </div>
                          <div className="text-xs text-gray-600">
                            {pick.position} - {pick.playerTeam}
                          </div>
                        </div>
                      ) : (
                        <div className="text-center text-gray-400">
                          {isCurrentPick ? (
                            <div className="text-yellow-600 font-bold">
                              <div>ON CLOCK</div>
                              <div className="text-xs">{currentRoom.timeRemaining}s</div>
                            </div>
                          ) : (
                            <div className="text-xs opacity-50">-</div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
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
