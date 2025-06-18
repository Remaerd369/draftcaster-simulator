import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Checkbox } from "@/components/ui/checkbox";
import { useQuery } from "@tanstack/react-query";
import { Check, Plus } from "lucide-react";

interface TeamStackCardsProps {
  selectedStacks: string[];
  onStackToggle: (stackId: string) => void;
  selectedPlayers?: string[];
  onPlayerToggle?: (playerId: string) => void;
  onCreateCustomStack?: (teamCode: string, playerIds: string[]) => void;
}

interface Player {
  id: number;
  name: string;
  position: string;
  team: string;
  adp: number;
  tier: number;
}

const NFL_TEAMS = {
  'ARI': { name: 'Arizona Cardinals', color: 'bg-red-600' },
  'ATL': { name: 'Atlanta Falcons', color: 'bg-red-500' },
  'BAL': { name: 'Baltimore Ravens', color: 'bg-purple-600' },
  'BUF': { name: 'Buffalo Bills', color: 'bg-blue-600' },
  'CAR': { name: 'Carolina Panthers', color: 'bg-blue-400' },
  'CHI': { name: 'Chicago Bears', color: 'bg-orange-600' },
  'CIN': { name: 'Cincinnati Bengals', color: 'bg-orange-500' },
  'CLE': { name: 'Cleveland Browns', color: 'bg-orange-800' },
  'DAL': { name: 'Dallas Cowboys', color: 'bg-blue-700' },
  'DEN': { name: 'Denver Broncos', color: 'bg-orange-600' },
  'DET': { name: 'Detroit Lions', color: 'bg-blue-500' },
  'GB': { name: 'Green Bay Packers', color: 'bg-green-600' },
  'HOU': { name: 'Houston Texans', color: 'bg-red-700' },
  'IND': { name: 'Indianapolis Colts', color: 'bg-blue-600' },
  'JAX': { name: 'Jacksonville Jaguars', color: 'bg-teal-600' },
  'KC': { name: 'Kansas City Chiefs', color: 'bg-red-600' },
  'LV': { name: 'Las Vegas Raiders', color: 'bg-gray-800' },
  'LAC': { name: 'Los Angeles Chargers', color: 'bg-blue-400' },
  'LAR': { name: 'Los Angeles Rams', color: 'bg-blue-700' },
  'MIA': { name: 'Miami Dolphins', color: 'bg-teal-500' },
  'MIN': { name: 'Minnesota Vikings', color: 'bg-purple-600' },
  'NE': { name: 'New England Patriots', color: 'bg-blue-800' },
  'NO': { name: 'New Orleans Saints', color: 'bg-yellow-600' },
  'NYG': { name: 'New York Giants', color: 'bg-blue-600' },
  'NYJ': { name: 'New York Jets', color: 'bg-green-600' },
  'PHI': { name: 'Philadelphia Eagles', color: 'bg-green-600' },
  'PIT': { name: 'Pittsburgh Steelers', color: 'bg-yellow-600' },
  'SF': { name: 'San Francisco 49ers', color: 'bg-red-600' },
  'SEA': { name: 'Seattle Seahawks', color: 'bg-blue-600' },
  'TB': { name: 'Tampa Bay Buccaneers', color: 'bg-red-600' },
  'TEN': { name: 'Tennessee Titans', color: 'bg-blue-600' },
  'WAS': { name: 'Washington Commanders', color: 'bg-red-700' }
} as const;

