import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Search, Download } from "lucide-react";
import type { Player } from "@shared/schema";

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
}

export default function MockDraftPage() {
  const [draftState, setDraftState] = useState<DraftState | null>(null);
  const [username, setUsername] = useState("DraftMaster");
  const [draftPosition, setDraftPosition] = useState(1);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedPosition, setSelectedPosition] = useState("ALL");
  const [isLoading, setIsLoading] = useState(false);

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
          draftPosition 
        }),
      });
      
      if (!res.ok) throw new Error('Failed to start draft');
      
      const state = await res.json();
      setDraftState(state);
      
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

  // Filter players
  const filteredPlayers = draftState?.playerPool.filter(player => {
    const matchesSearch = player.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         player.team.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesPosition = selectedPosition === "ALL" || player.position === selectedPosition;
    return matchesSearch && matchesPosition;
  }).slice(0, 50) || [];

  if (!draftState) {
    return (
      <div className="min-h-screen bg-background p-4">
        <div className="max-w-2xl mx-auto">
          <Card>
            <CardHeader>
              <CardTitle>Mock Draft Simulator Pro</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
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
                  value={draftPosition}
                  onChange={(e) => setDraftPosition(Number(e.target.value))}
                  className="w-full p-2 border rounded"
                >
                  {Array.from({length: 12}, (_, i) => (
                    <option key={i + 1} value={i + 1}>
                      {i + 1} - {i === 0 ? '1st Pick' : i === 11 ? '12th Pick' : `${i + 1}${i === 1 ? 'nd' : i === 2 ? 'rd' : 'th'} Pick`}
                    </option>
                  ))}
                </select>
              </div>
              
              <Button 
                onClick={handleStartDraft}
                disabled={isLoading}
                className="w-full"
              >
                {isLoading ? 'Starting Draft...' : 'Start Draft'}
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
                {filteredPlayers.map(player => (
                  <div
                    key={player.id}
                    className="flex items-center justify-between p-2 border rounded"
                  >
                    <div className="flex-1">
                      <div className="font-medium text-sm">{player.name}</div>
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
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}