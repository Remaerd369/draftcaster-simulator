import { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Download, Settings } from "lucide-react";
import ResumeSection from "@/components/ResumeSection";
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
  timeRemaining?: number;
  setupOptions?: DraftSetupOptions;
  allPicks?: any[];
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
  { id: 'zero-rb', name: 'Zero RB', description: 'Load up on WRs early, draft RBs late' },
  { id: 'hero-rb', name: 'Hero RB (Anchor RB)', description: 'Draft one stud RB early, fill rest with WRs/TEs' },
  { id: 'double-hero-rb', name: 'Double Hero RB', description: 'Draft two stud RBs early, then hammer WRs/TEs' },
  { id: 'robust-rb', name: 'Robust RB', description: 'Multiple RBs early, then WRs/TEs' },
  { id: 'hyperfragile', name: 'Hyperfragile', description: 'Three RBs in first 6 rounds, then none until very late' },
  { id: 'bimodal-rb', name: 'Bimodal RB', description: 'Two RBs in first three rounds, then focus on WR/TE' },
  { id: 'late-qb', name: 'Late Round QB', description: 'Punt QB and select late for value' },
  { id: 'elite-qb', name: 'Elite QB', description: 'Prioritize elite QBs early for positional advantage' },
  { id: 'late-te', name: 'Late Round TE', description: 'Punt TE and select late for value' },
  { id: 'elite-te', name: 'Elite TE', description: 'Prioritize elite TEs early for positional advantage' }
];

const WR_HEAVY_STRATEGIES = [
  { id: '4wr-early', name: '4WR Early (Quad WR Start)', description: 'Draft 4+ WRs in first 6-7 rounds, maximize elite WR scoring' },
  { id: '5wr-start', name: '5WR Start', description: 'Take 5 WRs in first 7 rounds for dominant WR depth' },
  { id: '6wr-by-9', name: '6WR by Round 9', description: 'Very aggressive WR build, all RBs are late picks' },
  { id: 'hero-rb-wr', name: 'Hero RB (WR Anchor)', description: 'Take 1 RB early, then hammer WR for next 4-6 rounds' },
  { id: 'wr-avalanche', name: 'WR Avalanche', description: 'WRs every round (8+ in first 10), force opponents off RBs' },
  { id: 'anchor-wr', name: 'Anchor WR', description: 'Single elite WR in rounds 1-2, then prioritize RB/QB/TE' },
  { id: 'double-hero-wr', name: 'Double Hero WR', description: 'Two elite WRs in first 2 rounds, build out other positions' }
];

const STACKING_STRATEGIES = [
  { id: 'team-stack', name: 'Team Stacks', description: 'Multiple players from same NFL team (QB + WR + RB/TE)' },
  { id: 'game-stack', name: 'Game Stacks', description: 'Players from both teams in specific NFL game' },
  { id: 'bring-back', name: 'Bring-backs', description: 'Opposing WR/RB/TE with your primary stack for shootout upside' },
  { id: 'week17-stack', name: 'Week 17 Finals Stack', description: 'Game stacks specifically for Week 17 championship' },
  { id: 'onslaught-stack', name: 'Onslaught Stack', description: 'Loading up 4-5+ players from elite offense' },
  { id: 'skinny-stack', name: 'Skinny Stack', description: 'QB + 1 pass catcher from same team' },
  { id: 'double-stack', name: 'Double Stack', description: 'QB + 2 pass catchers from same team' },
  { id: 'super-stack', name: 'Super Stack', description: 'QB + 3+ pass catchers from same team' },
  { id: 'backdoor-stack', name: 'Backdoor Stack', description: 'Late-round QB with late-round WRs/TEs (cheap stack)' },
  { id: 'handcuffing', name: 'Handcuffing', description: 'Drafting starter and backup from same team' },
  { id: 'anti-correlation', name: 'Anti-Correlation', description: 'Avoid players competing for touches/snaps' },
  { id: 'unique-construction', name: 'Unique Construction', description: 'Build rare roster combinations in contest' }
];

