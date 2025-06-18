import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Pause, Play, Timer } from "lucide-react";
import PlayerPool from "./player-pool";
import { DraftGuide } from "./draft-guide";
import { useDraft } from "@/hooks/use-draft";
import { useWebSocket } from "@/hooks/use-websocket";

export default function DraftRoom() {
  const { currentRoom, draftState } = useDraft();
  const { sendMessage } = useWebSocket();
  const [isDraftPaused, setIsDraftPaused] = useState(false);
  const [isGuideExpanded, setIsGuideExpanded] = useState(false);

  if (!currentRoom) {
    return (
      <div className="text-center p-8">
        <p className="text-gray-500">No active draft room</p>
      </div>
    );
  }

  const teams = currentRoom.teams || [];
  const currentPick = currentRoom.currentPick || 1;
  const currentRound = currentRoom.currentRound || 1;
  const currentTeam = currentRoom.currentTeam || 1;
  const totalPicks = teams.length * 20;

  // Generate snake draft order for current round
  const getDraftOrder = (round: number) => {
    const order = Array.from({ length: 12 }, (_, i) => i + 1);
    return round % 2 === 0 ? order.reverse() : order;
  };

  const currentRoundOrder = getDraftOrder(currentRound);
  const currentTeamIndex = currentRoundOrder.findIndex(team => team === currentTeam);

  const handlePauseDraft = () => {
    setIsDraftPaused(!isDraftPaused);
    sendMessage({
      type: 'pause_draft',
      roomCode: currentRoom.roomCode,
      userId: draftState.userId,
    });
  };

  const userTeam = teams.find((_, index) => index + 1 === draftState.userPosition);
  const availablePlayers = currentRoom.picks || [];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Fixed Header with Draft Progress */}
      <div className="sticky top-0 z-10 bg-white border-b shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-3">
          {/* Main Draft Status */}
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-4">
              <div>
                <h1 className="text-xl font-bold">Round {currentRound}</h1>
                <p className="text-sm text-gray-600">Pick {currentPick} of {totalPicks}</p>
              </div>
              <div className="flex items-center gap-2">
                <Timer className="w-4 h-4 text-blue-600" />
                <span className="text-lg font-mono font-bold text-blue-600">
                  {currentRoom.timeRemaining || 30}s
                </span>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <Badge variant="outline" className="text-sm">
                Team {currentTeam} On the Clock
              </Badge>
              <Button
                variant="outline"
                size="sm"
                onClick={handlePauseDraft}
                className="flex items-center gap-1"
              >
                {isDraftPaused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
                {isDraftPaused ? 'Resume' : 'Pause'}
              </Button>
            </div>
          </div>

          {/* Scrolling Draft Order */}
          <div className="overflow-x-auto">
            <div className="flex gap-2 pb-2 min-w-max">
              {currentRoundOrder.map((teamNum, index) => {
                const isPicked = index < currentTeamIndex;
                const isCurrent = index === currentTeamIndex;
                const isUser = teamNum === draftState.userPosition;
                
                return (
                  <div
                    key={`${currentRound}-${teamNum}`}
                    className={`flex-shrink-0 w-16 h-16 border-2 rounded-lg flex flex-col items-center justify-center text-xs font-medium transition-all ${
                      isPicked 
                        ? 'border-green-500 bg-green-50 text-green-700' 
                        : isCurrent 
                        ? 'border-blue-500 bg-blue-50 text-blue-700 ring-2 ring-blue-200 animate-pulse' 
                        : 'border-gray-300 bg-gray-50 text-gray-600'
                    } ${isUser ? 'ring-2 ring-yellow-400' : ''}`}
                  >
                    <div className="text-xs opacity-75">{currentRound}.{String(index + 1).padStart(2, '0')}</div>
                    <div className="text-sm font-bold">T{teamNum}</div>
                    <div className="text-xs">
                      {isPicked ? '✓' : isCurrent ? 'NOW' : `+${index - currentTeamIndex}`}
                    </div>
                    {isUser && <div className="text-xs text-yellow-600 font-bold">YOU</div>}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left: Team Boards */}
          <div className="lg:col-span-2">
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {teams.map((team: any, index: number) => {
                const teamNumber = index + 1;
                const isUserTeam = teamNumber === draftState.userPosition;
                const isCurrentTeam = teamNumber === currentTeam;
                const teamPicks = currentRoom.picks.filter((p: any) => p.team === teamNumber);

                return (
                  <Card
                    key={teamNumber}
                    className={`transition-all ${
                      isCurrentTeam 
                        ? 'border-blue-500 ring-2 ring-blue-200 shadow-lg' 
                        : isUserTeam 
                        ? 'border-yellow-500 ring-2 ring-yellow-200' 
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <CardHeader className="pb-2">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-sm font-semibold">
                          Team {teamNumber}
                          {isUserTeam && <span className="text-yellow-600 ml-1">(You)</span>}
                        </CardTitle>
                        {isCurrentTeam && (
                          <Badge className="text-xs animate-pulse">Picking</Badge>
                        )}
                      </div>
                    </CardHeader>
                    <CardContent className="pt-0">
                      <div className="space-y-1 max-h-64 overflow-y-auto">
                        {teamPicks.length > 0 ? teamPicks.map((pick: any) => (
                          <div
                            key={pick.pick}
                            className="flex items-center justify-between p-2 bg-gray-50 rounded text-xs"
                          >
                            <div className="flex-1 min-w-0">
                              <div className="font-medium truncate">{pick.playerName}</div>
                              <div className="text-gray-500 text-xs">
                                {pick.position} - {pick.playerTeam}
                              </div>
                            </div>
                            <div className="text-xs text-gray-400 ml-2">
                              {pick.round}.{String(pick.pick % 12 || 12).padStart(2, '0')}
                            </div>
                          </div>
                        )) : (
                          <div className="text-gray-400 text-xs text-center py-6">
                            No picks yet
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>

          {/* Right: Player Pool & Draft Guide */}
          <div className="space-y-4">
            <PlayerPool />
            
            <DraftGuide
              draftPicks={currentRoom.picks}
              userTeam={userTeam || { id: draftState.userPosition, name: `Team ${draftState.userPosition}`, isUser: true, picks: [] }}
              availablePlayers={availablePlayers}
              currentPick={currentPick}
              isExpanded={isGuideExpanded}
              onToggle={() => setIsGuideExpanded(!isGuideExpanded)}
            />
          </div>
        </div>
      </div>
    </div>
  );
}