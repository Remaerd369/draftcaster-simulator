import { Badge } from "@/components/ui/badge";
import { getPositionColor } from "@/lib/draft-utils";
import type { Player } from "@shared/schema";

interface PlayerCardProps {
  player: Player;
  highlights?: string[];
  onClick: () => void;
  disabled?: boolean;
}

export default function PlayerCard({ player, highlights = [], onClick, disabled = false }: PlayerCardProps) {
  const [firstName, ...lastNameParts] = player.name.split(' ');
  const lastName = lastNameParts.join(' ');

  return (
    <div
      onClick={disabled ? undefined : onClick}
      className={`glass-card p-4 transition-all duration-300 ${
        disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:border-primary/50 hover:scale-[1.02]'
      } relative overflow-hidden`}
    >
      <div className="flex justify-between items-start mb-3">
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <Badge className={`${getPositionColor(player.position)} px-2 py-1 text-xs font-bold flex-shrink-0`}>
            {player.position}
          </Badge>
          <div className="min-w-0 flex-1">
            <div className="font-semibold text-white text-base truncate">
              {firstName} <span className="text-primary">{lastName}</span>
            </div>
            <div className="text-xs text-gray-400">{player.team}</div>
          </div>
        </div>
        <div className="text-right flex-shrink-0 ml-2">
          <div className="text-xs text-gray-500">ADP</div>
          <div className="text-lg font-bold text-primary">
            {player.adp?.toFixed(1) || '-'}
          </div>
        </div>
      </div>

      {highlights.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mt-3 pt-3 border-t border-border/20">
          {highlights.slice(0, 6).map((highlight, idx) => (
            <Badge 
              key={idx} 
              variant="secondary" 
              className="text-[10px] px-1.5 py-0.5 bg-primary/20 text-primary border-primary/30"
            >
              {highlight}
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}