import { useState, useMemo } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import PlayerCard from "./PlayerCard";
import { POSITIONS } from "@/lib/draft-constants";
import type { Player } from "@shared/schema";

interface PlayerPoolProps {
  players: Player[];
  draftedPlayerIds: Set<number>;
  highlights: Map<number, string[]>;
  onPlayerSelect: (player: Player) => void;
  isUserTurn: boolean;
}

export default function PlayerPool({
  players,
  draftedPlayerIds,
  highlights,
  onPlayerSelect,
  isUserTurn
}: PlayerPoolProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedPosition, setSelectedPosition] = useState("ALL");

  const filteredPlayers = useMemo(() => {
    if (!players) return [];
    
    return players
      .filter((player) => !draftedPlayerIds.has(player.id))
      .filter((player) => {
        const search = searchTerm.trim().toLowerCase();
        const matchesSearch =
          !search ||
          player.name.toLowerCase().includes(search) ||
          (player.team || "").toLowerCase().includes(search);
        const matchesPosition =
          selectedPosition === "ALL" || player.position === selectedPosition;
        return matchesSearch && matchesPosition;
      })
      .sort((a, b) => {
        if (a.adp === 0 && b.adp > 0) return 1;
        if (a.adp > 0 && b.adp === 0) return -1;
        if (a.adp === 0 && b.adp === 0) return a.name.localeCompare(b.name);
        return a.adp - b.adp;
      })
      .slice(0, 75);
  }, [players, draftedPlayerIds, searchTerm, selectedPosition]);

  return (
    <div>
      <h2 className="text-2xl font-bold text-white mb-4">Available Players</h2>
      
      <div className="mb-4 space-y-3">
        <Input
          type="text"
          placeholder="Search players..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="glass-input"
        />
        
        <div className="flex gap-2 flex-wrap">
          {POSITIONS.map((pos) => (
            <Button
              key={pos}
              onClick={() => setSelectedPosition(pos)}
              variant={selectedPosition === pos ? "default" : "outline"}
              size="sm"
              className={selectedPosition === pos ? "modern-button primary" : ""}
            >
              {pos}
            </Button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredPlayers.map((player) => (
          <PlayerCard
            key={player.id}
            player={player}
            highlights={highlights.get(player.id) || []}
            onClick={() => onPlayerSelect(player)}
            disabled={!isUserTurn}
          />
        ))}
      </div>
      
      {filteredPlayers.length === 0 && (
        <div className="text-center py-8 text-gray-400">
          No players found matching your criteria
        </div>
      )}
    </div>
  );
}