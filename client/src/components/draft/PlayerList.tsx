import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Search, Users, TrendingDown } from "lucide-react";
import type { Player } from "@shared/schema";
import type { DraftState } from "@/types/draft";

interface PlayerListProps {
  draftState: DraftState;
  onDraftPick: (player: Player) => Promise<void>;
  isUserTurn: boolean;
  isGuidedDraft: boolean;
}

const POSITIONS = ["ALL", "QB", "RB", "WR", "TE"];

export default function PlayerList({
  draftState,
  onDraftPick,
  isUserTurn,
  isGuidedDraft
}: PlayerListProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedPosition, setSelectedPosition] = useState("ALL");

  const filteredPlayers = useMemo(() => {
    if (!draftState?.playerPool) return [];
    
    // Get all drafted player IDs from allPicks array
    const draftedPlayerIds = new Set();
    draftState.allPicks?.forEach((pick: any) => {
      if (pick.playerId) draftedPlayerIds.add(pick.playerId);
    });
    
    return draftState.playerPool
      .filter(player => !draftedPlayerIds.has(player.id))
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
        const aNumeric = a.adp === 'ND' ? Infinity : parseFloat(a.adp) || Infinity;
        const bNumeric = b.adp === 'ND' ? Infinity : parseFloat(b.adp) || Infinity;
        
        if (aNumeric === Infinity && bNumeric === Infinity) {
          return a.name.localeCompare(b.name);
        }
        
        return aNumeric - bNumeric;
      })
      .slice(0, 75);
  }, [draftState?.playerPool, draftState?.allPicks, searchTerm, selectedPosition]);

  const getPositionStyle = (position: string) => {
    switch (position) {
      case 'QB': return 'bg-green-500/20 text-green-400 border-green-500/30';
      case 'RB': return 'bg-red-500/20 text-red-400 border-red-500/30';
      case 'WR': return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      case 'TE': return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
      default: return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
    }
  };

  return (
    <Card className="glass-card">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span className="gradient-text">Available Players</span>
          <Badge variant="outline">
            {filteredPlayers.length} players
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="relative">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search players or teams..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9"
          />
        </div>
        
        <div className="flex gap-1 flex-wrap">
          {POSITIONS.map((pos) => (
            <Button
              key={pos}
              variant={selectedPosition === pos ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedPosition(pos)}
              className="text-xs"
            >
              {pos}
            </Button>
          ))}
        </div>

        <div className="space-y-2 max-h-[500px] overflow-y-auto">
          {filteredPlayers.map((player) => (
            <Card
              key={player.id}
              className={`p-3 cursor-pointer transition-all hover:scale-[1.02] relative group ${
                isUserTurn ? 'hover:ring-2 hover:ring-primary' : 'opacity-75'
              }`}
              onClick={() => isUserTurn && onDraftPick(player)}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Badge className={getPositionStyle(player.position)}>
                    {player.position}
                  </Badge>
                  <div>
                    <div className="font-semibold">{player.name}</div>
                    <div className="text-xs text-muted-foreground">
                      {player.team || 'FA'}
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center gap-2">
                  <div className="text-right">
                    <div className="text-lg font-bold">
                      {player.adp === 'ND' ? 'ND' : parseFloat(player.adp).toFixed(1)}
                    </div>
                    <div className="text-xs text-muted-foreground">ADP</div>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}