export default function TeamStackCards({ 
  selectedStacks, 
  onStackToggle, 
  selectedPlayers = [], 
  onPlayerToggle,
  onCreateCustomStack 
}: TeamStackCardsProps) {
  const [selectedTeam, setSelectedTeam] = useState<string | null>(null);
  const [selectedTeamPlayers, setSelectedTeamPlayers] = useState<Record<string, string[]>>({});

  const { data: players = [] } = useQuery<Player[]>({
    queryKey: ['/api/players'],
  });

  const getTeamPlayers = (teamCode: string) => {
    return players.filter(player => player.team === teamCode);
  };

  const getPlayersByPosition = (teamCode: string, position: string) => {
    return getTeamPlayers(teamCode)
      .filter(player => player.position === position)
      .sort((a, b) => {
        // Drafted players (ADP > 0) come first, sorted by ADP
        if (a.adp > 0 && b.adp === 0) return -1;
        if (a.adp === 0 && b.adp > 0) return 1;
        if (a.adp > 0 && b.adp > 0) return a.adp - b.adp;
        // Both undrafted, sort by name
        return a.name.localeCompare(b.name);
      });
  };

  const isStackSelected = (stackId: string) => {
    return selectedStacks.includes(stackId);
  };

  const getStackId = (team: string, position: string) => {
    return `${team}_${position}`;
  };

  const handleTeamPlayerToggle = (teamCode: string, playerId: string) => {
    setSelectedTeamPlayers(prev => {
      const teamPlayers = prev[teamCode] || [];
      const isSelected = teamPlayers.includes(playerId);
      
      return {
        ...prev,
        [teamCode]: isSelected 
          ? teamPlayers.filter(id => id !== playerId)
          : [...teamPlayers, playerId]
      };
    });
  };
  
  const handleCreateStack = (teamCode: string) => {
    const playerIds = selectedTeamPlayers[teamCode] || [];
    if (playerIds.length > 0 && onCreateCustomStack) {
      onCreateCustomStack(teamCode, playerIds);
      // Clear selections for this team
      setSelectedTeamPlayers(prev => ({
        ...prev,
        [teamCode]: []
      }));
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-2">
        {Object.entries(NFL_TEAMS).map(([teamCode, teamInfo]) => (
          <Button
            key={teamCode}
            variant={selectedTeam === teamCode ? "default" : "outline"}
            size="sm"
            onClick={() => setSelectedTeam(selectedTeam === teamCode ? null : teamCode)}
            className="h-12 text-xs"
          >
            {teamCode}
          </Button>
        ))}
      </div>

      {selectedTeam && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <div className={`w-4 h-4 rounded ${NFL_TEAMS[selectedTeam as keyof typeof NFL_TEAMS].color}`} />
              {NFL_TEAMS[selectedTeam as keyof typeof NFL_TEAMS].name}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="QB" className="w-full">
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="QB">QB</TabsTrigger>
                <TabsTrigger value="RB">RB</TabsTrigger>
                <TabsTrigger value="WR">WR</TabsTrigger>
                <TabsTrigger value="TE">TE</TabsTrigger>
              </TabsList>

              {['QB', 'RB', 'WR', 'TE'].map(position => (
                <TabsContent key={position} value={position} className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="font-semibold">{position} Stack</h4>
                    <Button
                      variant={isStackSelected(getStackId(selectedTeam, position)) ? "default" : "outline"}
                      size="sm"
                      onClick={() => onStackToggle(getStackId(selectedTeam, position))}
                    >
                      {isStackSelected(getStackId(selectedTeam, position)) ? "Remove Stack" : "Add Stack"}
                    </Button>
                  </div>

                  <div className="grid gap-2">
                    {getPlayersByPosition(selectedTeam, position).map(player => (
                      <div
                        key={player.id}
                        className="flex items-center justify-between p-2 border rounded-lg hover:bg-gray-50 transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <Checkbox
                            id={`player-${player.id}`}
                            checked={(selectedTeamPlayers[selectedTeam] || []).includes(player.id.toString())}
                            onCheckedChange={() => handleTeamPlayerToggle(selectedTeam, player.id.toString())}
                          />
                          <div className="flex items-center gap-2">
                            <Badge variant="outline" className="text-xs">
                              {player.position}
                            </Badge>
                            <span className="font-medium">{player.name}</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <span>ADP: {player.adp.toFixed(1)}</span>
                          <Badge variant="secondary" className="text-xs">
                            Tier {player.tier}
                          </Badge>
                        </div>
                      </div>
                    ))}
                    
                    {getPlayersByPosition(selectedTeam, position).length === 0 && (
                      <div className="text-center text-muted-foreground py-4">
                        No {position} players available for {selectedTeam}
                      </div>
                    )}
                  </div>
                </TabsContent>
              ))}
            </Tabs>
            
            {/* Add Custom Stack Button */}
            {selectedTeam && (selectedTeamPlayers[selectedTeam] || []).length > 0 && (
              <div className="mt-4 pt-3 border-t">
                <Button 
                  onClick={() => handleCreateStack(selectedTeam)}
                  className="w-full"
                  size="sm"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add Custom Stack ({(selectedTeamPlayers[selectedTeam] || []).length} players)
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}