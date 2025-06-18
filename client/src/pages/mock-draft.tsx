import { useState, useMemo, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Download, Settings } from "lucide-react";
import type { Player } from "@shared/schema";

interface DraftSetupOptions {
  draftPosition: number;
  enabledStrategies: string[];
  enabledTeamStacks: string[];
  enabledW17Matchups: string[];
}

interface DraftState {
  sessionId: string;
  teams: Array<{
    id: number;
    name: string;
    picks: any[];
    isUser: boolean;
  }>;
  playerPool: Player[];
  currentPick: number;
  userTeamIndex: number;
  status: string;
  currentTeam: number;
  setupOptions?: DraftSetupOptions;
}

// Week 17 Schedule
const W17_SCHEDULE: Record<string, string> = {
  WAS: "DAL", DAL: "WAS",
  MIN: "DET", DET: "MIN",
  KC: "DEN", DEN: "KC",
  CLE: "PIT", PIT: "CLE",
  IND: "JAX", JAX: "IND",
  MIA: "TB", TB: "MIA",
  NYJ: "NE", NE: "NYJ",
  TEN: "NO", NO: "TEN",
  BUF: "PHI", PHI: "BUF",
  SF: "CHI", CHI: "SF",
  ATL: "LAR", LAR: "ATL",
  CAR: "SEA", SEA: "CAR",
  CIN: "ARI", ARI: "CIN",
  GB: "BAL", BAL: "GB",
  HOU: "LAC", LAC: "HOU",
  LV: "NYG", NYG: "LV"
};

function getOpposingTeamW17(team: string): string | null {
  return W17_SCHEDULE[team?.toUpperCase()] || null;
}

const AVAILABLE_STRATEGIES = [
  "Zero RB", "Hero RB", "Late Round QB", "4WR Early", "RB Heavy", "Stack Strategy"
];

const POPULAR_TEAMS = [
  "BUF", "CIN", "DET", "DAL", "KC", "SF", "MIA", "MIN", "PHI", "LAR"
];

const W17_MATCHUPS = [
  "DAL@WAS", "MIN@DET", "KC@DEN", "CLE@PIT", "IND@JAX", 
  "MIA@TB", "NYJ@NE", "TEN@NO", "BUF@PHI", "SF@CHI",
  "ATL@LAR", "CAR@SEA", "CIN@ARI", "GB@BAL", "HOU@LAC", "LV@NYG"
];

const POSITIONS = ["ALL", "QB", "RB", "WR", "TE"];

