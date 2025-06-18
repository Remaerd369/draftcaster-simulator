import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Pause, Play, Timer, Search } from "lucide-react";
import PlayerPool from "./player-pool";
import { DraftGuide } from "./draft-guide";
import { useDraft } from "@/hooks/use-draft";
import { useWebSocket } from "@/hooks/use-websocket";

export default function DraftRoom() {
  const draftHook = useDraft();
  const { currentRoom, draftState, sendMessage, setDraftState } = draftHook;
  const [isDraftPaused, setIsDraftPaused] = useState(false);
  const [isGuideExpanded, setIsGuideExpanded] = useState(false);

  if (!currentRoom) {
    return (
      <div className="text-center p-8 bg-red-800 border-4 border-yellow-400">
        <p className="text-white text-xl font-bold">TESTING: No active draft room found</p>
        <p className="text-gray-300 mt-2">Debug: {JSON.stringify({ 
          draftState, 
          hasRoom: !!currentRoom,
          localStorage: typeof window !== 'undefined' ? {
            draftState: !!localStorage.getItem('draftState'),
            currentRoom: !!localStorage.getItem('currentDraftRoom')
          } : 'unavailable'
        })}</p>
        <Button 
          onClick={async () => {
            console.log('Manual room creation attempt via API');
            try {
              const response = await fetch('/api/draft-rooms', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({})
              });
              const room = await response.json();
              console.log('Manual room created:', room);
              setDraftState(prev => ({ ...prev, userPosition: 1 }));
              // Trigger re-render
              window.location.reload();
            } catch (error) {
              console.error('Manual room creation failed:', error);
            }
          }}
          className="mt-4 bg-green-600 hover:bg-green-700 text-white"
        >
          Force Create Room (Testing)
        </Button>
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

  const userTeam = teams.find((_, index) => index + 1 === draftState.userPosition) || {
    id: draftState.userPosition || 1,
    name: `Team ${draftState.userPosition}`,
    isUser: true,
    picks: []
  };
  const availablePlayers = currentRoom.picks || [];

  return (
    <div className="min-h-screen bg-background text-foreground dark">
      {/* Top Header */}
      <div className="bg-card border-b border-border">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-6">
              <div>
                <h1 className="text-xl font-bold text-white">Live Draft</h1>
                <p className="text-sm text-gray-400">NFL Best Ball $15M Millionaire [$2M to 1st] (Tournament)</p>
              </div>
              <div className="flex items-center gap-4 text-sm">
                <div className="text-gray-300">
                  {currentRoom.status === 'completed' ? 'Draft Complete' : `${totalPicks} Rounds • 240 Picks`}
                </div>
                {currentRoom.status === 'completed' && (
                  <div className="px-3 py-1 bg-green-600 text-white rounded font-medium">
                    The Draft has Ended
                  </div>
                )}
              </div>
            </div>
            
            <div className="flex items-center gap-4">
              {currentRoom.status !== 'completed' && (
                <>
                  {/* Draft Timer - DraftKings Style */}
                  <div className="flex items-center gap-2 px-4 py-2 bg-red-600 rounded-lg">
                    <span className="text-2xl font-bold text-white font-mono">
                      {String(currentRoom.timeRemaining || 30).padStart(2, '0')}
                    </span>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handlePauseDraft}
                    className="border-gray-600 text-gray-300 hover:bg-gray-700"
                  >
                    {isDraftPaused ? 'Resume' : 'Pause'}
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Teams List - DraftKings Style */}
      <div className="bg-gray-800 border-b border-gray-700">
        <div className="max-w-7xl mx-auto px-4 py-3">
          <div className="grid grid-cols-12 gap-2">
            {teams.map((team: any, index: number) => {
              const teamNumber = index + 1;
              const isUserTeam = teamNumber === draftState.userPosition;
              const isCurrentTeam = teamNumber === currentTeam;
              
              return (
                <div
                  key={teamNumber}
                  className={`flex flex-col items-center p-2 rounded-lg transition-all ${
                    isCurrentTeam 
                      ? 'bg-blue-600 text-white ring-2 ring-blue-400' 
                      : isUserTeam 
                      ? 'bg-yellow-600 text-white'
                      : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                  }`}
                >
                  <div className="w-8 h-8 bg-gray-600 rounded-full flex items-center justify-center text-xs font-bold mb-1">
                    {teamNumber}
                  </div>
                  <div className="text-xs font-medium truncate w-full text-center">
                    {isUserTeam ? 'You' : `Team ${teamNumber}`}
                  </div>
                </div>
              );
            })}
          </div>
          
          {currentRoom.status !== 'completed' && (
            <div className="mt-3 text-center">
              <div className="text-sm text-gray-400">
                Last Pick: {currentRoom.picks.length > 0 && (
                  <>
                    {currentRoom.picks[currentRoom.picks.length - 1]?.playerName} | {currentRoom.picks[currentRoom.picks.length - 1]?.position} {currentRoom.picks[currentRoom.picks.length - 1]?.playerTeam}
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Main Content - Left sidebar with user roster info */}
      <div className="max-w-7xl mx-auto px-4 py-4">
        <div className="grid grid-cols-12 gap-4">
          
          {/* Left Sidebar - User Roster Stats */}
          <div className="col-span-2">
            <div className="bg-gray-800 border border-gray-700 rounded-lg p-4 sticky top-4">
              <h3 className="text-lg font-bold text-white mb-4">Roster</h3>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-gray-400">QB</span>
                  <span className="text-white font-bold">4/1</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-400">RB</span>
                  <span className="text-white font-bold">6/2</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-400">WR</span>
                  <span className="text-white font-bold">8/3</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-400">TE</span>
                  <span className="text-white font-bold">2/1</span>
                </div>
              </div>
              
              <div className="mt-4 sm:mt-6 space-y-2">
                {/* Draft Position Selection */}
                <div className="mb-3">
                  <label className="text-xs sm:text-sm text-muted-foreground block mb-2">Select Draft Position:</label>
                  <select 
                    value={draftState.userPosition || ""}
                    onChange={(e) => {
                      const position = parseInt(e.target.value);
                      if (setDraftState) {
                        setDraftState((prev: any) => ({ ...prev, userPosition: position }));
                        localStorage.setItem('draftState', JSON.stringify({
                          ...draftState,
                          userPosition: position
                        }));
                      }
                    }}
                    className="w-full bg-input text-foreground border border-border rounded px-2 sm:px-3 py-2 text-sm"
                  >
                    <option value="" disabled>Choose Your Team</option>
                    {Array.from({ length: 12 }, (_, i) => (
                      <option key={i + 1} value={i + 1}>
                        Team {i + 1}
                      </option>
                    ))}
                  </select>
                </div>

                <Button 
                  variant="outline" 
                  size="sm" 
                  className="w-full border-gray-600 text-gray-300 hover:bg-gray-700"
                >
                  Queue
                </Button>
                
                {/* Start Draft Button */}
                {currentRoom.status === 'waiting' && draftState.userPosition && (
                  <Button
                    onClick={() => sendMessage({
                      type: 'start_draft',
                      roomCode: currentRoom.roomCode,
                      userId: draftState.userId,
                    })}
                    className="w-full bg-green-600 hover:bg-green-700 text-white text-sm"
                    size="sm"
                  >
                    Start Draft
                  </Button>
                )}
                
                {/* Pause/Resume Button */}
                {currentRoom.status === 'active' && (
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="w-full border-gray-600 text-gray-300 hover:bg-gray-700"
                    onClick={() => setIsDraftPaused(!isDraftPaused)}
                  >
                    {isDraftPaused ? 'Resume' : 'Pause'} Draft
                  </Button>
                )}
                
                {/* User Status Display */}
                {draftState.userPosition && (
                  <div className="mt-3 p-2 bg-muted rounded text-center">
                    <div className="text-sm text-foreground">You are Team {draftState.userPosition}</div>
                    {currentRoom.status === 'active' && (
                      <div className="text-xs text-muted-foreground mt-1">
                        {currentRoom.currentTeam === draftState.userPosition ? 
                          'YOUR TURN!' : 
                          `Team ${currentRoom.currentTeam} is picking`
                        }
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Center - Draft Board */}
          <div className="col-span-7">
            <div className="grid grid-cols-3 gap-3">
              {teams.map((team: any, index: number) => {
                const teamNumber = index + 1;
                const isUserTeam = teamNumber === draftState.userPosition;
                const isCurrentTeam = teamNumber === currentTeam;
                const teamPicks = currentRoom.picks.filter((p: any) => p.team === teamNumber);

                return (
                  <div
                    key={teamNumber}
                    className={`bg-gray-800 border border-gray-700 rounded-lg p-3 h-80 transition-all ${
                      isCurrentTeam 
                        ? 'border-blue-500 ring-1 ring-blue-500' 
                        : isUserTeam 
                        ? 'border-yellow-500 ring-1 ring-yellow-500' 
                        : 'border-gray-700'
                    }`}
                  >
                    {/* Team Header */}
                    <div className="flex items-center justify-between mb-2 pb-2 border-b border-gray-700">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 bg-gray-600 rounded-full flex items-center justify-center text-xs font-bold">
                          {teamNumber}
                        </div>
                        <div className="text-sm font-medium text-white">
                          {isUserTeam ? 'You' : `Team ${teamNumber}`}
                        </div>
                      </div>
                      {isCurrentTeam && currentRoom.status !== 'completed' && (
                        <div className="px-2 py-1 bg-blue-600 text-white text-xs rounded">
                          PICKING
                        </div>
                      )}
                    </div>

                    {/* Team Picks */}
                    <div className="space-y-1 h-60 overflow-y-auto">
                      {teamPicks.length > 0 ? teamPicks.map((pick: any, pickIndex: number) => (
                        <div
                          key={pick.pick}
                          className="flex items-center justify-between p-2 bg-gray-700/50 rounded text-xs"
                        >
                          <div className="flex-1 min-w-0">
                            <div className="font-medium truncate text-white">
                              {pick.playerName}
                            </div>
                            <div className="text-gray-400 text-xs">
                              {pick.position} {pick.playerTeam}
                            </div>
                          </div>
                          <div className="text-xs text-gray-500 ml-2">
                            {pick.round}.{String(pickIndex + 1).padStart(2, '0')}
                          </div>
                        </div>
                      )) : (
                        <div className="text-gray-500 text-xs text-center py-8">
                          No picks
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Panel - Player Pool */}
          <div className="col-span-3">
            <PlayerPool />
          </div>
        </div>
      </div>
    </div>
  );
}