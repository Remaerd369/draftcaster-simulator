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

  const handlePlayerSelect = async (player: Player) => {
    console.log('Player selected:', player);
    console.log('Current room:', currentRoom);
    console.log('Draft state:', draftState);
    
    if (!currentRoom || currentRoom.status !== 'active') {
      console.log('Draft not active');
      return;
    }
    
    if (currentRoom.currentTeam !== draftState.userPosition) {
      console.log('Not users turn. Current team:', currentRoom.currentTeam, 'User position:', draftState.userPosition);
      return;
    }

    console.log('Making draft pick via API...');
    try {
      const response = await fetch(`/api/draft/pick`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          roomCode: currentRoom.roomCode,
          playerId: player.id,
          userId: draftState.userId
        })
      });

      if (response.ok) {
        console.log('Pick successful!');
      } else {
        const errorText = await response.text();
        console.error('Pick failed:', errorText);
      }
    } catch (error) {
      console.error('Pick error:', error);
    }
  };

  const isUserTurn = currentRoom?.currentTeam === draftState.userPosition && currentRoom?.status === 'active' && draftState.userPosition;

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
    <div className="bg-gray-800 border border-gray-700 rounded-lg sticky top-6">
      <div className="p-4 border-b border-gray-700">
        <h3 className="text-lg font-bold text-white mb-3">Available Players</h3>
        <div className="space-y-3">
          <Input
            placeholder="Search players..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="bg-gray-700 border-gray-600 text-white placeholder-gray-400"
          />
          <div className="flex flex-wrap gap-1">
            {positions.map(position => (
              <Button
                key={position}
                variant={selectedPosition === position ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedPosition(position)}
                className={`text-xs ${
                  selectedPosition === position 
                    ? 'bg-blue-600 text-white border-blue-600' 
                    : 'bg-gray-700 text-gray-300 border-gray-600 hover:bg-gray-600'
                }`}
              >
                {position}
              </Button>
            ))}
          </div>
        </div>
      </div>
      <div className="max-h-96 overflow-y-auto">
        {filteredPlayers.map(player => (
          <div
            key={player.id}
            className={`player-card p-3 border-b border-gray-700 hover:bg-gray-700/50 transition-colors ${
              !isUserTurn ? 'opacity-50' : ''
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-white">{player.name}</span>
                  <Badge 
                    variant="outline" 
                    className="text-xs border-gray-600 text-gray-300"
                  >
                    {player.position}
                  </Badge>
                </div>
                <div className="text-sm text-gray-400 mt-1">
                  {player.team} • ADP: {player.adp.toFixed(1)} • Tier {player.tier}
                </div>
              </div>
              <Button
                size="sm"
                onClick={(e) => {
                  e.stopPropagation();
                  handlePlayerSelect(player);
                }}
                disabled={!isUserTurn}
                className={`px-3 py-1 text-xs font-bold ${
                  isUserTurn 
                    ? 'bg-green-600 hover:bg-green-700 text-white' 
                    : 'bg-gray-600 text-gray-400 cursor-not-allowed'
                }`}
              >
                {isUserTurn ? 'DRAFT' : 'WAIT'}
              </Button>
            </div>
          </div>
        ))}
        {filteredPlayers.length === 0 && (
          <div className="p-4 text-center text-gray-500 text-sm">
            No players found
          </div>
        )}
      </div>
    </div>
  );
}