export default function MockDraftPage() {
  const [draftState, setDraftState] = useState<DraftState | null>(null);
  const [username, setUsername] = useState("DraftMaster");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedPosition, setSelectedPosition] = useState("ALL");
  const [isLoading, setIsLoading] = useState(false);
  const [showSetup, setShowSetup] = useState(true);
  const [setupOptions, setSetupOptions] = useState<DraftSetupOptions>({
    draftPosition: 1,
    enabledStrategies: [],
    enabledTeamStacks: [],
    enabledW17Matchups: []
  });

  console.log('📊 MockDraft render - draftState:', draftState);
  console.log('📊 MockDraft teams picks:', draftState?.teams?.map((t: any) => ({ id: t.id, name: t.name, picks: t.picks?.length || 0 })));
  
  // Force start polling if we have a session but no polling is running
  React.useEffect(() => {
    if (draftState?.sessionId && !showSetup) {
      console.log('🔥 useEffect: Force starting MockDraft polling for session:', draftState.sessionId);
      const cleanup = startPolling(draftState.sessionId);
      return cleanup;
    }
  }, [draftState?.sessionId, showSetup]);

  // Snake draft logic
  function getTeamPicking(pickNum: number, totalTeams: number = 12): number {
    const round = Math.floor(pickNum / totalTeams);
    const index = pickNum % totalTeams;
    return round % 2 === 0 ? index : (totalTeams - 1 - index);
  }

  const isUserTurn = !!draftState &&
    getTeamPicking(draftState.currentPick) === draftState.userTeamIndex &&
    draftState.status === "active";

  // --- Draft controls ---

  async function handleStartDraft() {
    setIsLoading(true);
    try {
      const res = await fetch("/api/draft/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username,
          draftPosition: setupOptions.draftPosition,
          setupOptions
        }),
      });
      if (!res.ok) throw new Error("Failed to start draft");
      const state = await res.json();
      console.log('🚀 Draft start response:', state);
      console.log('🚀 Initial teams:', state.teams?.map((t: any) => ({ id: t.id, name: t.name, picks: t.picks?.length || 0 })));
      setDraftState({ ...state, setupOptions });
      setShowSetup(false);
      
      // Start polling immediately
      setTimeout(() => startPolling(state.sessionId), 100);
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  }

  async function handleDraftPick(player: Player) {
    if (!draftState || !isUserTurn) return;
    try {
      console.log('🎯 User making pick:', player.name, 'for session:', draftState.sessionId);
      const res = await fetch("/api/draft/pick", {
        method: "POST", 
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: draftState.sessionId,
          playerId: player.id
        }),
      });
      if (!res.ok) throw new Error("Failed to make pick");
      const result = await res.json();
      console.log('✅ Pick successful:', result);
    } catch (error) {
      console.error('❌ Pick failed:', error);
    }
  }

  function startPolling(sessionId: string) {
    console.log('🔄 Starting polling for session:', sessionId);
    const pollInterval = setInterval(async () => {
      try {
        const res = await fetch(`/api/draft/rooms/${sessionId}`);
        if (!res.ok) return;
        const roomData = await res.json();
        
        console.log('🔄 MockDraft Poll - picks:', roomData.picks?.length || 0);
        console.log('🔄 MockDraft Poll - room data keys:', Object.keys(roomData));
        console.log('🔄 MockDraft Poll - picks array:', roomData.picks);
        
        setDraftState(prev => {
          if (!prev) return prev;
          
          // Group picks by team
          const picksByTeam: { [teamId: number]: any[] } = {};
          roomData.picks?.forEach((pick: any) => {
            if (!picksByTeam[pick.team]) {
              picksByTeam[pick.team] = [];
            }
            picksByTeam[pick.team].push(pick);
          });
          
          // Update teams with their picks
          const updatedTeams = prev.teams.map(team => ({
            ...team,
            picks: picksByTeam[team.id] || []
          }));
          
          console.log('🔄 MockDraft updated teams:', updatedTeams.map((t: any) => ({ id: t.id, picks: t.picks.length })));
          console.log('🔄 MockDraft updated state:', { 
            totalPicks: updatedTeams.reduce((sum: number, t: any) => sum + t.picks.length, 0),
            currentTeam: roomData.currentTeam,
            status: roomData.status 
          });
          
          return {
            ...prev,
            teams: updatedTeams,
            currentPick: roomData.currentPick || prev.currentPick,
            currentTeam: roomData.currentTeam || prev.currentTeam,
            status: roomData.status || prev.status
          };
        });
        
        if (roomData.status === "completed") clearInterval(pollInterval);
      } catch (error) {
        console.error('MockDraft polling error:', error);
      }
    }, 1000);
    return () => clearInterval(pollInterval);
  }

  async function handleExport() {
    if (!draftState) return;
    try {
      const res = await fetch(`/api/draft/export?sessionId=${draftState.sessionId}&format=csv`);
      const csvData = await res.text();
      const blob = new Blob([csvData], { type: "text/csv" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `draft_${draftState.sessionId}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error(error);
    }
  }

  // --- Player highlighting ---

  function getPlayerHighlights(player: Player) {
    if (!draftState?.setupOptions) return {};
    const { enabledTeamStacks, enabledW17Matchups } = draftState.setupOptions;
    const userTeam = draftState.teams[draftState.userTeamIndex];
    const playerTeam = (player.team || "").toUpperCase().trim();

    // Team Stack
    const isTeamStack = enabledTeamStacks.includes(playerTeam);

    // Week 17 Stack
    const isW17Stack = enabledW17Matchups.some(matchup => {
      const [home, away] = matchup.split("@");
      return [home, away].map(x => x.trim()).includes(playerTeam);
    });

    // Has Teammate on User Team
    const hasTeammate = userTeam.picks.some((pick: any) =>
      ((pick.playerTeam || pick.team || "").toUpperCase().trim() === playerTeam) &&
      pick.position !== player.position
    );

    // Has Opposing W17 Player
    const opposingTeam = getOpposingTeamW17(playerTeam);
    const hasOpposingPlayer = userTeam.picks.some((pick: any) =>
      (pick.playerTeam || pick.team || "").toUpperCase().trim() === opposingTeam
    );

    return { isTeamStack, isW17Stack, hasTeammate, hasOpposingPlayer, opposingTeam };
  }

  // --- Player pool filtering (fast, memoized) ---
  const filteredPlayers = useMemo(() => {
    if (!draftState?.playerPool) return [];
    return draftState.playerPool.filter(player => {
      const search = searchTerm.trim().toLowerCase();
      const matchesSearch =
        player.name.toLowerCase().includes(search) ||
        (player.team || "").toLowerCase().includes(search) ||
        (player.adp !== undefined && player.adp.toString().includes(search));
      const matchesPosition =
        selectedPosition === "ALL" || player.position === selectedPosition;
      return matchesSearch && matchesPosition;
    }).slice(0, 50);
  }, [draftState, searchTerm, selectedPosition]);

  // --- Setup form ---
  if (!draftState || showSetup) {
    return (
      <div className="min-h-screen bg-background p-4">
        <div className="max-w-4xl mx-auto">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="w-5 h-5" />
                Mock Draft Setup
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Username</label>
                  <Input
                    value={username}
                    onChange={e => setUsername(e.target.value)}
                    placeholder="Enter your name"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Draft Position</label>
                  <select
                    value={setupOptions.draftPosition}
                    onChange={e =>
                      setSetupOptions(prev => ({
                        ...prev,
                        draftPosition: Number(e.target.value)
                      }))
                    }
                    className="w-full p-2 border rounded"
                  >
                    {Array.from({ length: 12 }, (_, i) => (
                      <option key={i + 1} value={i + 1}>
                        {i + 1} - {i === 0
                          ? "1st Pick"
                          : i === 11
                            ? "12th Pick"
                            : `${i + 1}${i === 1 ? "nd" : i === 2 ? "rd" : "th"} Pick`
                        }
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              {/* Draft Strategies */}
              <div>
                <label className="block text-sm font-medium mb-3">Draft Strategies</label>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                  {AVAILABLE_STRATEGIES.map(strategy => (
                    <div key={strategy} className="flex items-center space-x-2">
                      <Checkbox
                        id={strategy}
                        checked={setupOptions.enabledStrategies.includes(strategy)}
                        onCheckedChange={checked => {
                          setSetupOptions(prev => ({
                            ...prev,
                            enabledStrategies: checked
                              ? [...prev.enabledStrategies, strategy]
                              : prev.enabledStrategies.filter(s => s !== strategy)
                          }));
                        }}
                      />
                      <label htmlFor={strategy} className="text-sm">{strategy}</label>
                    </div>
                  ))}
                </div>
              </div>
              {/* Team Stacks */}
              <div>
                <label className="block text-sm font-medium mb-3">Team Stacks</label>
                <div className="grid grid-cols-5 md:grid-cols-10 gap-2">
                  {POPULAR_TEAMS.map(team => (
                    <div key={team} className="flex items-center space-x-2">
                      <Checkbox
                        id={team}
                        checked={setupOptions.enabledTeamStacks.includes(team)}
                        onCheckedChange={checked => {
                          setSetupOptions(prev => ({
                            ...prev,
                            enabledTeamStacks: checked
                              ? [...prev.enabledTeamStacks, team]
                              : prev.enabledTeamStacks.filter(t => t !== team)
                          }));
                        }}
                      />
                      <label htmlFor={team} className="text-sm font-mono">{team}</label>
                    </div>
                  ))}
                </div>
              </div>
              {/* Week 17 Matchups */}
              <div>
                <label className="block text-sm font-medium mb-3">Week 17 Matchups</label>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                  {W17_MATCHUPS.map(matchup => (
                    <div key={matchup} className="flex items-center space-x-2">
                      <Checkbox
                        id={matchup}
                        checked={setupOptions.enabledW17Matchups.includes(matchup)}
                        onCheckedChange={checked => {
                          setSetupOptions(prev => ({
                            ...prev,
                            enabledW17Matchups: checked
                              ? [...prev.enabledW17Matchups, matchup]
                              : prev.enabledW17Matchups.filter(m => m !== matchup)
                          }));
                        }}
                      />
                      <label htmlFor={matchup} className="text-xs font-mono">{matchup}</label>
                    </div>
                  ))}
                </div>
              </div>
              <Button
                onClick={handleStartDraft}
                disabled={isLoading}
                className="w-full bg-green-600 hover:bg-green-700"
              >
                {isLoading ? "Starting Draft..." : "Start Mock Draft"}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // --- Draft Room ---
  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="bg-card border-b border-border p-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold">Mock Draft Simulator Pro</h1>
            <p className="text-sm text-muted-foreground">
              Round {Math.floor(draftState.currentPick / 12) + 1} • Pick {draftState.currentPick + 1}/240
            </p>
          </div>
          <div className="flex items-center gap-2">
            {isUserTurn && (
              <Badge variant="default" className="bg-green-600">
                YOUR TURN!
              </Badge>
            )}
            <Button variant="outline" size="sm" onClick={handleExport}>
              <Download className="w-4 h-4 mr-2" />
              Export CSV
            </Button>
          </div>
        </div>
      </div>
      <div className="max-w-7xl mx-auto p-4 grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Draft Board Grid */}
        <div className="lg:col-span-2 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Draft Board</CardTitle>
            </CardHeader>
            <CardContent className="p-4">
              <div className="overflow-x-auto">
                <div className="min-w-[1000px]">
                  {/* Team Headers */}
                  <div className="grid grid-cols-13 gap-1 mb-2">
                    <div></div> {/* Empty corner */}
                    {Array.from({ length: 12 }, (_, i) => {
                      const teamNum = i + 1;
                      const isUserTeam = teamNum === draftState.userTeamIndex + 1;
                      return (
                        <div
                          key={`header-${teamNum}`}
                          className={`text-center font-bold p-2 rounded border text-xs ${
                            isUserTeam 
                              ? 'bg-blue-600 text-white border-blue-700' 
                              : 'bg-gray-700 text-white border-gray-600'
                          }`}
                        >
                          <div>{teamNum}</div>
                          <div>{isUserTeam ? 'You' : `Team ${teamNum}`}</div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Draft Grid - Rounds as rows */}
                  {Array.from({ length: 20 }, (_, roundIndex) => {
                    const round = roundIndex + 1;
                    
                    return (
                      <div key={`round-${round}`} className="grid grid-cols-13 gap-1 mb-1">
                        {/* Round number */}
                        <div className="flex items-center justify-center bg-gray-100 rounded border text-xs font-bold h-16">
                          {round}
                        </div>
                        
                        {/* Draft slots for each team */}
                        {Array.from({ length: 12 }, (_, teamIndex) => {
                          const team = teamIndex + 1;
                          
                          // Look for pick in current draft state  
                          const pick = draftState.teams?.find((t: any) => t.id === team)?.picks?.find((p: any) => p.round === round);
                          
                          const isCurrentPick = draftState.currentTeam === team && Math.ceil(draftState.currentPick / 12) === round;
                          const isUserTeam = team === draftState.userTeamIndex + 1;
                          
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
                                    {pick.playerName?.split(' ').pop() || 'Unknown'}
                                  </div>
                                  <div className="text-xs text-gray-600">
                                    {pick.position}
                                  </div>
                                </div>
                              ) : (
                                <div className="text-center text-gray-400">
                                  {isCurrentPick ? (
                                    <div className="text-yellow-600 font-bold">
                                      <div>ON CLOCK</div>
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
            </CardContent>
          </Card>
          
          {/* Team Rosters Below */}
          <Card>
            <CardHeader>
              <CardTitle>Team Rosters</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {draftState.teams.map((team, index) => {
                  const isCurrentTeam = getTeamPicking(draftState.currentPick) === index;
                  return (
                    <div
                      key={team.id}
                      className={`p-3 border rounded-lg ${
                        team.isUser
                          ? "border-primary bg-primary/10"
                          : isCurrentTeam
                          ? "border-yellow-500 bg-yellow-500/10"
                          : "border-border"
                      }`}
                    >
                      <div className="text-sm font-medium mb-2">
                        {team.name}
                        {isCurrentTeam && (
                          <Badge variant="outline" className="ml-2 text-xs">
                            PICKING
                          </Badge>
                        )}
                      </div>
                      <div className="space-y-1 max-h-32 overflow-y-auto">
                        {team.picks.length > 0
                          ? team.picks.map((pick: any, pickIndex: number) => (
                              <div key={pickIndex} className="text-xs text-muted-foreground">
                                {pick.playerName} ({pick.position})
                              </div>
                            ))
                          : <div className="text-xs text-muted-foreground">No picks</div>
                        }
                      </div>
                      <div className="mt-2 text-xs text-muted-foreground">
                        QB: {team.picks.filter((p: any) => p.position === "QB").length} | 
                        RB: {team.picks.filter((p: any) => p.position === "RB").length} | 
                        WR: {team.picks.filter((p: any) => p.position === "WR").length} | 
                        TE: {team.picks.filter((p: any) => p.position === "TE").length}
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>
        {/* Player Pool */}
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Available Players</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Input
                  placeholder="Search players..."
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  className="w-full"
                />
                <div className="flex gap-1 flex-wrap">
                  {POSITIONS.map(position => (
                    <Button
                      key={position}
                      variant={selectedPosition === position ? "default" : "outline"}
                      size="sm"
                      onClick={() => setSelectedPosition(position)}
                      className="text-xs"
                    >
                      {position}
                    </Button>
                  ))}
                </div>
              </div>
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {filteredPlayers.map(player => {
                  const highlights = getPlayerHighlights(player);
                  return (
                    <div
                      key={player.id}
                      className={`flex items-center justify-between p-2 border rounded transition-all ${
                        highlights.isTeamStack
                          ? "border-green-500 bg-green-500/10"
                          : highlights.isW17Stack
                          ? "border-blue-500 bg-blue-500/10"
                          : "border-border"
                      }`}
                    >
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-sm">{player.name}</span>
                          {highlights.isTeamStack && (
                            <Badge variant="outline" className="text-xs bg-green-600 text-white">
                              Team Stack
                            </Badge>
                          )}
                          {highlights.isW17Stack && (
                            <Badge variant="outline" className="text-xs bg-blue-600 text-white">
                              W17 Stack
                            </Badge>
                          )}
                          {highlights.hasTeammate && (
                            <Badge variant="outline" className="text-xs bg-yellow-600 text-white">
                              Teammate
                            </Badge>
                          )}
                          {highlights.hasOpposingPlayer && highlights.opposingTeam && (
                            <span className="text-xs bg-purple-600 text-white px-2 py-1 rounded">
                              vs {highlights.opposingTeam}
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {player.position} • {player.team} • ADP: {player.adp?.toFixed(1)}
                        </div>
                      </div>
                      <Button
                        size="sm"
                        onClick={() => handleDraftPick(player)}
                        disabled={!isUserTurn}
                        className={`text-xs ${
                          isUserTurn 
                            ? "bg-green-600 hover:bg-green-700"
                            : "bg-gray-400 cursor-not-allowed"
                        }`}
                      >
                        {isUserTurn ? "DRAFT" : "WAIT"}
                      </Button>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}