import { Badge } from "@/components/ui/badge";
import { getPositionColor } from "@/lib/draft-utils";
import type { Player } from "@shared/schema";

interface PlayerCardProps {
  player: Player;
  highlights?: string[];
  onClick: () => void;
  disabled?: boolean;
  currentPicks?: any[];
  userTeam?: any;
  allPlayers?: Player[];
  isDraftCasterPremium?: boolean;
  currentRound?: number;
}

export default function PlayerCard({ 
  player, 
  highlights = [], 
  onClick, 
  disabled = false, 
  currentPicks = [], 
  userTeam, 
  allPlayers = [], 
  isDraftCasterPremium = false,
  currentRound = 1 
}: PlayerCardProps) {
  const [firstName, ...lastNameParts] = player.name.split(' ');
  const lastName = lastNameParts.join(' ');

  // Strategic Analysis Logic
  const analyzeStrategicValue = () => {
    if (!currentPicks || !userTeam) return null;

    const userPicks = currentPicks.filter(pick => pick.team === userTeam.id);
    const currentPick = currentPicks.length + 1;
    const positionCounts = userPicks.reduce((acc: any, pick) => {
      acc[pick.position] = (acc[pick.position] || 0) + 1;
      return acc;
    }, {});

    // Calculate ADP value
    const expectedPick = player.adp || 999;
    const adpDelta = expectedPick - currentPick;
    let valueType = 'FAIR';
    if (adpDelta > 15) valueType = 'VALUE';
    else if (adpDelta < -15) valueType = 'REACH';

    // Team stack potential
    const sameTeamPicks = userPicks.filter(pick => pick.playerTeam === player.team);
    const hasStackPotential = sameTeamPicks.length > 0 && (
      (player.position === 'QB' && sameTeamPicks.some(p => ['WR', 'TE'].includes(p.position))) ||
      (player.position === 'WR' && sameTeamPicks.some(p => p.position === 'QB')) ||
      (player.position === 'TE' && sameTeamPicks.some(p => p.position === 'QB'))
    );

    // Position need analysis
    const positionNeed = () => {
      if (currentRound <= 3) {
        if (player.position === 'RB' && positionCounts.RB < 2) return 'FOUNDATION';
        if (player.position === 'WR' && positionCounts.WR < 2) return 'FOUNDATION';
      } else if (currentRound <= 8) {
        if (player.position === 'QB' && !positionCounts.QB) return 'STACK_ENABLE';
        if (player.position === 'TE' && !positionCounts.TE) return 'POSITIONAL';
      }
      return null;
    };

    return {
      valueType,
      adpDelta: Math.abs(adpDelta),
      hasStackPotential,
      positionNeed: positionNeed(),
      sameTeamCount: sameTeamPicks.length
    };
  };

  const strategicData = analyzeStrategicValue();

  // Generate strategic indicators
  const getStrategicIndicators = () => {
    if (!strategicData) return [];
    
    const indicators = [];
    
    // ADP Value indicators
    if (strategicData.valueType === 'VALUE') {
      indicators.push({
        icon: '💎',
        text: `VALUE -${strategicData.adpDelta}`,
        color: 'bg-green-600 text-green-100',
        tooltip: `Available ${strategicData.adpDelta} picks later than ADP`
      });
    } else if (strategicData.valueType === 'REACH') {
      indicators.push({
        icon: '⬆️',
        text: `REACH +${strategicData.adpDelta}`,
        color: 'bg-orange-600 text-orange-100',
        tooltip: `Would be drafted ${strategicData.adpDelta} picks before ADP`
      });
    }

    // Stack potential
    if (strategicData.hasStackPotential) {
      indicators.push({
        icon: '🎯',
        text: `STACK`,
        color: 'bg-purple-600 text-purple-100',
        tooltip: `Creates ${player.team} team stack with your existing players`
      });
    }

    // Position need
    if (strategicData.positionNeed === 'FOUNDATION') {
      indicators.push({
        icon: '🏛️',
        text: 'FOUNDATION',
        color: 'bg-blue-600 text-blue-100',
        tooltip: 'Early round foundation position'
      });
    } else if (strategicData.positionNeed === 'STACK_ENABLE') {
      indicators.push({
        icon: '⚡',
        text: 'QB STACK',
        color: 'bg-yellow-600 text-yellow-100',
        tooltip: 'QB enables stacks with your WRs/TEs'
      });
    } else if (strategicData.positionNeed === 'POSITIONAL') {
      indicators.push({
        icon: '📍',
        text: 'NEED',
        color: 'bg-red-600 text-red-100',
        tooltip: 'Fills positional need in your roster'
      });
    }

    return indicators.slice(0, 3); // Limit to 3 indicators
  };

  const strategicIndicators = getStrategicIndicators();

  return (
    <div
      onClick={disabled ? undefined : onClick}
      className={`glass-card p-4 transition-all duration-300 ${
        disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:border-primary/50 hover:scale-[1.02]'
      } relative overflow-hidden ${
        strategicData?.valueType === 'VALUE' ? 'ring-2 ring-green-500/50' : 
        strategicData?.hasStackPotential ? 'ring-2 ring-purple-500/50' : ''
      }`}
    >
      {/* Strategic Indicators - Top Right */}
      {strategicIndicators.length > 0 && (
        <div className="absolute -top-1 -right-1 flex flex-col gap-1 z-10">
          {strategicIndicators.map((indicator, idx) => (
            <div
              key={idx}
              title={indicator.tooltip}
              className={`${indicator.color} px-1.5 py-0.5 rounded-full text-[9px] font-bold flex items-center gap-1 shadow-lg border border-white/20`}
            >
              <span className="text-[10px]">{indicator.icon}</span>
              <span className="hidden sm:inline">{indicator.text}</span>
            </div>
          ))}
        </div>
      )}

      <div className="flex justify-between items-start mb-3">
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <Badge className={`${getPositionColor(player.position)} px-2 py-1 text-xs font-bold flex-shrink-0`}>
            {player.position}
          </Badge>
          <div className="min-w-0 flex-1">
            <div className="font-semibold text-white text-base truncate">
              {firstName} <span className="text-primary">{lastName}</span>
            </div>
            <div className="text-xs text-gray-400 flex items-center gap-2">
              {player.team}
              {strategicData?.sameTeamCount > 0 && (
                <span className="text-purple-400 text-[10px]">
                  +{strategicData.sameTeamCount} {player.team}
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="text-right flex-shrink-0 ml-2">
          <div className="text-xs text-gray-500">ADP</div>
          <div className={`text-lg font-bold ${
            strategicData?.valueType === 'VALUE' ? 'text-green-400' :
            strategicData?.valueType === 'REACH' ? 'text-orange-400' :
            'text-primary'
          }`}>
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