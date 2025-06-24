import { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import ResumeSection from "@/components/ResumeSection";
import type { Player } from "@shared/schema";

const POSITIONS = ["ALL", "QB", "RB", "WR", "TE"];

export default function MockDraftPage() {
  const [draftState, setDraftState] = useState<any>(null);
  const [username, setUsername] = useState("DraftMaster");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedPosition, setSelectedPosition] = useState("ALL");
  const [isLoading, setIsLoading] = useState(false);
  const [showSetup, setShowSetup] = useState(true);
  const [setupOptions, setSetupOptions] = useState<any>({
    draftPosition: 1,
    enabledStrategies: [],
    enabledTeamStacks: [],
    enabledW17Matchups: []
  });

  const filteredPlayers = useMemo(() => {
    const pool = draftState?.playerPool || [];
    if (!pool.length) return [];
    const draftedIds = new Set(
      (draftState?.teams || []).flatMap((team: any) => (team?.picks || []).map((pick: any) => pick.playerId))
    );
    return pool.filter(p => p && !draftedIds.has(p.id))
      .filter(p => !searchTerm || (p.name?.toLowerCase().includes(searchTerm.toLowerCase()) || p.team?.toLowerCase().includes(searchTerm.toLowerCase())))
      .filter(p => selectedPosition === "ALL" || p.position === selectedPosition)
      .sort((a, b) => (a.adp || 999) - (b.adp || 999))
      .slice(0, 75);
  }, [draftState, searchTerm, selectedPosition]);

  const allPicks = draftState?.allPicks || [];
  const totalPicks = (allPicks && Array.isArray(allPicks)) ? allPicks.length : 0;
  const nextPickNumber = totalPicks + 1;
  const NUM_TEAMS = 12;
  
  const getSnakeTeamIndex = (pickNumber: number) => {
    const round = Math.floor((pickNumber - 1) / NUM_TEAMS);
    const posInRound = (pickNumber - 1) % NUM_TEAMS;
    return round % 2 === 0 ? posInRound + 1 : NUM_TEAMS - posInRound;
  };
  
  const teamPickingNow = getSnakeTeamIndex(nextPickNumber);
  const userTeamNumber = (draftState?.userTeamIndex ?? -1) + 1;
  const isUserTurn = draftState && teamPickingNow === userTeamNumber && draftState.status === "active" && totalPicks < 240;

  async function handleStartDraft() {
    setIsLoading(true);
    try {
      const res = await fetch("/api/draft/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, draftPosition: setupOptions.draftPosition, setupOptions }),
      });
      const state = await res.json();
      setDraftState({ ...state, setupOptions });
      setShowSetup(false);
      setTimeout(() => startPolling(state.sessionId), 100);
    } finally { 
      setIsLoading(false); 
    }
  }

  async function handleDraftPick(player: Player) {
    if (!draftState || !isUserTurn) return;
    await fetch("/api/draft/pick", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ roomCode: draftState.sessionId, playerId: player.id, userId: "user" }),
    });
  }

  function startPolling(sessionId: string) {
    const pollInterval = setInterval(async () => {
      const res = await fetch(`/api/draft/rooms/${sessionId}`);
      const roomData = await res.json();
      setDraftState((prev: any) => {
        if (!prev) return prev;
        const picksByTeam = {} as Record<number, any[]>;
        (roomData.picks || []).forEach((pick: any) => {
          if (!picksByTeam[pick.team]) picksByTeam[pick.team] = [];
          picksByTeam[pick.team].push(pick);
        });
        const updatedTeams = prev.teams.map((team: any) => ({
          ...team,
          picks: picksByTeam[team.id] || []
        }));
        return { ...prev, teams: updatedTeams, ...roomData, allPicks: roomData.picks || [] };
      });
      if (roomData.status === "completed") clearInterval(pollInterval);
    }, 1000);
    return () => clearInterval(pollInterval);
  }

  async function handleExport() {
    if (!draftState?.sessionId) return;
    const res = await fetch(`/api/draft/export/${draftState.sessionId}`);
    const csvData = await res.text();
    const url = URL.createObjectURL(new Blob([csvData], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `draft_${draftState.sessionId}_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleSaveAndExit() {
    if (!draftState?.sessionId) return;
    try {
      await fetch(`/api/drafts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: draftState.sessionId,
          currentPick: totalPicks,
          totalPicks: 240,
        }),
      });
      alert("Draft saved successfully!");
      setShowSetup(true);
    } catch (error) {
      alert("Failed to save draft. Please try again.");
    }
  }

  function getPlayerHighlights(player: Player) {
    return {
      hasTeammate: false,
      teammates: [],
      stackDetails: [],
      stackingInfo: null,
      hasOpposingPlayer: false,
      opposingTeam: null,
      w17MatchupHighlight: false,
      teamPositions: [],
    };
  }

  function getPositionColor(position: string) {
    switch (position) {
      case 'QB': return 'bg-green-500/20 border-green-500';
      case 'RB': return 'bg-red-500/20 border-red-500';
      case 'WR': return 'bg-yellow-500/20 border-yellow-500';
      case 'TE': return 'bg-blue-500/20 border-blue-500';
      default: return 'bg-gray-500/20 border-gray-500';
    }
  }

  if (!draftState || showSetup) {
    return (
      <div className="min-h-screen p-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-8">
            <h1 className="text-5xl font-bold gradient-text mb-4">Mock Draft Simulator Pro</h1>
            <p className="text-xl text-muted-foreground">Fantasy Football Draft Experience</p>
          </div>

          <ResumeSection onResume={(sessionId) => {
            startPolling(sessionId);
            setShowSetup(false);
          }} />

          <Card className="glass-card neon-border">
            <CardHeader className="bg-gradient-to-r from-primary/20 to-accent/20 rounded-t-xl">
              <CardTitle className="text-2xl font-bold text-center gradient-text">Enhanced Draft Setup</CardTitle>
            </CardHeader>
            <CardContent className="p-8">
              <div className="space-y-8">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-3">
                      Draft Position (1-12)
                    </label>
                    <Input
                      type="number"
                      min="1"
                      max="12"
                      value={setupOptions.draftPosition}
                      onChange={(e) => setSetupOptions({
                        ...setupOptions,
                        draftPosition: parseInt(e.target.value) || 1
                      })}
                      className="text-lg font-semibold"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-3">
                      Username
                    </label>
                    <Input
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      className="text-lg font-semibold"
                      placeholder="Enter your draft name"
                    />
                  </div>
                </div>

                <div className="text-center">
                  <Button
                    onClick={handleStartDraft}
                    disabled={isLoading}
                    className="px-8 py-4 text-lg font-bold neon-button"
                  >
                    {isLoading ? "Starting Draft..." : "Start Draft"}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-6">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-6">
          <h1 className="text-4xl font-bold gradient-text mb-2">Mock Draft Simulator Pro</h1>
          <p className="text-muted-foreground">Draft Position: {draftState.userTeamIndex + 1} | Pick {nextPickNumber}/240</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          <div className="lg:col-span-3">
            <Card className="glass-card">
              <CardHeader>
                <CardTitle className="text-center">
                  {isUserTurn ? "YOUR TURN TO PICK!" : `Team ${teamPickingNow} is picking...`}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-12 gap-1 text-xs">
                  {Array.from({ length: 240 }, (_, i) => {
                    const pickNum = i + 1;
                    const teamIndex = getSnakeTeamIndex(pickNum);
                    const pick = allPicks.find(p => p.round === Math.ceil(pickNum / 12) && p.pick === ((pickNum - 1) % 12) + 1);
                    const isCurrentPick = pickNum === nextPickNumber;
                    const isUserTeam = teamIndex === userTeamNumber;
                    
                    return (
                      <div
                        key={i}
                        className={`p-1 border rounded text-center min-h-[40px] flex items-center justify-center
                          ${isCurrentPick ? 'border-yellow-400 bg-yellow-400/20 animate-pulse' : ''}
                          ${isUserTeam ? 'border-blue-400 bg-blue-400/10' : 'border-gray-600'}
                          ${pick ? getPositionColor(pick.position) : ''}
                        `}
                      >
                        {pick ? (
                          <div className="text-center">
                            <div className="font-semibold truncate">{pick.playerName.split(' ').pop()}</div>
                            <div className="text-xs opacity-80">{pick.position}</div>
                          </div>
                        ) : (
                          <div className="text-gray-500">{pickNum}</div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="lg:col-span-1">
            <Card className="glass-card">
              <CardHeader>
                <CardTitle>Available Players</CardTitle>
                <div className="space-y-2">
                  <Input
                    placeholder="Search players..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                  <select
                    value={selectedPosition}
                    onChange={(e) => setSelectedPosition(e.target.value)}
                    className="w-full p-2 border rounded bg-background"
                  >
                    {POSITIONS.map(pos => (
                      <option key={pos} value={pos}>{pos}</option>
                    ))}
                  </select>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {filteredPlayers.map(player => {
                    const highlights = getPlayerHighlights(player);
                    return (
                      <div
                        key={player.id}
                        className={`player-card ${isUserTurn ? 'cursor-pointer hover:border-primary' : 'cursor-not-allowed opacity-50'}`}
                        onClick={() => isUserTurn && handleDraftPick(player)}
                      >
                        <div className="p-3 border rounded">
                          <div className="font-semibold">{player.name}</div>
                          <div className="text-sm text-muted-foreground">
                            {player.position} - {player.team} (ADP: {player.adp})
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        <div className="mt-6 flex justify-center space-x-4">
          <Button onClick={handleExport} variant="outline">
            Export CSV
          </Button>
          <Button onClick={handleSaveAndExit} variant="outline">
            Save & Exit
          </Button>
          <Button onClick={() => setShowSetup(true)} variant="outline">
            Back to Setup
          </Button>
        </div>
      </div>
    </div>
  );
}