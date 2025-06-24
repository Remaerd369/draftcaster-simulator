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

  console.log('📊 MockDraft render - draftState exists:', !!draftState);
  console.log('📊 MockDraft teams picks:', draftState?.teams?.map((t: any) => ({ id: t.id, name: t.name, picks: t.picks?.length || 0 })));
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
  const totalPicks = draftState?.allPicks?.length || 0;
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
    if (!draftState?.playerPool) return [];
    
    // Get all drafted player IDs from all teams
    const draftedPlayerIds = new Set();
    draftState.teams.forEach((team: any) => {
      team.picks?.forEach((pick: any) => {
        if (pick.playerId) draftedPlayerIds.add(pick.playerId);
      });
    });
    
    return draftState.playerPool
      .filter(player => !draftedPlayerIds.has(player.id)) // Remove drafted players
      .filter(player => {
        const search = searchTerm.trim().toLowerCase();
        const matchesSearch =
          player.name.toLowerCase().includes(search) ||
          (player.team || "").toLowerCase().includes(search);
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
    availablePlayers: filteredPlayers.length,
    allPicksArrayLength: draftState?.allPicks?.length,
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
          
          console.log('🔄 MockDraft updated teams:', updatedTeams.map(t => ({ id: t.id, picks: t.picks.length })));
          console.log('🔄 MockDraft state update - total picks:', updatedTeams.reduce((sum, t) => sum + t.picks.length, 0));
          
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
    if (!draftState?.setupOptions) return { stackBadges: [] };
    
    const { enabledTeamStacks, enabledW17Matchups } = draftState.setupOptions;
    const userTeam = draftState.teams[draftState.userTeamIndex];
    const playerTeam = (player.team || "").toUpperCase().trim();
    const stackBadges: any[] = [];

    // Get all user's drafted picks
    const userPicks = userTeam.picks || [];
    
    // Get teammates (same team picks)
    const teammates = userPicks.filter((pick: any) => {
      if (!pick) return false;
      const pickTeam = (pick.playerTeam || pick.team || "").toString().toUpperCase().trim();
      return pickTeam === playerTeam;
    });

    // 1. QB/SKILL POSITION STACK DETECTION
    if (player.position === 'QB' && teammates.length > 0) {
      const skillPositions = teammates.filter((pick: any) => ['WR', 'RB', 'TE'].includes(pick.position));
      if (skillPositions.length > 0) {
        const positionCounts = skillPositions.reduce((acc: any, pick: any) => {
          acc[pick.position] = (acc[pick.position] || 0) + 1;
          return acc;
        }, {});
        
        const stackParts = Object.entries(positionCounts)
          .map(([pos, count]) => `${count}${pos}`)
          .join(',');
        
        stackBadges.push({
          type: "QBStack",
          text: `Stack: QB+${stackParts}`,
          color: "gradient-blue-green",
          icon: "🎯",
          priority: 1
        });
      }
    }
    
    // For skill positions, check QB stack potential
    if (['WR', 'RB', 'TE'].includes(player.position)) {
      const qbOnTeam = teammates.find((pick: any) => pick.position === 'QB');
      if (qbOnTeam) {
        // Include this player in the stack calculation
        const allSkillPositions = [...teammates.filter((pick: any) => ['WR', 'RB', 'TE'].includes(pick.position)), {position: player.position}];
        const positionCounts = allSkillPositions.reduce((acc: any, pick: any) => {
          acc[pick.position] = (acc[pick.position] || 0) + 1;
          return acc;
        }, {});
        
        const stackParts = Object.entries(positionCounts)
          .map(([pos, count]) => `${count}${pos}`)
          .join(',');
          
        stackBadges.push({
          type: "QBStack",
          text: `Stack: QB+${stackParts}`,
          color: "gradient-blue-green", 
          icon: "🎯",
          priority: 1
        });
      } else if (teammates.length > 0) {
        // Show non-QB stack potential
        const allSkillPositions = [...teammates.filter((pick: any) => ['WR', 'RB', 'TE'].includes(pick.position)), {position: player.position}];
        const positionCounts = allSkillPositions.reduce((acc: any, pick: any) => {
          acc[pick.position] = (acc[pick.position] || 0) + 1;
          return acc;
        }, {});
        
        const stackParts = Object.entries(positionCounts)
          .map(([pos, count]) => `${count}${pos}`)
          .join(',');
          
        stackBadges.push({
          type: "TeamStack",
          text: `Stack: ${stackParts}`,
          color: "gradient-purple",
          icon: "⚡",
          priority: 4
        });
      }
    }

    // 2. HANDCUFF DETECTION (RB pairs)
    if (player.position === 'RB') {
      const rbTeammates = teammates.filter((pick: any) => pick.position === 'RB');
      
      if (rbTeammates.length > 0) {
        // Find starter (lowest ADP)
        const starter = rbTeammates.reduce((lowest: any, current: any) => {
          return (current.adp && (!lowest.adp || current.adp < lowest.adp)) ? current : lowest;
        }, rbTeammates[0]);
        
        if (starter && player.adp && starter.adp < player.adp) {
          // This player is the handcuff
          stackBadges.push({
            type: "Handcuff",
            text: `Handcuff: ${starter.playerName?.split(' ').pop() || starter.playerName}+${player.name.split(' ').pop()}`,
            color: "amber",
            icon: "🔗",
            priority: 3
          });
        } else if (starter && player.adp && starter.adp > player.adp) {
          // This player is the starter
          stackBadges.push({
            type: "Handcuff", 
            text: `Handcuff: ${player.name.split(' ').pop()}+${starter.playerName?.split(' ').pop() || starter.playerName}`,
            color: "amber",
            icon: "🔗",
            priority: 3
          });
        }
      }
    }

    // 3. WEEK 17 PLAYOFF MATCHUP DETECTION
    const w17OpposingTeams = enabledW17Matchups.map(matchup => {
      if (!matchup) return null;
      let teams = [];
      if (matchup.includes(" vs ")) {
        teams = matchup.split(" vs ").map(t => (t || "").trim().toUpperCase());
      } else if (matchup.includes("@")) {
        teams = matchup.split("@").map(t => (t || "").trim().toUpperCase());
      }
      
      if (teams.includes(playerTeam)) {
        const opposingTeam = teams.find(t => t !== playerTeam);
        return { matchup, opposingTeam };
      }
      return null;
    }).filter(Boolean);

    if (w17OpposingTeams.length > 0) {
      w17OpposingTeams.forEach(({ matchup, opposingTeam }) => {
        const hasOpposingPlayer = userPicks.some((pick: any) => {
          if (!pick) return false;
          const pickTeam = (pick.playerTeam || pick.team || "").toString().toUpperCase().trim();
          return pickTeam === opposingTeam;
        });
        
        if (hasOpposingPlayer) {
          stackBadges.push({
            type: "Week17",
            text: `Week 17: ${playerTeam} vs ${opposingTeam}`,
            color: "gold",
            icon: "🏆", 
            priority: 2
          });
        } else {
          stackBadges.push({
            type: "Week17Eligible",
            text: `Week 17: vs ${opposingTeam}`,
            color: "gold-faded",
            icon: "🏆",
            priority: 5
          });
        }
      });
    }

    // 4. GAME STACK DETECTION (2+ players from each team in same game)
    const gameStacks = enabledW17Matchups.map(matchup => {
      if (!matchup) return null;
      let teams = [];
      if (matchup.includes(" vs ")) {
        teams = matchup.split(" vs ").map(t => (t || "").trim().toUpperCase());
      }
      
      if (teams.length === 2) {
        const team1Count = userPicks.filter((pick: any) => {
          const pickTeam = (pick.playerTeam || pick.team || "").toString().toUpperCase().trim();
          return pickTeam === teams[0];
        }).length;
        
        const team2Count = userPicks.filter((pick: any) => {
          const pickTeam = (pick.playerTeam || pick.team || "").toString().toUpperCase().trim(); 
          return pickTeam === teams[1];
        }).length;
        
        // Game stack requires 2+ from each team
        if (team1Count >= 2 && team2Count >= 2 && teams.includes(playerTeam)) {
          return {
            type: "GameStack",
            text: `Game Stack: ${teams[0]} x ${teams[1]}`,
            color: "red",
            icon: "🔥",
            priority: 2
          };
        }
      }
      return null;
    }).filter(Boolean);

    stackBadges.push(...gameStacks);

    // Sort badges by priority (lower number = higher priority)
    stackBadges.sort((a, b) => a.priority - b.priority);

    // Legacy compatibility
    const isTeamStack = enabledTeamStacks.includes(playerTeam);
    const isW17Stack = stackBadges.some(badge => badge.type === "Week17" || badge.type === "Week17Eligible");
    const hasTeammate = teammates.length > 0;
    
    return { 
      stackBadges,
      isTeamStack,
      isW17Stack, 
      hasTeammate,
      stackDetails: stackBadges.map(badge => badge.text),
      teamPositions: teammates.map((pick: any) => pick.position)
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

                {/* Draft Strategies */}
                <div>
                  <label className="block text-lg font-semibold text-foreground mb-4">
                    Draft Strategies (Select Multiple)
                  </label>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {[
                      { id: 'zero-rb', name: 'Zero RB', description: 'Wait on RBs, prioritize WR/TE early' },
                      { id: 'anchor-rb', name: 'Anchor RB', description: 'Secure elite RB early, then diversify' },
                      { id: 'rb-heavy', name: 'RB Heavy', description: 'Load up on RBs in early rounds' },
                      { id: 'wr-heavy', name: 'WR Heavy', description: 'Prioritize wide receivers early' },
                      { id: 'balanced', name: 'Balanced', description: 'Even distribution across positions' },
                      { id: 'late-qb', name: 'Late QB', description: 'Wait until later rounds for QB' }
                    ].map((strategy) => (
                      <div key={strategy.id} className="glass-card p-4 hover:border-primary/50 transition-all duration-300">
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
                            className="mt-1 rounded border-border/50 text-primary focus:ring-primary"
                          />
                          <div>
                            <div className="font-medium text-foreground">{strategy.name}</div>
                            <div className="text-sm text-muted-foreground">{strategy.description}</div>
                          </div>
                        </label>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Team Stacks */}
                <div>
                  <label className="block text-lg font-semibold text-foreground mb-4">
                    Team Stacks
                  </label>
                  <p className="text-sm text-muted-foreground mb-4">
                    Select teams to prioritize stacking QB + skill players from the same team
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
                            className={`glass-card p-2 cursor-pointer text-center text-sm transition-all duration-300 ${
                              setupOptions.enabledTeamStacks.includes(team)
                                ? 'border-primary bg-primary/20 text-white'
                                : 'hover:border-primary/50 text-white'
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
                        <h5 className="text-sm font-semibold text-muted-foreground border-b border-border pb-1">AFC North</h5>
                        {['BAL', 'CIN', 'CLE', 'PIT'].map((team) => (
                          <div
                            key={team}
                            className={`glass-card p-2 cursor-pointer text-center text-sm transition-all duration-300 ${
                              setupOptions.enabledTeamStacks.includes(team)
                                ? 'border-primary bg-primary/20 text-white'
                                : 'hover:border-primary/50 text-white'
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
                        <h5 className="text-sm font-semibold text-muted-foreground border-b border-border pb-1">AFC South</h5>
                        {['HOU', 'IND', 'JAX', 'TEN'].map((team) => (
                          <div
                            key={team}
                            className={`glass-card p-2 cursor-pointer text-center text-sm transition-all duration-300 ${
                              setupOptions.enabledTeamStacks.includes(team)
                                ? 'border-primary bg-primary/20 text-white'
                                : 'hover:border-primary/50 text-white'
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
                        <h5 className="text-sm font-semibold text-muted-foreground border-b border-border pb-1">AFC West</h5>
                        {['KC', 'LAC', 'DEN', 'LV'].map((team) => (
                          <div
                            key={team}
                            className={`glass-card p-2 cursor-pointer text-center text-sm transition-all duration-300 ${
                              setupOptions.enabledTeamStacks.includes(team)
                                ? 'border-primary bg-primary/20 text-white'
                                : 'hover:border-primary/50 text-white'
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
                        <h5 className="text-sm font-semibold text-muted-foreground border-b border-border pb-1">NFC East</h5>
                        {['DAL', 'PHI', 'NYG', 'WAS'].map((team) => (
                          <div
                            key={team}
                            className={`glass-card p-2 cursor-pointer text-center text-sm transition-all duration-300 ${
                              setupOptions.enabledTeamStacks.includes(team)
                                ? 'border-primary bg-primary/20 text-white'
                                : 'hover:border-primary/50 text-white'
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
                        <h5 className="text-sm font-semibold text-muted-foreground border-b border-border pb-1">NFC North</h5>
                        {['DET', 'GB', 'MIN', 'CHI'].map((team) => (
                          <div
                            key={team}
                            className={`glass-card p-2 cursor-pointer text-center text-sm transition-all duration-300 ${
                              setupOptions.enabledTeamStacks.includes(team)
                                ? 'border-primary bg-primary/20 text-white'
                                : 'hover:border-primary/50 text-white'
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
                        <h5 className="text-sm font-semibold text-muted-foreground border-b border-border pb-1">NFC South</h5>
                        {['ATL', 'NO', 'TB', 'CAR'].map((team) => (
                          <div
                            key={team}
                            className={`glass-card p-2 cursor-pointer text-center text-sm transition-all duration-300 ${
                              setupOptions.enabledTeamStacks.includes(team)
                                ? 'border-primary bg-primary/20 text-white'
                                : 'hover:border-primary/50 text-white'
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
                        <h5 className="text-sm font-semibold text-muted-foreground border-b border-border pb-1">NFC West</h5>
                        {['SF', 'LAR', 'SEA', 'ARI'].map((team) => (
                          <div
                            key={team}
                            className={`glass-card p-2 cursor-pointer text-center text-sm transition-all duration-300 ${
                              setupOptions.enabledTeamStacks.includes(team)
                                ? 'border-primary bg-primary/20 text-white'
                                : 'hover:border-primary/50 text-white'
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

            <Button className="modern-button" size="sm" onClick={handleExport}>
              Export CSV
            </Button>
          </div>
        </div>
      </div>
      <div className="max-w-7xl mx-auto p-4 space-y-6 lg:grid lg:grid-cols-3 lg:gap-6 lg:space-y-0">
        {/* Available Players - Mobile First */}
        <div className="order-1 lg:order-3 lg:col-span-1">
          <Card className="glass-card h-fit">
            <CardHeader className="pb-4">
              <CardTitle className="text-white">Available Players</CardTitle>
              <div className="flex flex-col sm:flex-row gap-2">
                <Input
                  placeholder="Search players..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="flex-1 bg-background/50 border-border text-white placeholder:text-gray-400"
                />
                <select
                  value={selectedPosition}
                  onChange={(e) => setSelectedPosition(e.target.value)}
                  className="px-3 py-2 bg-background/50 border border-border rounded-md text-white text-sm"
                >
                  {POSITIONS.map((pos) => (
                    <option key={pos} value={pos} className="bg-background text-white">
                      {pos}
                    </option>
                  ))}
                </select>
              </div>
            </CardHeader>
            <CardContent className="max-h-[400px] lg:max-h-[600px] overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
                {filteredPlayers.slice(0, 30).map((player) => {
                  const highlights = getPlayerHighlights(player);
                  return (
                    <div
                      key={player.id}
                      onClick={() => isUserTurn && handleDraftPick(player)}
                      className={`p-3 rounded-lg border transition-all cursor-pointer ${
                        isUserTurn
                          ? "hover:border-primary hover:bg-primary/10"
                          : "opacity-60 cursor-not-allowed"
                      } ${
                        player.position === "QB"
                          ? "border-red-500/30 bg-red-500/5"
                          : player.position === "RB"
                          ? "border-green-500/30 bg-green-500/5"
                          : player.position === "WR"
                          ? "border-yellow-500/30 bg-yellow-500/5"
                          : "border-blue-500/30 bg-blue-500/5"
                      }`}
                    >
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <Badge
                            variant="secondary"
                            className={`text-xs ${
                              player.position === "QB"
                                ? "bg-red-500/20 text-red-400 border-red-500/30"
                                : player.position === "RB"
                                ? "bg-green-500/20 text-green-400 border-green-500/30"
                                : player.position === "WR"
                                ? "bg-yellow-500/20 text-yellow-400 border-yellow-500/30"
                                : "bg-blue-500/20 text-blue-400 border-blue-500/30"
                            }`}
                          >
                            {player.position}
                          </Badge>
                          <span className="font-medium text-white text-sm">{player.name}</span>
                        </div>
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-gray-300">{player.team}</span>
                          {player.adp && (
                            <span className="text-primary">ADP {player.adp}</span>
                          )}
                        </div>
                        {/* Advanced Stack Badges */}
                        {highlights.stackBadges && highlights.stackBadges.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {highlights.stackBadges.slice(0, 3).map((badge, index) => {
                              // Badge styling based on type
                              const getBadgeStyle = (color: string) => {
                                switch (color) {
                                  case "gradient-blue-green":
                                    return "bg-gradient-to-r from-blue-500/90 to-green-500/90 text-white border border-blue-400/30";
                                  case "amber":
                                    return "bg-gradient-to-r from-amber-500/90 to-orange-500/90 text-white border border-amber-400/30";
                                  case "gold":
                                    return "bg-gradient-to-r from-yellow-500/90 to-yellow-600/90 text-black border border-yellow-400/30";
                                  case "gold-faded":
                                    return "bg-gradient-to-r from-yellow-500/60 to-yellow-600/60 text-yellow-200 border border-yellow-400/20";
                                  case "red":
                                    return "bg-gradient-to-r from-red-500/90 to-pink-500/90 text-white border border-red-400/30";
                                  case "gradient-purple":
                                    return "bg-gradient-to-r from-purple-500/90 to-indigo-500/90 text-white border border-purple-400/30";
                                  default:
                                    return "bg-primary/20 text-primary border border-primary/30";
                                }
                              };

                              return (
                                <span
                                  key={index}
                                  className={`text-xs px-2 py-1 rounded-full font-medium shadow-lg backdrop-blur-sm ${getBadgeStyle(badge.color)}`}
                                  title={badge.text}
                                >
                                  <span className="mr-1">{badge.icon}</span>
                                  {badge.text.length > 20 ? badge.text.substring(0, 18) + '...' : badge.text}
                                </span>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Draft Board - Smaller on mobile */}
        <div className="order-2 lg:order-1 lg:col-span-2 space-y-4">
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
                <div className="min-w-[700px] lg:min-w-[900px]">
                  {/* Team Headers */}
                  <div className="grid grid-cols-13 gap-1 glass-card p-1">
                    <div className="text-[9px] font-bold text-center text-white h-12 flex items-center justify-center bg-primary/30 border border-primary/50 rounded">
                      Round {Math.ceil((totalPicks + 1) / 12)}
                    </div>
                    {draftState.teams.map((team, index) => {
                      const nextPickNumber = totalPicks + 1; // Next pick number (1-based)
                      const currentPickingTeam = getSnakeTeamIndex(nextPickNumber);
                      const isCurrentTeam = currentPickingTeam === (index + 1); // Convert to 1-based team number
                      const isUserTeam = team.isUser;
                      return (
                        <div
                          key={team.id}
                          className={`text-center p-0.5 text-[8px] font-bold glass-card h-12 flex flex-col justify-center ${
                            isUserTeam 
                              ? 'border-primary bg-primary/20 text-primary' 
                              : isCurrentTeam
                              ? 'border-red-500 bg-red-500/20 text-red-400'
                              : 'border-border/30 text-foreground'
                          }`}
                        >
                          <div className="truncate text-[7px] leading-tight">{team.name}</div>
                          <div className="text-[6px] leading-tight">
                            {isCurrentTeam && <span className="bg-red-500 text-white px-0.5 rounded text-[6px]">PICKING</span>}
                            {isUserTeam && !isCurrentTeam && <span className="bg-blue-500 text-white px-0.5 rounded text-[6px]">YOU</span>}
                          </div>
                          <div className="text-[7px] space-x-0.5 leading-tight">
                            <span className="bg-red-500 text-white px-0.5 rounded text-[6px]">{team.picks.filter((p: any) => p.position === "QB").length}</span>
                            <span className="bg-green-500 text-white px-0.5 rounded text-[6px]">{team.picks.filter((p: any) => p.position === "RB").length}</span>
                            <span className="bg-yellow-500 text-black px-0.5 rounded text-[6px]">{team.picks.filter((p: any) => p.position === "WR").length}</span>
                            <span className="bg-blue-500 text-white px-0.5 rounded text-[6px]">{team.picks.filter((p: any) => p.position === "TE").length}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Draft Grid - 20 Rounds with proper snake order */}
                  <div className="p-2 space-y-1">
                    {Array.from({ length: 20 }, (_, roundIndex) => {
                      const round = roundIndex + 1;
                      const currentRound = Math.ceil((totalPicks + 1) / 12);
                      const isActiveRound = round === currentRound;
                      
                      return (
                        <div key={`round-${round}`} className="grid grid-cols-13 gap-1">
                          {/* Round number */}
                          <div className={`flex items-center justify-center glass-card text-[9px] font-bold h-12 rounded-lg ${
                            isActiveRound 
                              ? 'bg-red-500/50 border-red-400 text-red-200 animate-pulse' 
                              : 'bg-primary/30 border-primary/50 text-white'
                          }`}>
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
                            const isUserTeam = team?.isUser;
                            
                            // Position colors (DraftKings style)
                            const getPositionColor = (position: string) => {
                              switch(position) {
                                case 'QB': return 'bg-red-500 text-white';
                                case 'RB': return 'bg-green-500 text-white';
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
                                  h-12 border border-gray-300 text-xs p-1 overflow-hidden relative
                                  ${isCurrentPick && isUserTeam ? 'bg-red-200 border-red-500 border-2 animate-pulse' : 
                                    isCurrentPick ? 'bg-yellow-200 border-yellow-500 border-2' : 'bg-white'}
                                  ${isUserTeam ? 'border-blue-500 border-2' : ''}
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
                                    <div className="text-[9px] text-gray-400">
                                      {pick.position} - {pick.playerTeam}
                                    </div>
                                  </div>
                                ) : (
                                  <div className="mt-6 text-center text-[10px]">
                                    {isCurrentPick ? (
                                      <div className="font-bold text-red-600 animate-pulse">
                                        {isUserTeam ? "YOUR PICK!" : "ON CLOCK"}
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
      </div>
    </div>
  );
}