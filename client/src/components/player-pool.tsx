import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { Player } from "@shared/schema";
import { useDraft } from "@/hooks/use-draft";
import { useWebSocket } from "@/hooks/use-websocket";

const positions = ["ALL", "QB", "RB", "WR", "TE"];

export default function PlayerPool() {
  const [selectedPosition, setSelectedPosition] = useState("ALL");
  const [searchTerm, setSearchTerm] = useState("");
  const { currentRoom, draftState } = useDraft();
  const { sendMessage } = useWebSocket();

  const { data: players = [], isLoading } = useQuery<Player[]>({
    queryKey: ["/api/players"],
  });

  const draftedPlayerIds = new Set(currentRoom?.picks.map(p => p.playerId) || []);
  
  const filteredPlayers = players
    .filter(player => !draftedPlayerIds.has(player.id))
    .filter(player => selectedPosition === "ALL" || player.position === selectedPosition)
    .filter(player => 
      searchTerm === "" || 
      player.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      player.team.toLowerCase().includes(searchTerm.toLowerCase())
    )
    .sort((a, b) => {
      // Drafted players (ADP > 0) come first, sorted by ADP
      if (a.adp > 0 && b.adp === 0) return -1;
      if (a.adp === 0 && b.adp > 0) return 1;
      if (a.adp > 0 && b.adp > 0) return a.adp - b.adp;
      // Both undrafted, sort by name
      return a.name.localeCompare(b.name);
    })
    .slice(0, 50); // Limit to top 50 for performance

  const handlePlayerSelect = (player: Player) => {
    if (!currentRoom || currentRoom.currentTeam !== draftState.userPosition) {
      return; // Not user's turn
    }

    sendMessage({
      type: 'make_pick',
      roomCode: currentRoom.roomCode,
      playerId: player.id,
      userId: draftState.userId,
    });
  };

  const isUserTurn = currentRoom?.currentTeam === draftState.userPosition;

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Available Players</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {Array.from({ length: 10 }).map((_, i) => (
              <div key={i} className="h-16 bg-muted animate-pulse rounded" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="sticky top-6">
      <CardHeader>
        <CardTitle>Available Players</CardTitle>
        <div className="space-y-3">
          <Input
            placeholder="Search players..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="text-sm"
          />
          <div className="flex flex-wrap gap-1">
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
      </CardHeader>
      <CardContent className="p-0">
        <div className="max-h-96 overflow-y-auto">
          {filteredPlayers.map(player => (
            <div
              key={player.id}
              className={`player-card p-3 border-b border-border hover:bg-muted/50 cursor-pointer transition-colors ${
                !isUserTurn ? 'opacity-50 cursor-not-allowed' : ''
              }`}
              onClick={() => handlePlayerSelect(player)}
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-medium text-sm">{player.name}</div>
                  <div className="text-xs text-muted-foreground">
                    {player.position} - {player.team}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs font-medium text-primary">
                    ADP: {player.adp}
                  </div>
                  <Badge variant="secondary" className="text-xs">
                    Tier {player.tier}
                  </Badge>
                </div>
              </div>
            </div>
          ))}
          {filteredPlayers.length === 0 && (
            <div className="p-4 text-center text-muted-foreground text-sm">
              No players found
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
