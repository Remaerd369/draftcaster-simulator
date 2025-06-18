import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { ChevronDown, ChevronUp, Target, Zap, Users, Calendar } from "lucide-react";
import { WEEK_17_MATCHUPS, WEEK_17_OPPOSING_PAIRS } from "@/lib/draft-strategies";
import type { DraftPick, DraftTeam } from "@shared/schema";

interface DraftGuideProps {
  draftPicks: DraftPick[];
  userTeam: DraftTeam;
  availablePlayers: any[];
  currentPick: number;
  isExpanded: boolean;
  onToggle: () => void;
}

type HighlightRule = "w17" | "stack" | "division" | "bye" | "targets";

export function DraftGuide({ 
  draftPicks, 
  userTeam, 
  availablePlayers, 
  currentPick,
  isExpanded,
  onToggle 
}: DraftGuideProps) {
  const [highlightRule, setHighlightRule] = useState<HighlightRule>("w17");

  // Get user's drafted players
  const userPlayers = userTeam.picks;

  // Find Week 17 opponent stacks in user's team
  const getWeek17Stacks = () => {
    const stacks: Array<{player: DraftPick, opponent?: DraftPick, potential: any[]}> = [];
    
    userPlayers.forEach(pick => {
      const matchup = WEEK_17_MATCHUPS.find(m => 
        m.teams.includes(pick.playerTeam)
      );
      
      if (matchup) {
        const opponentTeam = matchup.teams.find(team => team !== pick.playerTeam);
        if (opponentTeam) {
          // Find drafted opponent player
          const opponentPick = userPlayers.find(p => p.playerTeam === opponentTeam);
          
          // Find potential opponent players still available
          const potentialOpponents = availablePlayers.filter(p => 
            p.team === opponentTeam && 
            (p.position === 'QB' || p.position === 'WR' || p.position === 'RB')
          ).slice(0, 3);
          
          stacks.push({
            player: pick,
            opponent: opponentPick,
            potential: potentialOpponents
          });
        }
      }
    });
    
    return stacks;
  };

  // Find same-team stacks
  const getSameTeamStacks = () => {
    const teamGroups: Record<string, DraftPick[]> = {};
    userPlayers.forEach(pick => {
      if (!teamGroups[pick.playerTeam]) {
        teamGroups[pick.playerTeam] = [];
      }
      teamGroups[pick.playerTeam].push(pick);
    });
    
    return Object.entries(teamGroups).filter(([team, picks]) => picks.length > 1);
  };

  // Get priority targets based on user's roster
  const getPriorityTargets = () => {
    const targets = [];
    
    // Position needs analysis
    const positionCounts = userPlayers.reduce((acc, pick) => {
      acc[pick.position] = (acc[pick.position] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    
    // Recommend based on roster construction
    if ((positionCounts.RB || 0) < 2) {
      targets.push({
        type: "Position Need",
        description: "Running backs recommended",
        players: availablePlayers.filter(p => p.position === 'RB').slice(0, 5)
      });
    }
    
    if ((positionCounts.WR || 0) < 3) {
      targets.push({
        type: "Position Need", 
        description: "Wide receivers recommended",
        players: availablePlayers.filter(p => p.position === 'WR').slice(0, 5)
      });
    }
    
    // Week 17 stack opportunities
    const w17Opportunities: any[] = [];
    userPlayers.forEach(pick => {
      const matchup = WEEK_17_MATCHUPS.find(m => m.teams.includes(pick.playerTeam));
      if (matchup) {
        const opponentTeam = matchup.teams.find(team => team !== pick.playerTeam);
        const opponentPlayers = availablePlayers.filter(p => p.team === opponentTeam).slice(0, 3);
        if (opponentPlayers.length > 0) {
          w17Opportunities.push(...opponentPlayers);
        }
      }
    });
    
    if (w17Opportunities.length > 0) {
      targets.push({
        type: "Week 17 Stack",
        description: "Correlated opponents for playoffs",
        players: w17Opportunities.slice(0, 5)
      });
    }
    
    return targets;
  };

  const renderContent = () => {
    switch (highlightRule) {
      case "w17":
        const w17Stacks = getWeek17Stacks();
        return (
          <div className="space-y-3">
            <h3 className="font-semibold flex items-center">
              <Zap className="w-4 h-4 mr-2" />
              Your Week 17 Stacks
            </h3>
            {w17Stacks.length === 0 ? (
              <p className="text-muted-foreground text-sm">No Week 17 correlations yet.</p>
            ) : (
              <div className="space-y-2">
                {w17Stacks.map((stack, i) => (
                  <div key={i} className="p-2 bg-yellow-50 rounded border">
                    <div className="flex items-center gap-2 mb-1">
                      <Badge variant="secondary">{stack.player.playerTeam}</Badge>
                      <span className="font-medium text-sm">{stack.player.playerName}</span>
                      <span className="text-xs">vs</span>
                      {stack.opponent ? (
                        <>
                          <Badge variant="outline">{stack.opponent.playerTeam}</Badge>
                          <span className="font-medium text-sm">{stack.opponent.playerName}</span>
                        </>
                      ) : (
                        <span className="text-xs text-muted-foreground">No opponent player yet</span>
                      )}
                    </div>
                    {stack.potential.length > 0 && (
                      <div className="text-xs text-muted-foreground">
                        Available: {stack.potential.map(p => p.name).join(", ")}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        );
        
      case "stack":
        const sameTeamStacks = getSameTeamStacks();
        return (
          <div className="space-y-3">
            <h3 className="font-semibold flex items-center">
              <Users className="w-4 h-4 mr-2" />
              Your Team Stacks
            </h3>
            {sameTeamStacks.length === 0 ? (
              <p className="text-muted-foreground text-sm">No same-team stacks yet.</p>
            ) : (
              <div className="space-y-2">
                {sameTeamStacks.map(([team, picks], i) => (
                  <div key={i} className="p-2 bg-green-50 rounded border">
                    <div className="flex items-center gap-2 mb-1">
                      <Badge variant="default">{team}</Badge>
                      <span className="text-sm font-medium">{picks.length} players</span>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {picks.map(p => `${p.playerName} (${p.position})`).join(", ")}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
        
      case "targets":
        const targets = getPriorityTargets();
        return (
          <div className="space-y-3">
            <h3 className="font-semibold flex items-center">
              <Target className="w-4 h-4 mr-2" />
              Priority Targets
            </h3>
            {targets.length === 0 ? (
              <p className="text-muted-foreground text-sm">No specific targets identified.</p>
            ) : (
              <div className="space-y-3">
                {targets.map((target, i) => (
                  <div key={i} className="p-2 bg-blue-50 rounded border">
                    <div className="flex items-center gap-2 mb-1">
                      <Badge variant="destructive">{target.type}</Badge>
                      <span className="text-sm font-medium">{target.description}</span>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {target.players.map(p => `${p.name} (${p.position})`).join(", ")}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
        
      default:
        return <p className="text-muted-foreground text-sm">Select a highlight rule above.</p>;
    }
  };

  if (!isExpanded) {
    return (
      <Button
        variant="outline"
        size="sm"
        onClick={onToggle}
        className="fixed right-4 top-20 z-50"
      >
        <ChevronUp className="w-4 h-4 mr-1" />
        Draft Guide
      </Button>
    );
  }

  return (
    <Card className="fixed right-4 top-20 w-80 max-h-96 overflow-y-auto z-50 shadow-xl">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg">Draft Guide</CardTitle>
          <Button variant="ghost" size="sm" onClick={onToggle}>
            <ChevronDown className="w-4 h-4" />
          </Button>
        </div>
        <Select value={highlightRule} onValueChange={(value: HighlightRule) => setHighlightRule(value)}>
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="w17">Week 17 Opponent Stacks</SelectItem>
            <SelectItem value="stack">Same Team Stacks</SelectItem>
            <SelectItem value="targets">Priority Targets</SelectItem>
            <SelectItem value="bye">Bye Week Analysis</SelectItem>
            <SelectItem value="division">Division Rivals</SelectItem>
          </SelectContent>
        </Select>
      </CardHeader>
      <CardContent>
        {renderContent()}
        
        <div className="mt-4 pt-3 border-t">
          <div className="text-xs text-muted-foreground">
            Pick {currentPick} • Round {Math.ceil(currentPick / 12)}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}