const POPULAR_TEAMS = [
  "BUF", "KC", "SF", "PHI", "DAL", "DET", "CIN", "MIA", "MIN", "LAR", "BAL", "NYJ"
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

  console.log('📊 MockDraft render - draftState exists:', !!draftState);
  console.log('📊 MockDraft teams picks:', draftState?.teams && Array.isArray(draftState.teams) ? draftState.teams.map((t: any) => ({ id: t.id, name: t.name, picks: Array.isArray(t.picks) ? t.picks.length : 0 })) : null);
  console.log('📊 MockDraft showSetup:', showSetup);

  // Snake draft logic - using the correct formula
  const NUM_TEAMS = 12;
  
  function getSnakeTeamIndex(pickNumber: number, teams = 12): number {
    // pickNumber is 1-based (1–240)
    const round = Math.floor((pickNumber - 1) / teams);
    const posInRound = (pickNumber - 1) % teams;
    return round % 2 === 0
      ? posInRound + 1        // left to right
      : teams - posInRound;   // right to left
  }

  // Calculate if it's user's turn using the server's picks array as source of truth
  const allPicks = draftState?.allPicks;
  const totalPicks = (allPicks && Array.isArray(allPicks)) ? allPicks.length : 0;
  const nextPickNumber = totalPicks + 1; // 1-based pick number
  const teamPickingNow = getSnakeTeamIndex(nextPickNumber, 12);
  const userTeamNumber = draftState ? draftState.userTeamIndex + 1 : 0;
  const isUserTurn = !!draftState && 
    teamPickingNow === userTeamNumber && 
    draftState.status === "active" &&
    totalPicks < 240;
    
  // Show enhanced notification when it's user's turn
  if (isUserTurn && draftState.timeRemaining) {
    console.log(`🚨 YOUR TURN! ${draftState.timeRemaining}s remaining to pick!`);
  }
  
  // Move filteredPlayers before logging to avoid initialization error
  const filteredPlayers = useMemo(() => {
    if (!draftState?.playerPool || !Array.isArray(draftState.playerPool)) return [];
    if (!draftState?.teams || !Array.isArray(draftState.teams)) return draftState.playerPool.slice(0, 75);
    
    // Get all drafted player IDs from all teams
    const draftedPlayerIds = new Set();
    draftState.teams.forEach((team: any) => {
      if (team?.picks && Array.isArray(team.picks)) {
        team.picks.forEach((pick: any) => {
          if (pick?.playerId) draftedPlayerIds.add(pick.playerId);
        });
      }
    });
    
    return draftState.playerPool
      .filter(player => player && !draftedPlayerIds.has(player.id)) // Remove drafted players
      .filter(player => {
        if (!player) return false;
        const search = (searchTerm || "").trim().toLowerCase();
        const matchesSearch = !search ||
          (player.name && player.name.toLowerCase().includes(search)) ||
          (player.team && player.team.toLowerCase().includes(search));
        const matchesPosition =
          selectedPosition === "ALL" || player.position === selectedPosition;
        return matchesSearch && matchesPosition;
      })
      .sort((a, b) => {
        // Sort by ADP: lower is better, 0 goes to end
        if (a.adp === 0 && b.adp > 0) return 1;
        if (a.adp > 0 && b.adp === 0) return -1;
        if (a.adp === 0 && b.adp === 0) return a.name.localeCompare(b.name);
        return a.adp - b.adp;
      })
      .slice(0, 75); // Show 75 players at a time for better scrolling
  }, [draftState?.playerPool, draftState?.teams, searchTerm, selectedPosition]);

  console.log('🎯 User turn check:', {
    totalPicks,
    nextPickNumber,
    teamPickingNow,
    userTeamNumber,
    isUserTurn,
    status: draftState?.status,
    timeRemaining: draftState?.timeRemaining,
    availablePlayers: Array.isArray(filteredPlayers) ? filteredPlayers.length : 0,
    allPicksArrayLength: (draftState?.allPicks && Array.isArray(draftState.allPicks)) ? draftState.allPicks.length : 0,
    serverHas23Picks: "should be 23 from server"
  });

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
      console.log('🚀 Initial teams:', state.teams && Array.isArray(state.teams) ? state.teams.map((t: any) => ({ id: t.id, name: t.name, picks: Array.isArray(t.picks) ? t.picks.length : 0 })) : []);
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
          roomCode: draftState.sessionId,
          playerId: player.id,
          userId: "user"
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
        
        console.log('📊 Poll - picks:', roomData.picks?.length || 0, 'currentPick:', roomData.currentPick);
        if (roomData.picks?.length > 0) {
          console.log('📊 Latest picks:', roomData.picks.slice(-3).map((p: any) => `${p.playerName} (${p.position})`));
        }
        
        setDraftState(prev => {
          if (!prev) return prev;
          
          // Group picks by team - fix team assignment bug
          const picksByTeam: { [teamId: number]: any[] } = {};
          roomData.picks?.forEach((pick: any) => {
            const teamId = pick.team; // Use server's team assignment directly
            if (!picksByTeam[teamId]) {
              picksByTeam[teamId] = [];
            }
            picksByTeam[teamId].push(pick);
          });
          
          // Update teams with their picks - ensure user team gets their picks
          const updatedTeams = prev.teams.map(team => ({
            ...team,
            picks: picksByTeam[team.id] || []
          }));
          
          console.log('🔄 MockDraft updated teams:', updatedTeams.map(t => ({ id: t.id, picks: Array.isArray(t.picks) ? t.picks.length : 0 })));
          console.log('🔄 MockDraft state update - total picks:', updatedTeams.reduce((sum, t) => sum + (Array.isArray(t.picks) ? t.picks.length : 0), 0));
          
          return {
            ...prev,
            teams: updatedTeams,
            currentPick: roomData.currentPick ?? prev.currentPick,
            currentTeam: roomData.currentTeam ?? prev.currentTeam,
            status: roomData.status ?? prev.status,
            timeRemaining: roomData.timeRemaining ?? prev.timeRemaining,
            allPicks: roomData.picks || [] // Always sync from server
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
    if (!draftState?.sessionId) return;
    try {
      const res = await fetch(`/api/draft/export/${draftState.sessionId}`);
      const csvData = await res.text();
      const blob = new Blob([csvData], { type: "text/csv" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `draft_${draftState.sessionId}_${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Export failed:', error);
    }
  }

  function navigateToReview() {
    if (draftState?.sessionId) {
      window.location.href = `/draft-review/${draftState.sessionId}`;
    }
  }

  async function handleSaveAndExit() {
    if (!draftState?.sessionId) return;
    
    try {
      const response = await fetch("/api/draft/save-exit", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          sessionId: draftState.sessionId,
        }),
      });

      if (response.ok) {
        const result = await response.json();
        alert(`Draft saved successfully! You can resume from pick ${(draftState.allPicks?.length || 0) + 1}.`);
        // Return to setup page
        setDraftState(null);
        setShowSetup(true);
      } else {
        console.error("Failed to save draft");
        alert("Failed to save draft. Please try again.");
      }
    } catch (error) {
      console.error("Save draft error:", error);
      alert("Failed to save draft. Please try again.");
    }
  }

  // --- Player highlighting ---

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

  // --- Enhanced Setup form ---
  if (!draftState || showSetup) {
    return (
      <div className="min-h-screen p-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-8">
            <h1 className="text-5xl font-bold gradient-text mb-4">Mock Draft Simulator Pro</h1>
            <p className="text-xl text-muted-foreground">Fantasy Football Draft Experience</p>
          </div>

          {/* Resume Draft Section */}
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
                {/* Draft Position */}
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

                {/* Start Draft Button */}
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

  // Draft interface
  return (
    <div className="min-h-screen p-6">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-6">
          <h1 className="text-4xl font-bold gradient-text mb-2">Mock Draft Simulator Pro</h1>
          <p className="text-muted-foreground">Draft Position: {draftState.userTeamIndex + 1} | Pick {nextPickNumber}/240</p>
        </div>

        {/* Main Draft Interface */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Draft Board */}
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

          {/* Player Pool */}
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

        {/* Draft Controls */}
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

function getPositionColor(position: string) {
  switch (position) {
    case 'QB': return 'bg-green-500/20 border-green-500';
    case 'RB': return 'bg-red-500/20 border-red-500';
    case 'WR': return 'bg-yellow-500/20 border-yellow-500';
    case 'TE': return 'bg-blue-500/20 border-blue-500';
    default: return 'bg-gray-500/20 border-gray-500';
  }
}
      
      // Handle both "TEAM vs TEAM" and "TEAM@TEAM" formats
      let teams = [];
      if (matchup.includes(" vs ")) {
        teams = matchup.split(" vs ").map(t => (t || "").trim().toUpperCase());
      } else if (matchup.includes("@")) {
        teams = matchup.split("@").map(t => (t || "").trim().toUpperCase());
      } else {
        return false;
      }
      
      return teams.includes(playerTeam);
    });

    // Get all teammates already drafted
    const teammates = userTeam.picks.filter((pick: any) => {
      if (!pick) return false;
      const pickTeam = (pick.playerTeam || pick.team || "").toString().toUpperCase().trim();
      return pickTeam === playerTeam;
    });

    const hasTeammate = Array.isArray(teammates) ? teammates.length > 0 : false;
    const teamPositions = Array.isArray(teammates) ? teammates.map((pick: any) => pick.position) : [];

    // Build detailed stack information
    const stackDetails = [];
    
    // If this is a QB, show what skill positions they would stack with
    if (player.position === 'QB' && Array.isArray(teammates) && teammates.length > 0) {
      const skillPositions = teammates.filter((pick: any) => ['WR', 'RB', 'TE'].includes(pick.position));
      if (skillPositions.length > 0) {
        const positionCounts = skillPositions.reduce((acc: any, pick: any) => {
          acc[pick.position] = (acc[pick.position] || 0) + 1;
          return acc;
        }, {});
        
        const stackString = Object.entries(positionCounts)
          .map(([pos, count]) => `${count}${pos}`)
          .join(',');
        stackDetails.push(`QB+${stackString}`);
      }
    }

    // If this is a skill position, show QB stack potential
    if (['WR', 'RB', 'TE'].includes(player.position)) {
      const qbOnTeam = teammates.find((pick: any) => pick.position === 'QB');
      if (qbOnTeam) {
        const skillPositions = [...teammates.filter((pick: any) => ['WR', 'RB', 'TE'].includes(pick.position)), {position: player.position}];
        const positionCounts = skillPositions.reduce((acc: any, pick: any) => {
          acc[pick.position] = (acc[pick.position] || 0) + 1;
          return acc;
        }, {});
        
        const stackString = Object.entries(positionCounts)
          .map(([pos, count]) => `${count}${pos}`)
          .join(',');
        stackDetails.push(`QB+${stackString}`);
      } else {
        // Show what the stack would be if they draft a QB later
        const skillPositions = [...teammates.filter((pick: any) => ['WR', 'RB', 'TE'].includes(pick.position)), {position: player.position}];
        const positionCounts = skillPositions.reduce((acc: any, pick: any) => {
          acc[pick.position] = (acc[pick.position] || 0) + 1;
          return acc;
        }, {});
        
        const stackString = Object.entries(positionCounts)
          .map(([pos, count]) => `${count}${pos}`)
          .join(',');
        stackDetails.push(`Stack: ${stackString}`);
      }
    }

    // Enhanced positional stacking system for all positions
    let stackingInfo = null;
    
    if (player.position === 'RB') {
      // RB Handcuff detection
      const starterOnTeam = teammates.find((pick: any) => 
        pick.position === 'RB' && 
        pick.adp && pick.adp < player.adp
      );
      
      if (starterOnTeam) {
        const starterFirstName = starterOnTeam.playerName.split(' ')[0];
        const starterLastName = starterOnTeam.playerName.split(' ').slice(-1)[0];
        stackingInfo = {
          type: 'handcuff',
          relationship: 'RB Handcuff',
          targetName: `${starterFirstName.charAt(0)}.${starterLastName}`,
          badge: `🔗 Handcuff to ${starterFirstName.charAt(0)}.${starterLastName}`,
          highlight: 'handcuff-highlight'
        };
      } else {
        const potentialHandcuffs = filteredPlayers.filter((p: Player) => 
          p.position === 'RB' && p.team === player.team && p.id !== player.id && 
          p.adp && player.adp && p.adp > player.adp
        );
        
        if (Array.isArray(potentialHandcuffs) && potentialHandcuffs.length > 0) {
          const bestHandcuff = potentialHandcuffs.sort((a, b) => (a.adp || 999) - (b.adp || 999))[0];
          const handcuffFirstName = bestHandcuff.name.split(' ')[0];
          const handcuffLastName = bestHandcuff.name.split(' ').slice(-1)[0];
          stackingInfo = {
            type: 'starter',
            relationship: 'RB Starter',
            targetName: `${handcuffFirstName.charAt(0)}.${handcuffLastName}`,
            badge: `⚡ ${handcuffFirstName.charAt(0)}.${handcuffLastName} Available`,
            highlight: 'starter-highlight'
          };
        }
      }
    } else if (['WR', 'RB', 'TE'].includes(player.position)) {
      // QB-Skill Position Stacking
      const qbOnTeam = teammates.find((pick: any) => pick.position === 'QB');
      
      if (qbOnTeam) {
        const qbFirstName = qbOnTeam.playerName.split(' ')[0];
        const qbLastName = qbOnTeam.playerName.split(' ').slice(-1)[0];
        stackingInfo = {
          type: 'skill-stack',
          relationship: `${player.position}-QB Stack`,
          targetName: `${qbFirstName.charAt(0)}.${qbLastName}`,
          badge: `🎯 Stack with ${qbFirstName.charAt(0)}.${qbLastName}`,
          highlight: 'qb-stack-highlight'
        };
      }
    } else if (player.position === 'QB') {
      // QB looking at skill position teammates
      const skillPositions = teammates.filter((pick: any) => ['WR', 'RB', 'TE'].includes(pick.position));
      
      if (skillPositions.length > 0) {
        const positionCounts = skillPositions.reduce((acc: any, pick: any) => {
          acc[pick.position] = (acc[pick.position] || 0) + 1;
          return acc;
        }, {});
        
        const stackString = Object.entries(positionCounts)
          .map(([pos, count]) => `${count}${pos}`)
          .join(',');
        
        stackingInfo = {
          type: 'qb-with-weapons',
          relationship: 'QB with Weapons',
          targetName: stackString,
          badge: `🚀 QB+${stackString}`,
          highlight: 'qb-weapons-highlight'
        };
      } else {
        // Show available skill positions to stack with
        const availableSkillPositions = filteredPlayers.filter((p: Player) => 
          ['WR', 'RB', 'TE'].includes(p.position) && p.team === player.team
        );
        
        if (Array.isArray(availableSkillPositions) && availableSkillPositions.length > 0) {
          const bestSkillPlayer = availableSkillPositions.sort((a, b) => (a.adp || 999) - (b.adp || 999))[0];
          const skillFirstName = bestSkillPlayer.name.split(' ')[0];
          const skillLastName = bestSkillPlayer.name.split(' ').slice(-1)[0];
          stackingInfo = {
            type: 'qb-stack-opportunity',
            relationship: 'Stack Opportunity',
            targetName: `${skillFirstName.charAt(0)}.${skillLastName}`,
            badge: `🎯 Stack with ${skillFirstName.charAt(0)}.${skillLastName}`,
            highlight: 'stack-opportunity-highlight'
          };
        }
      }
    }

    // Has Opposing W17 Player
    const opposingTeam = getOpposingTeamW17(playerTeam);
    const hasOpposingPlayer = userTeam.picks.some((pick: any) => {
      if (!pick) return false;
      const pickTeam = (pick.playerTeam || pick.team || "").toString().toUpperCase().trim();
      return pickTeam === opposingTeam;
    });

    return { 
      hasTeammate, 
      teammates, 
      stackDetails, 
      stackingInfo,
      hasOpposingPlayer,
      opposingTeam,
      w17MatchupHighlight: (setupOptions.enabledW17Matchups || []).some(matchup => 
        matchup.includes(playerTeam) || (opposingTeam && matchup.includes(opposingTeam))
      )
    };
  }

  // --- Enhanced Setup form ---
  if (!draftState || showSetup) {
    return (
      <div className="min-h-screen p-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-8">
            <h1 className="text-5xl font-bold gradient-text mb-4">Mock Draft Simulator Pro</h1>
            <p className="text-xl text-muted-foreground">Professional Fantasy Football Draft Experience</p>
          </div>

          {/* Resume Draft Section */}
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
                {/* Draft Position */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-3">
                      Draft Position (1-12)
                    </label>
                    <select
                      value={setupOptions.draftPosition}
                      onChange={(e) => setSetupOptions(prev => ({ ...prev, draftPosition: parseInt(e.target.value) }))}
                      className="modern-input w-full"
                    >
                      {Array.from({ length: 12 }, (_, i) => (
                        <option key={i + 1} value={i + 1}>
                          Position {i + 1} {i + 1 <= 3 ? '(Early)' : i + 1 <= 9 ? '(Middle)' : '(Late)'}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Core Draft Strategies */}
                <div>
                  <label className="block text-lg font-semibold text-foreground mb-4">
                    Core Draft Strategies
                  </label>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {AVAILABLE_STRATEGIES.map((strategy) => (
                      <div key={strategy.id} className="glass-card p-3 hover:border-primary/50 transition-all duration-300">
                        <label className="flex items-start space-x-3 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={setupOptions.enabledStrategies.includes(strategy.id)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSetupOptions(prev => ({
                                  ...prev,
                                  enabledStrategies: [...prev.enabledStrategies, strategy.id]
                                }));
                              } else {
                                setSetupOptions(prev => ({
                                  ...prev,
                                  enabledStrategies: prev.enabledStrategies.filter(s => s !== strategy.id)
                                }));
                              }
                            }}
                            className="mt-1 h-4 w-4 text-primary focus:ring-primary border-border rounded"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="text-sm font-medium text-white">
                              {strategy.name}
                            </div>
                            <div className="text-xs text-gray-300 mt-1">
                              {strategy.description}
                            </div>
                          </div>
                        </label>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Wide Receiver-Heavy Strategies */}
                <div>
                  <label className="block text-lg font-semibold text-foreground mb-4">
                    Wide Receiver-Heavy Strategies
                  </label>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {WR_HEAVY_STRATEGIES.map((strategy) => (
                      <div key={strategy.id} className="glass-card p-3 hover:border-primary/50 transition-all duration-300">
                        <label className="flex items-start space-x-3 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={setupOptions.enabledStrategies.includes(strategy.id)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSetupOptions(prev => ({
                                  ...prev,
                                  enabledStrategies: [...prev.enabledStrategies, strategy.id]
                                }));
                              } else {
                                setSetupOptions(prev => ({
                                  ...prev,
                                  enabledStrategies: prev.enabledStrategies.filter(s => s !== strategy.id)
                                }));
                              }
                            }}
                            className="mt-1 h-4 w-4 text-primary focus:ring-primary border-border rounded"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="text-sm font-medium text-white">
                              {strategy.name}
                            </div>
                            <div className="text-xs text-gray-300 mt-1">
                              {strategy.description}
                            </div>
                          </div>
                        </label>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Correlation & Stacking Strategies */}
                <div>
                  <label className="block text-lg font-semibold text-foreground mb-4">
                    Correlation & Stacking Strategies
                  </label>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {STACKING_STRATEGIES.map((strategy) => (
                      <div key={strategy.id} className="glass-card p-3 hover:border-primary/50 transition-all duration-300">
                        <label className="flex items-start space-x-3 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={setupOptions.enabledStrategies.includes(strategy.id)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSetupOptions(prev => ({
                                  ...prev,
                                  enabledStrategies: [...prev.enabledStrategies, strategy.id]
                                }));
                              } else {
                                setSetupOptions(prev => ({
                                  ...prev,
                                  enabledStrategies: prev.enabledStrategies.filter(s => s !== strategy.id)
                                }));
                              }
                            }}
                            className="mt-1 h-4 w-4 text-primary focus:ring-primary border-border rounded"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="text-sm font-medium text-white">
                              {strategy.name}
                            </div>
                            <div className="text-xs text-gray-300 mt-1">
                              {strategy.description}
                            </div>
                          </div>
                        </label>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Team Stacks */}
                <div>
                  <label className="block text-lg font-semibold text-foreground mb-4">
                    Elite Offensive Teams for Stacking
                  </label>
                  <p className="text-sm text-white mb-4">
                    High-powered offenses ideal for team stacks, game stacks, and onslaught strategies
                  </p>
                  
                  {/* AFC Conference */}
                  <div className="mb-6">
                    <h4 className="text-md font-medium text-primary mb-3">AFC Conference</h4>
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                      {/* AFC East */}
                      <div className="space-y-2">
                        <h5 className="text-sm font-semibold text-muted-foreground border-b border-border pb-1">AFC East</h5>
                        {['BUF', 'MIA', 'NYJ', 'NE'].map((team) => (
                          <div
                            key={team}
                            className={`team-stack-badge cursor-pointer text-center text-sm transition-all duration-300 ${
                              setupOptions.enabledTeamStacks.includes(team)
                                ? 'border-primary bg-primary/20 text-primary'
                                : 'hover:border-primary/50'
                            }`}
                            onClick={() => {
                              if (setupOptions.enabledTeamStacks.includes(team)) {
                                setSetupOptions(prev => ({
                                  ...prev,
                                  enabledTeamStacks: prev.enabledTeamStacks.filter(t => t !== team)
                                }));
                              } else {
                                setSetupOptions(prev => ({
                                  ...prev,
                                  enabledTeamStacks: [...prev.enabledTeamStacks, team]
                                }));
                              }
                            }}
                          >
                            {team}
                          </div>
                        ))}
                      </div>
                      
                      {/* AFC North */}
                      <div className="space-y-2">
                        <h5 className="text-sm font-semibold text-gray-600 border-b border-gray-200 pb-1">AFC North</h5>
                        {['BAL', 'CIN', 'CLE', 'PIT'].map((team) => (
                          <div
                            key={team}
                            className={`p-2 border rounded cursor-pointer text-center text-sm transition-colors ${
                              setupOptions.enabledTeamStacks.includes(team)
                                ? 'border-blue-500 bg-blue-50'
                                : 'border-gray-200 hover:border-blue-300'
                            }`}
                            onClick={() => {
                              if (setupOptions.enabledTeamStacks.includes(team)) {
                                setSetupOptions(prev => ({
                                  ...prev,
                                  enabledTeamStacks: prev.enabledTeamStacks.filter(t => t !== team)
                                }));
                              } else {
                                setSetupOptions(prev => ({
                                  ...prev,
                                  enabledTeamStacks: [...prev.enabledTeamStacks, team]
                                }));
                              }
                            }}
                          >
                            {team}
                          </div>
                        ))}
                      </div>
                      
                      {/* AFC South */}
                      <div className="space-y-2">
                        <h5 className="text-sm font-semibold text-gray-600 border-b border-gray-200 pb-1">AFC South</h5>
                        {['HOU', 'IND', 'JAX', 'TEN'].map((team) => (
                          <div
                            key={team}
                            className={`p-2 border rounded cursor-pointer text-center text-sm transition-colors ${
                              setupOptions.enabledTeamStacks.includes(team)
                                ? 'border-blue-500 bg-blue-50'
                                : 'border-gray-200 hover:border-blue-300'
                            }`}
                            onClick={() => {
                              if (setupOptions.enabledTeamStacks.includes(team)) {
                                setSetupOptions(prev => ({
                                  ...prev,
                                  enabledTeamStacks: prev.enabledTeamStacks.filter(t => t !== team)
                                }));
                              } else {
                                setSetupOptions(prev => ({
                                  ...prev,
                                  enabledTeamStacks: [...prev.enabledTeamStacks, team]
                                }));
                              }
                            }}
                          >
                            {team}
                          </div>
                        ))}
                      </div>
                      
                      {/* AFC West */}
                      <div className="space-y-2">
                        <h5 className="text-sm font-semibold text-gray-600 border-b border-gray-200 pb-1">AFC West</h5>
                        {['KC', 'LAC', 'DEN', 'LV'].map((team) => (
                          <div
                            key={team}
                            className={`p-2 border rounded cursor-pointer text-center text-sm transition-colors ${
                              setupOptions.enabledTeamStacks.includes(team)
                                ? 'border-blue-500 bg-blue-50'
                                : 'border-gray-200 hover:border-blue-300'
                            }`}
                            onClick={() => {
                              if (setupOptions.enabledTeamStacks.includes(team)) {
                                setSetupOptions(prev => ({
                                  ...prev,
                                  enabledTeamStacks: prev.enabledTeamStacks.filter(t => t !== team)
                                }));
                              } else {
                                setSetupOptions(prev => ({
                                  ...prev,
                                  enabledTeamStacks: [...prev.enabledTeamStacks, team]
                                }));
                              }
                            }}
                          >
                            {team}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* NFC Conference */}
                  <div>
                    <h4 className="text-md font-medium text-red-700 mb-3">NFC Conference</h4>
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                      {/* NFC East */}
                      <div className="space-y-2">
                        <h5 className="text-sm font-semibold text-gray-600 border-b border-gray-200 pb-1">NFC East</h5>
                        {['DAL', 'PHI', 'NYG', 'WAS'].map((team) => (
                          <div
                            key={team}
                            className={`p-2 border rounded cursor-pointer text-center text-sm transition-colors ${
                              setupOptions.enabledTeamStacks.includes(team)
                                ? 'border-blue-500 bg-blue-50'
                                : 'border-gray-200 hover:border-blue-300'
                            }`}
                            onClick={() => {
                              if (setupOptions.enabledTeamStacks.includes(team)) {
                                setSetupOptions(prev => ({
                                  ...prev,
                                  enabledTeamStacks: prev.enabledTeamStacks.filter(t => t !== team)
                                }));
                              } else {
                                setSetupOptions(prev => ({
                                  ...prev,
                                  enabledTeamStacks: [...prev.enabledTeamStacks, team]
                                }));
                              }
                            }}
                          >
                            {team}
                          </div>
                        ))}
                      </div>
                      
                      {/* NFC North */}
                      <div className="space-y-2">
                        <h5 className="text-sm font-semibold text-gray-600 border-b border-gray-200 pb-1">NFC North</h5>
                        {['DET', 'GB', 'MIN', 'CHI'].map((team) => (
                          <div
                            key={team}
                            className={`p-2 border rounded cursor-pointer text-center text-sm transition-colors ${
                              setupOptions.enabledTeamStacks.includes(team)
                                ? 'border-blue-500 bg-blue-50'
                                : 'border-gray-200 hover:border-blue-300'
                            }`}
                            onClick={() => {
                              if (setupOptions.enabledTeamStacks.includes(team)) {
                                setSetupOptions(prev => ({
                                  ...prev,
                                  enabledTeamStacks: prev.enabledTeamStacks.filter(t => t !== team)
                                }));
                              } else {
                                setSetupOptions(prev => ({
                                  ...prev,
                                  enabledTeamStacks: [...prev.enabledTeamStacks, team]
                                }));
                              }
                            }}
                          >
                            {team}
                          </div>
                        ))}
                      </div>
                      
                      {/* NFC South */}
                      <div className="space-y-2">
                        <h5 className="text-sm font-semibold text-gray-600 border-b border-gray-200 pb-1">NFC South</h5>
                        {['ATL', 'NO', 'TB', 'CAR'].map((team) => (
                          <div
                            key={team}
                            className={`p-2 border rounded cursor-pointer text-center text-sm transition-colors ${
                              setupOptions.enabledTeamStacks.includes(team)
                                ? 'border-blue-500 bg-blue-50'
                                : 'border-gray-200 hover:border-blue-300'
                            }`}
                            onClick={() => {
                              if (setupOptions.enabledTeamStacks.includes(team)) {
                                setSetupOptions(prev => ({
                                  ...prev,
                                  enabledTeamStacks: prev.enabledTeamStacks.filter(t => t !== team)
                                }));
                              } else {
                                setSetupOptions(prev => ({
                                  ...prev,
                                  enabledTeamStacks: [...prev.enabledTeamStacks, team]
                                }));
                              }
                            }}
                          >
                            {team}
                          </div>
                        ))}
                      </div>
                      
                      {/* NFC West */}
                      <div className="space-y-2">
                        <h5 className="text-sm font-semibold text-gray-600 border-b border-gray-200 pb-1">NFC West</h5>
                        {['SF', 'LAR', 'SEA', 'ARI'].map((team) => (
                          <div
                            key={team}
                            className={`p-2 border rounded cursor-pointer text-center text-sm transition-colors ${
                              setupOptions.enabledTeamStacks.includes(team)
                                ? 'border-blue-500 bg-blue-50'
                                : 'border-gray-200 hover:border-blue-300'
                            }`}
                            onClick={() => {
                              if (setupOptions.enabledTeamStacks.includes(team)) {
                                setSetupOptions(prev => ({
                                  ...prev,
                                  enabledTeamStacks: prev.enabledTeamStacks.filter(t => t !== team)
                                }));
                              } else {
                                setSetupOptions(prev => ({
                                  ...prev,
                                  enabledTeamStacks: [...prev.enabledTeamStacks, team]
                                }));
                              }
                            }}
                          >
                            {team}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Week 17 Matchups */}
                <div>
                  <label className="block text-lg font-semibold text-foreground mb-4">
                    Week 17 Championship Matchups
                  </label>
                  <p className="text-sm text-white mb-4">
                    Target players from high-scoring Week 17 matchups for championship potential
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {[
                      { teams: 'WAS vs DAL', label: 'NFC East Rivalry', note: 'Division title implications' },
                      { teams: 'MIN vs DET', label: 'NFC North Battle', note: 'Division crown at stake' },
                      { teams: 'KC vs DEN', label: 'AFC West Clash', note: 'Mahomes vs Broncos' },
                      { teams: 'CLE vs PIT', label: 'AFC North Rivalry', note: 'Divisional showdown' },
                      { teams: 'IND vs JAX', label: 'AFC South Battle', note: 'Division title stakes' },
                      { teams: 'MIA vs TB', label: 'Cross-Conference', note: 'High-scoring potential' },
                      { teams: 'NYJ vs NE', label: 'AFC East Rivalry', note: 'Season finale rivalry' },
                      { teams: 'TEN vs NO', label: 'Cross-Conference', note: 'Offensive showcase' },
                      { teams: 'BUF vs PHI', label: 'Cross-Conference', note: 'Elite offenses clash' },
                      { teams: 'SF vs CHI', label: 'Cross-Conference', note: 'Weather factor' },
                      { teams: 'ATL vs LAR', label: 'Cross-Conference', note: 'High-scoring potential' },
                      { teams: 'CAR vs SEA', label: 'Cross-Conference', note: 'Playoff positioning' },
                      { teams: 'CIN vs ARI', label: 'Cross-Conference', note: 'Offensive firepower' },
                      { teams: 'GB vs BAL', label: 'Cross-Conference', note: 'Elite QBs face off' },
                      { teams: 'HOU vs LAC', label: 'Cross-Conference', note: 'Young stars showcase' },
                      { teams: 'LV vs NYG', label: 'Cross-Conference', note: 'Wild card implications' }
                    ].map((matchup, index) => (
                      <div key={index} className={`glass-card p-3 cursor-pointer transition-all duration-300 ${
                        setupOptions.enabledW17Matchups.includes(matchup.teams)
                          ? 'border-primary bg-primary/20 text-white'
                          : 'hover:border-primary/50'
                      }`}>
                        <label className="flex items-start space-x-3 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={setupOptions.enabledW17Matchups.includes(matchup.teams)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSetupOptions(prev => ({
                                  ...prev,
                                  enabledW17Matchups: [...prev.enabledW17Matchups, matchup.teams]
                                }));
                              } else {
                                setSetupOptions(prev => ({
                                  ...prev,
                                  enabledW17Matchups: prev.enabledW17Matchups.filter(m => m !== matchup.teams)
                                }));
                              }
                            }}
                            className="mt-1 h-4 w-4 text-primary focus:ring-primary border-border rounded"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="text-sm font-medium text-white">
                              {matchup.teams}
                            </div>
                            <div className="text-xs text-primary font-medium">
                              {matchup.label}
                            </div>
                            <div className="text-xs text-gray-300 mt-1">
                              {matchup.note}
                            </div>
                          </div>
                        </label>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-6 border-t border-gray-200">
                  <Button
                    onClick={handleStartDraft}
                    disabled={isLoading}
                    className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-bold py-4 px-8 rounded-lg text-lg"
                  >
                    {isLoading ? "Starting Draft..." : "Start Advanced Mock Draft"}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // --- Draft Room ---
  return (
    <div className="min-h-screen">
      {/* Header */}
      <div className="glass-card border-b border-border/30 p-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold gradient-text">Mock Draft Simulator Pro</h1>
            <p className="text-sm text-muted-foreground">
              Round {Math.ceil((totalPicks + 1) / 12)} • Pick {totalPicks + 1}/240
            </p>
          </div>
          <div className="flex items-center gap-3">
            {isUserTurn && (
              <div className="flex items-center gap-3">
                <div className="modern-button primary animate-pulse text-sm px-4 py-2">
                  YOUR TURN TO PICK!
                </div>
                {draftState.timeRemaining && draftState.timeRemaining > 0 && (
                  <div className={`modern-button text-sm px-3 py-2 ${draftState.timeRemaining <= 10 ? 'timer-critical' : ''}`}>
                    {draftState.timeRemaining}s LEFT
                  </div>
                )}
              </div>
            )}
            <Button className="modern-button" size="sm" onClick={handleSaveAndExit}>
              Save & Exit
            </Button>
            <Button className="modern-button" size="sm" onClick={handleExport}>
              Export CSV
            </Button>
          </div>
        </div>
      </div>
      <div className="max-w-7xl mx-auto p-4 grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Draft Board - DraftKings Style Grid */}
        <div className="lg:col-span-2 space-y-4">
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
                <div className="min-w-[900px]">
                  {/* Team Headers */}
                  <div className="grid grid-cols-13 gap-1 glass-card p-2">
                    <div className="text-xs font-bold text-center text-foreground">Round</div>
                    {draftState.teams.map((team, index) => {
                      const currentPickIndex = totalPicks; // 0-based index for next pick
                      const currentTeamIndex = getSnakeTeamIndex(currentPickIndex);
                      const isCurrentTeam = currentTeamIndex === index;
                      const isUserTeam = team.isUser;
                      return (
                        <div
                          key={team.id}
                          className={`text-center p-2 rounded-lg text-xs font-bold glass-card ${
                            isUserTeam 
                              ? 'border-primary bg-primary/20 text-primary' 
                              : isCurrentTeam
                              ? 'border-accent bg-accent/20 text-accent-foreground'
                              : 'border-border/30 text-foreground'
                          }`}
                        >
                          <div className="truncate">{team.name}</div>
                          <div className="text-xs mt-1">
                            {isCurrentTeam && <span className="strategy-badge">PICKING</span>}
                            {isUserTeam && !isCurrentTeam && <span className="team-stack-badge">YOU</span>}
                          </div>
                          <div className="text-xs mt-1 opacity-75 space-x-1">
                            <span className="position-badge position-qb">{team.picks.filter((p: any) => p.position === "QB").length}</span>
                            <span className="position-badge position-rb">{team.picks.filter((p: any) => p.position === "RB").length}</span>
                            <span className="position-badge position-wr">{team.picks.filter((p: any) => p.position === "WR").length}</span>
                            <span className="position-badge position-te">{team.picks.filter((p: any) => p.position === "TE").length}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Draft Grid - 20 Rounds with proper snake order */}
                  <div className="p-2 space-y-1">
                    {Array.from({ length: 20 }, (_, roundIndex) => {
                      const round = roundIndex + 1;
                      
                      return (
                        <div key={`round-${round}`} className="grid grid-cols-13 gap-1">
                          {/* Round number */}
                          <div className="flex items-center justify-center glass-card text-xs font-bold h-16 rounded-lg gradient-text">
                            {round}
                          </div>
                          
                          {/* Draft slots arranged by team columns (1-12) but filled with snake-ordered picks */}
                          {Array.from({ length: 12 }, (_, teamColumnIndex) => {
                            const teamNumber = teamColumnIndex + 1; // Team 1-12 in columns
                            
                            // Find which pick number goes in this round/team slot
                            let pickNumber = 0;
                            for (let pick = 1; pick <= 240; pick++) {
                              const pickTeam = getSnakeTeamIndex(pick, 12);
                              const pickRound = Math.ceil(pick / 12);
                              if (pickTeam === teamNumber && pickRound === round) {
                                pickNumber = pick;
                                break;
                              }
                            }
                            
                            if (pickNumber === 0) return null; // No pick for this slot
                            const team = draftState.teams[teamNumber - 1];
                            // Find the actual pick made for this pick number
                            const pick = draftState?.allPicks?.find((p: any) => p.pick === pickNumber);
                            const isCurrentPick = totalPicks + 1 === pickNumber;
                            
                            // Position colors (DraftKings style)
                            const getPositionColor = (position: string) => {
                              switch(position) {
                                case 'QB': return 'bg-green-500 text-white';
                                case 'RB': return 'bg-red-500 text-white';
                                case 'WR': return 'bg-yellow-400 text-black';
                                case 'TE': return 'bg-blue-500 text-white';
                                default: return 'bg-gray-300 text-black';
                              }
                            };
                            
                            return (
                              <div
                                id={`pick-${pickNumber}`}
                                key={`round-${round}-team-${teamNumber}-pick-${pickNumber}`}
                                className={`
                                  h-16 border border-gray-300 text-xs p-1 overflow-hidden relative
                                  ${isCurrentPick && isUserTurn ? 'bg-red-200 border-red-500 border-2 animate-pulse' : 
                                    isCurrentPick ? 'bg-yellow-200 border-yellow-500 border-2' : 'bg-white'}
                                  ${team?.isUser ? 'border-blue-500 border-2' : ''}
                                `}
                              >
                                {/* Pick number in top left */}
                                <div className="absolute top-0 left-0 bg-gray-600 text-white text-[10px] px-1 rounded-br">
                                  #{pickNumber}
                                </div>
                                
                                {/* Team indicator in top right */}
                                <div className="absolute top-0 right-0 bg-blue-600 text-white text-[10px] px-1 rounded-bl">
                                  T{teamNumber}
                                </div>
                                
                                {/* Pick content */}
                                {pick ? (
                                  <div className="mt-3 text-center">
                                    <div className={`font-bold text-[10px] ${getPositionColor(pick.position)}`}>
                                      {pick.playerName}
                                    </div>
                                    <div className="text-[9px] text-gray-600">
                                      {pick.position} - {pick.playerTeam}
                                    </div>
                                  </div>
                                ) : (
                                  <div className="mt-6 text-center text-[10px]">
                                    {isCurrentPick ? (
                                      <div className="font-bold text-red-600 animate-pulse">
                                        {isUserTurn ? "YOUR PICK!" : "ON CLOCK"}
                                      </div>
                                    ) : (
                                      <div className="text-gray-400">Available</div>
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
              </div>
            </CardContent>
          </Card>
        </div>
        {/* Player Pool */}
        <div className="space-y-4">
          <Card className="glass-card">
            <CardHeader>
              <CardTitle className="gradient-text">Available Players</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Input
                  placeholder="Search players..."
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  className="modern-input w-full"
                />
                <div className="flex gap-2 flex-wrap">
                  {POSITIONS.map(position => (
                    <Button
                      key={position}
                      variant={selectedPosition === position ? "default" : "outline"}
                      size="sm"
                      onClick={() => setSelectedPosition(position)}
                      className={`modern-button text-xs ${selectedPosition === position ? 'primary' : ''}`}
                    >
                      {position}
                    </Button>
                  ))}
                </div>
              </div>
              
              {/* Draft completion notification */}
              {draftState?.status === 'completed' && (
                <div className="mb-4 p-4 bg-green-100 border border-green-400 rounded-lg">
                  <div className="text-green-800 font-bold text-lg mb-2">🎉 Draft Complete!</div>
                  <div className="text-green-700 mb-3">All 240 picks have been made. Review your draft performance and export your results.</div>
                  <div className="flex gap-2">
                    <Button onClick={handleExport} variant="outline" size="sm">
                      📊 Export CSV
                    </Button>
                    <Button onClick={navigateToReview} size="sm">
                      📈 Review Draft Grade
                    </Button>
                  </div>
                </div>
              )}

              <div className="space-y-3 max-h-96 overflow-y-auto">
                {Array.isArray(filteredPlayers) && filteredPlayers.map(player => {
                  if (!player) return null;
                  // Store in window for access in getPlayerHighlights
                  if (typeof window !== 'undefined') {
                    window.filteredPlayers = filteredPlayers;
                  }
                  const highlights = getPlayerHighlights(player);
                  return (
                    <div
                      key={player.id}
                      className={`player-card ${
                        highlights.hasTeammate || highlights.hasOpposingPlayer || highlights.stackingInfo
                          ? 'neon-border' 
                          : ''
                      } ${highlights.stackingInfo?.highlight || ''}`}
                      onClick={() => isUserTurn && handleDraftPick(player)}
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-3">
                              <span className={`position-badge position-${player.position.toLowerCase()}`}>
                                {player.position}
                              </span>
                              <div className="flex flex-col">
                                <span className="font-semibold text-white">{player.name}</span>
                                <span className="text-sm text-gray-300">{player.team} • ADP: {player.adp?.toFixed(1)}</span>
                              </div>
                            </div>
                          </div>
                          {isUserTurn && (
                            <button className="modern-button primary text-xs px-3 py-1">
                              DRAFT NOW
                            </button>
                          )}
                        </div>

                        {/* Enhanced Strategy badges */}
                        <div className="flex flex-wrap gap-2">
                          {highlights.stackDetails.map((stack, idx) => (
                            <span key={idx} className="strategy-badge">
                              {stack}
                            </span>
                          ))}
                          {highlights.stackingInfo && (
                            <span className={`strategy-badge ${
                              highlights.stackingInfo.type === 'handcuff' 
                                ? 'bg-gradient-to-r from-orange-500/30 to-red-500/30 border-orange-400 text-orange-200 shadow-lg shadow-orange-500/20' 
                                : highlights.stackingInfo.type === 'skill-stack'
                                ? 'bg-gradient-to-r from-green-500/30 to-emerald-500/30 border-green-400 text-green-200 shadow-lg shadow-green-500/20'
                                : highlights.stackingInfo.type === 'qb-with-weapons'
                                ? 'bg-gradient-to-r from-purple-500/30 to-pink-500/30 border-purple-400 text-purple-200 shadow-lg shadow-purple-500/20'
                                : highlights.stackingInfo.type === 'qb-stack-opportunity'
                                ? 'bg-gradient-to-r from-yellow-500/30 to-amber-500/30 border-yellow-400 text-yellow-200 shadow-lg shadow-yellow-500/20'
                                : 'bg-gradient-to-r from-blue-500/30 to-cyan-500/30 border-blue-400 text-blue-200 shadow-lg shadow-blue-500/20'
                            } font-semibold animate-pulse`}>
                              {highlights.stackingInfo.badge}
                            </span>
                          )}
                          {highlights.hasOpposingPlayer && highlights.opposingTeam && (
                            <span className="strategy-badge">
                              vs {highlights.opposingTeam}
                            </span>
                          )}
                          {highlights.teamPositions.length > 0 && !highlights.stackDetails.length && (
                            <span className="strategy-badge">
                              Team: {highlights.teamPositions.join(',')}
                            </span>
                          )}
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
    </div>
  );
}