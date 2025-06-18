import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Search, Download, Settings } from "lucide-react";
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
  "WAS": "DAL", "DAL": "WAS",
  "MIN": "DET", "DET": "MIN", 
  "KC": "DEN", "DEN": "KC",
  "CLE": "PIT", "PIT": "CLE",
  "IND": "JAX", "JAX": "IND",
  "MIA": "TB", "TB": "MIA",
  "NYJ": "NE", "NE": "NYJ",
  "TEN": "NO", "NO": "TEN",
  "BUF": "PHI", "PHI": "BUF",
  "SF": "CHI", "CHI": "SF",
  "ATL": "LAR", "LAR": "ATL",
  "CAR": "SEA", "SEA": "CAR",
  "CIN": "ARI", "ARI": "CIN",
  "GB": "BAL", "BAL": "GB",
  "HOU": "LAC", "LAC": "HOU",
  "LV": "NYG", "NYG": "LV"
};

function getOpposingTeamW17(team: string): string | null {
  return W17_SCHEDULE[team] || null;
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

export default function MockDraftPage() {
  const [draftState, setDraftState] = useState<DraftState | null>(null);
  const [username, setUsername] = useState("DraftMaster");
  const [draftPosition, setDraftPosition] = useState(1);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedPosition, setSelectedPosition] = useState("ALL");
  const [isLoading, setIsLoading] = useState(false);
  const [showSetup, setShowSetup] = useState(true);
  
  // Setup options
  const [setupOptions, setSetupOptions] = useState<DraftSetupOptions>({
    draftPosition: 1,
    enabledStrategies: [],
    enabledTeamStacks: [],
    enabledW17Matchups: []
  });

  const positions = ["ALL", "QB", "RB", "WR", "TE"];

  // Snake draft utility
  function getTeamPicking(pickNum: number, totalTeams: number = 12): number {
    const round = Math.floor(pickNum / totalTeams);
    const index = pickNum % totalTeams;
    return round % 2 === 0 ? index : (totalTeams - 1 - index);
  }

  const isUserTurn = draftState && 
    getTeamPicking(draftState.currentPick) === draftState.userTeamIndex &&
    draftState.status === 'active';

  // Start draft
  async function handleStartDraft() {
    setIsLoading(true);
    try {
      const res = await fetch('/api/draft/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          username, 
          draftPosition: setupOptions.draftPosition,
          setupOptions
        }),
      });
      
      if (!res.ok) throw new Error('Failed to start draft');
      
      const state = await res.json();
      setDraftState({ ...state, setupOptions });
      setShowSetup(false);
      
      // Start polling for updates
      startPolling(state.sessionId);
    } catch (error) {
      console.error('Failed to start draft:', error);
    } finally {
      setIsLoading(false);
    }
  }

  // Make a draft pick
  async function handleDraftPick(player: Player) {
    if (!draftState || !isUserTurn) return;
    
    try {
      const res = await fetch('/api/draft/pick', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: draftState.sessionId,
          teamIndex: draftState.userTeamIndex,
          playerId: player.id
        }),
      });
      
      if (!res.ok) throw new Error('Failed to make pick');
      
      const newState = await res.json();
      setDraftState(prev => prev ? { ...prev, ...newState } : null);
    } catch (error) {
      console.error('Failed to make pick:', error);
    }
  }

  // Poll for draft updates
  function startPolling(sessionId: string) {
    const pollInterval = setInterval(async () => {
      try {
        const res = await fetch(`/api/draft/state?sessionId=${sessionId}`);
        if (!res.ok) return;
        
        const state = await res.json();
        setDraftState(prev => prev ? { 
          ...prev, 
          teams: state.teams,
          playerPool: state.playerPool,
          currentPick: state.currentPick,
          status: state.status,
          currentTeam: state.currentTeam
        } : null);
        
        if (state.status === 'completed') {
          clearInterval(pollInterval);
        }
      } catch (error) {
        console.error('Polling error:', error);
      }
    }, 2000);

    return () => clearInterval(pollInterval);
  }

  // Export draft
  async function handleExport() {
    if (!draftState) return;
    
    try {
      const res = await fetch(`/api/draft/export?sessionId=${draftState.sessionId}&format=csv`);
      const csvData = await res.text();
      
      const blob = new Blob([csvData], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `draft_${draftState.sessionId}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Failed to export:', error);
    }
  }

  // Helper function to get player highlighting
  function getPlayerHighlights(player: Player) {
    if (!draftState?.setupOptions) return {};
    
    const { enabledTeamStacks, enabledW17Matchups } = draftState.setupOptions;
    const userTeam = draftState.teams[draftState.userTeamIndex];
    
    const isTeamStack = enabledTeamStacks.includes(player.team);
    const isW17Stack = enabledW17Matchups.some(matchup => matchup.includes(player.team));
    
    // Check if user has teammate from same team
    const hasTeammate = userTeam.picks.some((pick: any) => 
      pick.playerTeam === player.team && pick.position !== player.position
    );
    
    // Check if user has opposing W17 player
    const opposingTeam = getOpposingTeamW17(player.team);
    const hasOpposingPlayer = userTeam.picks.some((pick: any) => 
      pick.playerTeam === opposingTeam
    );
    
    return {
      isTeamStack,
      isW17Stack,
      hasTeammate,
      hasOpposingPlayer,
      opposingTeam
    };
  }

  // Filter players
  const filteredPlayers = draftState?.playerPool.filter(player => {
    const matchesSearch = player.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         player.team.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesPosition = selectedPosition === "ALL" || player.position === selectedPosition;
    return matchesSearch && matchesPosition;
  }).slice(0, 50) || [];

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
              {/* Basic Setup */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Username</label>
                  <Input
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Enter your name"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium mb-2">Draft Position</label>
                  <select 
                    value={setupOptions.draftPosition}
                    onChange={(e) => setSetupOptions(prev => ({ ...prev, draftPosition: Number(e.target.value) }))}
                    className="w-full p-2 border rounded"
                  >
                    {Array.from({length: 12}, (_, i) => (
                      <option key={i + 1} value={i + 1}>
                        {i + 1} - {i === 0 ? '1st Pick' : i === 11 ? '12th Pick' : `${i + 1}${i === 1 ? 'nd' : i === 2 ? 'rd' : 'th'} Pick`}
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
                        onCheckedChange={(checked) => {
                          if (checked) {
                            setSetupOptions(prev => ({
                              ...prev,
                              enabledStrategies: [...prev.enabledStrategies, strategy]
                            }));
                          } else {
                            setSetupOptions(prev => ({
                              ...prev,
                              enabledStrategies: prev.enabledStrategies.filter(s => s !== strategy)
                            }));
                          }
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
                        onCheckedChange={(checked) => {
                          if (checked) {
                            setSetupOptions(prev => ({
                              ...prev,
                              enabledTeamStacks: [...prev.enabledTeamStacks, team]
                            }));
                          } else {
                            setSetupOptions(prev => ({
                              ...prev,
                              enabledTeamStacks: prev.enabledTeamStacks.filter(t => t !== team)
                            }));
                          }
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
                        onCheckedChange={(checked) => {
                          if (checked) {
                            setSetupOptions(prev => ({
                              ...prev,
                              enabledW17Matchups: [...prev.enabledW17Matchups, matchup]
                            }));
                          } else {
                            setSetupOptions(prev => ({
                              ...prev,
                              enabledW17Matchups: prev.enabledW17Matchups.filter(m => m !== matchup)
                            }));
                          }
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
                {isLoading ? 'Starting Draft...' : 'Start Mock Draft'}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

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
        {/* Draft Board */}
        <div className="lg:col-span-2 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Draft Board</CardTitle>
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
                          ? 'border-primary bg-primary/10' 
                          : isCurrentTeam 
                          ? 'border-yellow-500 bg-yellow-500/10'
                          : 'border-border'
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
                        {team.picks.map((pick: any, pickIndex: number) => (
                          <div key={pickIndex} className="text-xs text-muted-foreground">
                            {pick.playerName} ({pick.position})
                          </div>
                        ))}
                        {team.picks.length === 0 && (
                          <div className="text-xs text-muted-foreground">No picks</div>
                        )}
                      </div>
                      
                      {/* Position counts */}
                      <div className="mt-2 text-xs text-muted-foreground">
                        QB: {team.picks.filter((p: any) => p.position === 'QB').length} | 
                        RB: {team.picks.filter((p: any) => p.position === 'RB').length} | 
                        WR: {team.picks.filter((p: any) => p.position === 'WR').length} | 
                        TE: {team.picks.filter((p: any) => p.position === 'TE').length}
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
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full"
                />
                
                <div className="flex gap-1 flex-wrap">
                  {positions.map(position => (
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
                        highlights.isTeamStack ? 'border-green-500 bg-green-500/10' :
                        highlights.isW17Stack ? 'border-blue-500 bg-blue-500/10' :
                        'border-border'
                      }`}
                    >
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-sm">{player.name}</span>
                          
                          {/* Stack badges */}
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
                          {player.position} • {player.team} • ADP: {player.adp.toFixed(1)}
                        </div>
                      </div>
                      
                      <Button
                        size="sm"
                        onClick={() => handleDraftPick(player)}
                        disabled={!isUserTurn}
                        className={`text-xs ${
                          isUserTurn 
                            ? 'bg-green-600 hover:bg-green-700' 
                            : 'bg-gray-400 cursor-not-allowed'
                        }`}
                      >
                        {isUserTurn ? 'DRAFT' : 'WAIT'}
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