import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, Target, TrendingUp } from "lucide-react";

interface StackPlayer {
  name: string;
  position: string;
  round?: number;
  teamAffiliation?: string;
  pick?: number;
  adp?: number;
  adpDelta?: number;
}

interface StackAnalysis {
  type: string;
  players: StackPlayer[];
  strength: 'Elite' | 'Strong' | 'Decent' | 'Weak';
  description: string;
  nflTeam: string;
}

interface StackAnalysisProps {
  stacks: StackAnalysis[];
}

export default function StackAnalysis({ stacks }: StackAnalysisProps) {
  function getStackStrengthColor(strength: string) {
    switch (strength) {
      case 'Elite': return 'bg-gradient-to-r from-yellow-400 to-orange-500 text-black';
      case 'Strong': return 'bg-gradient-to-r from-green-400 to-emerald-500 text-black';
      case 'Decent': return 'bg-gradient-to-r from-blue-400 to-cyan-500 text-black';
      case 'Weak': return 'bg-gradient-to-r from-gray-400 to-slate-500 text-white';
      default: return 'bg-gray-500 text-white';
    }
  }

  function getADPDeltaBadge(adpDelta?: number) {
    if (!adpDelta) return null;
    
    if (adpDelta <= -15) {
      return { text: 'STEAL', color: 'bg-green-500/20 text-green-300 border-green-400', tooltip: `${Math.abs(adpDelta)} picks early - excellent value!` };
    } else if (adpDelta <= -8) {
      return { text: 'VALUE', color: 'bg-emerald-500/20 text-emerald-300 border-emerald-400', tooltip: `${Math.abs(adpDelta)} picks early - good value` };
    } else if (adpDelta >= 15) {
      return { text: 'REACH', color: 'bg-red-500/20 text-red-300 border-red-400', tooltip: `${adpDelta} picks late - significant reach` };
    } else if (adpDelta >= 8) {
      return { text: 'EARLY', color: 'bg-orange-500/20 text-orange-300 border-orange-400', tooltip: `${adpDelta} picks late - moderate reach` };
    }
    return null;
  }

  function getPositionColor(position: string) {
    switch (position) {
      case 'QB': return 'bg-green-600/80 text-white';
      case 'RB': return 'bg-red-600/80 text-white';
      case 'WR': return 'bg-yellow-600/80 text-black';
      case 'TE': return 'bg-blue-600/80 text-white';
      default: return 'bg-gray-600/80 text-white';
    }
  }

  function getStackTypeIcon(type: string) {
    if (type === 'Week 17 Matchup') return '🏆';
    return '🤝';
  }

  function getStackTypeBadges(players: StackPlayer[], isWeek17Matchup: boolean = false) {
    const badges: string[] = [];
    
    const positions = players.reduce((acc, p) => {
      acc[p.position] = (acc[p.position] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const hasQB = positions.QB >= 1;
    const hasRB = positions.RB >= 1;
    const hasWR = positions.WR >= 1;
    const hasTE = positions.TE >= 1;
    const totalPlayers = players.length;

    if (isWeek17Matchup) {
      badges.push('🏆 Week 17 Matchup');
      
      // Game environment badges for Week 17
      if (totalPlayers >= 4) {
        badges.push('🔥 Maximum Correlation');
      } else if (totalPlayers >= 3) {
        badges.push('💥 Game Stack');
      }
      
      // Add bring-back detection for Week 17
      if (hasQB && (hasRB || hasWR || hasTE)) {
        badges.push('🔄 Bring-Back');
      }
    } else {
      // Use authentic stack badge taxonomy from our 24-badge master list
      if (totalPlayers >= 4) {
        badges.push('🧨 Onslaught');
      } else if (hasQB && hasRB && hasWR) {
        badges.push('👑 Team Core');
      } else if (hasQB && positions.WR >= 2) {
        badges.push('👬 Double Stack');
      } else if (positions.WR >= 3) {
        badges.push('🌊 WR Avalanche');
      } else if (hasQB && (hasWR || hasRB || hasTE)) {
        badges.push('🎯 QB Stack');
      } else if (hasRB && hasTE) {
        badges.push('🎯 Power Stack');
      } else if (positions.RB >= 2) {
        badges.push('🔗 Handcuff');
      } else if (positions.WR >= 2) {
        badges.push('🤝 WR Duo');
      } else if (hasQB && (hasWR || hasRB || hasTE)) {
        badges.push('🤝 Skinny Stack');
      } else if (totalPlayers >= 2) {
        badges.push('🤝 Team Stack');
      }
    }
    
    return badges;
  }

  function renderTeamColumn(teamPlayers: StackPlayer[], teamName: string, isLeft: boolean) {
    return (
      <div className={`flex-1 ${isLeft ? 'sm:pr-2' : 'sm:pl-2'}`}>
        <div className={`text-center font-bold text-sm mb-2 pb-2 border-b ${isLeft ? 'text-orange-300 border-orange-400/30' : 'text-orange-300 border-orange-400/30'}`}>
          {teamName}
        </div>
        <div className="space-y-2">
          {teamPlayers.map((player, playerIndex) => {
            const adpBadge = getADPDeltaBadge(player.adpDelta);
            
            return (
              <div 
                key={playerIndex}
                className="relative bg-orange-500/10 backdrop-blur-sm rounded-lg p-2 border border-orange-400/20 flex items-center gap-2 hover:bg-orange-500/20 transition-colors"
              >
                <div className="flex-shrink-0">
                  <Badge variant="outline" className="text-xs font-bold">
                    {player.position}
                  </Badge>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-sm truncate">{player.name}</div>
                  {player.round && (
                    <div className="text-xs opacity-75">Round {player.round}</div>
                  )}
                </div>
                {adpBadge && (
                  <div 
                    className={`absolute top-1 right-1 px-1 sm:px-1.5 py-0.5 text-xs font-bold rounded-full border ${adpBadge.color}`}
                    title={adpBadge.tooltip}
                  >
                    {adpBadge.text}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  function renderStackCard(stack: StackAnalysis, index: number, isMatchup = false) {
    const stackTypeBadges = getStackTypeBadges(stack.players, isMatchup);

    // For Week 17 matchups, separate players by team
    if (isMatchup && stack.nflTeam.includes('/')) {
      const [team1, team2] = stack.nflTeam.split('/');
      
      // Split players based on team affiliation from description
      const leftTeamPlayers: StackPlayer[] = [];
      const rightTeamPlayers: StackPlayer[] = [];

      stack.players.forEach(player => {
        // Use teamAffiliation field to properly separate players by their NFL teams
        if (player.teamAffiliation === team1) {
          leftTeamPlayers.push(player);
        } else if (player.teamAffiliation === team2) {
          rightTeamPlayers.push(player);
        } else {
          // Fallback if teamAffiliation doesn't match either team
          if (leftTeamPlayers.length <= rightTeamPlayers.length) {
            leftTeamPlayers.push(player);
          } else {
            rightTeamPlayers.push(player);
          }
        }
      });

      return (
        <div 
          key={`${stack.nflTeam}-${index}`} 
          className="relative overflow-hidden rounded-xl p-3 sm:p-6 border-2 transition-all duration-300 hover:scale-[1.02] hover:shadow-2xl bg-gradient-to-br from-orange-900/30 via-red-900/20 to-purple-900/30 border-orange-500/50"
        >
          {/* Background Pattern */}
          <div className="absolute inset-0 opacity-5">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,rgba(255,255,255,0.15)_1px,transparent_0)] [background-size:20px_20px]"></div>
          </div>
          
          {/* Header Section */}
          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between mb-3 sm:mb-4 gap-2">
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="px-3 sm:px-4 py-1 sm:py-2 rounded-full font-bold text-sm sm:text-lg bg-gradient-to-r from-orange-500 to-red-500 text-white shadow-lg">
                {stack.nflTeam}
              </div>
              <Badge className={`${getStackStrengthColor(stack.strength)} px-2 sm:px-3 py-1 text-xs sm:text-sm font-semibold`}>
                {stack.strength}
              </Badge>
            </div>
            
            <div className="flex items-center gap-2 px-2 sm:px-3 py-1 rounded-full text-xs sm:text-sm font-medium bg-orange-500/20 text-orange-300 border border-orange-400/30 self-start sm:self-auto">
              <span className="text-sm sm:text-lg">{getStackTypeIcon(stack.type)}</span>
              <span className="truncate">{stack.type}</span>
            </div>
          </div>

          {/* Stack Type Badges */}
          {stackTypeBadges.length > 0 && (
            <div className="relative z-10 flex flex-wrap gap-2 mb-4">
              {stackTypeBadges.map((badge, badgeIndex) => (
                <Badge 
                  key={badgeIndex} 
                  variant="outline" 
                  className="text-xs bg-orange-500/10 text-orange-300 border-orange-400/30"
                >
                  {badge}
                </Badge>
              ))}
            </div>
          )}

          {/* Two Column Layout */}
          <div className="relative z-10 flex flex-col sm:flex-row gap-3 sm:gap-4 mb-3 sm:mb-4">
            {renderTeamColumn(leftTeamPlayers, team1, true)}
            <div className="h-px sm:h-auto sm:w-px bg-gradient-to-r sm:bg-gradient-to-b from-transparent via-orange-400/30 to-transparent"></div>
            {renderTeamColumn(rightTeamPlayers, team2, false)}
          </div>

          {/* Description */}
          <div className="relative z-10 p-3 rounded-lg bg-black/20 backdrop-blur-sm border border-white/10">
            <p className="text-sm text-gray-300 leading-relaxed italic">
              {stack.description}
            </p>
          </div>
        </div>
      );
    }

    // Regular team stack rendering
    return (
      <div 
        key={`${stack.nflTeam}-${index}`} 
        className="relative overflow-hidden rounded-xl p-3 sm:p-6 border-2 transition-all duration-300 hover:scale-[1.02] hover:shadow-2xl bg-gradient-to-br from-slate-800/50 via-slate-700/30 to-slate-600/20 border-slate-500/30"
      >
        {/* Background Pattern */}
        <div className="absolute inset-0 opacity-5">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,rgba(255,255,255,0.15)_1px,transparent_0)] [background-size:20px_20px]"></div>
        </div>
        
        {/* Header Section */}
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between mb-3 sm:mb-4 gap-2">
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="px-3 sm:px-4 py-1 sm:py-2 rounded-full font-bold text-sm sm:text-lg bg-gradient-to-r from-blue-500 to-purple-500 text-white shadow-lg">
              {stack.nflTeam}
            </div>
            <Badge className={`${getStackStrengthColor(stack.strength)} px-2 sm:px-3 py-1 text-xs sm:text-sm font-semibold`}>
              {stack.strength}
            </Badge>
          </div>
          
          <div className="flex items-center gap-2 px-2 sm:px-3 py-1 rounded-full text-xs sm:text-sm font-medium bg-blue-500/20 text-blue-300 border border-blue-400/30 self-start sm:self-auto">
            <span className="text-sm sm:text-lg">{getStackTypeIcon(stack.type)}</span>
            <span className="truncate">{stack.type}</span>
          </div>
        </div>

        {/* Stack Type Badges */}
        {stackTypeBadges.length > 0 && (
          <div className="relative z-10 flex flex-wrap gap-2 mb-4">
            {stackTypeBadges.map((badge, badgeIndex) => (
              <Badge 
                key={badgeIndex} 
                variant="outline" 
                className="text-xs bg-blue-500/10 text-blue-300 border-blue-400/30"
              >
                {badge}
              </Badge>
            ))}
          </div>
        )}

        {/* Player Grid */}
        <div className="relative z-10 space-y-2 mb-3 sm:mb-4">
          {stack.players.map((player, playerIndex) => {
            const adpBadge = getADPDeltaBadge(player.adpDelta);
            
            return (
              <div 
                key={playerIndex}
                className="relative bg-slate-700/30 backdrop-blur-sm rounded-lg p-2 sm:p-3 border border-slate-600/30 flex items-center gap-2 sm:gap-3 hover:bg-slate-600/40 transition-colors"
              >
                <div className="flex-shrink-0">
                  <Badge variant="outline" className="text-xs font-bold">
                    {player.position}
                  </Badge>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-sm truncate">{player.name}</div>
                  {player.round && (
                    <div className="text-xs opacity-75">Round {player.round}</div>
                  )}
                </div>
                {adpBadge && (
                  <div 
                    className={`absolute top-1 right-1 px-1 sm:px-1.5 py-0.5 text-xs font-bold rounded-full border ${adpBadge.color}`}
                    title={adpBadge.tooltip}
                  >
                    {adpBadge.text}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Description */}
        <div className="relative z-10 p-3 rounded-lg bg-black/20 backdrop-blur-sm border border-white/10">
          <p className="text-sm text-gray-300 leading-relaxed italic">
            {stack.description}
          </p>
        </div>
      </div>
    );
  }

  if (stacks.length === 0) {
    return (
      <Card className="glass-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-white">
            <Users className="h-5 w-5" />
            Stack Analysis
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <Target className="h-12 w-12 mx-auto text-gray-500 mb-4" />
            <p className="text-gray-400 text-lg font-medium mb-2">No Team Stacks Detected</p>
            <p className="text-gray-500 text-sm">
              Draft multiple players from the same NFL team to create stack correlations and unlock ceiling potential.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Separate Week 17 matchups from regular team stacks
  const week17Stacks = stacks.filter(stack => stack.type === 'Week 17 Matchup');
  const teamStacks = stacks.filter(stack => stack.type !== 'Week 17 Matchup');

  return (
    <div className="space-y-6">
      {/* Championship Week Matchups Section */}
      {week17Stacks.length > 0 && (
        <div>
          <div className="flex items-center gap-3 mb-4">
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-full bg-gradient-to-r from-orange-500 to-red-500 flex items-center justify-center">
                <span className="text-lg">🏆</span>
              </div>
              <div>
                <h2 className="text-xl font-bold text-white">Championship Week Matchups</h2>
                <p className="text-sm text-gray-400">Week 17</p>
              </div>
            </div>
            <div className="flex-1 flex justify-end">
              <Badge variant="outline" className="bg-orange-500/10 text-orange-300 border-orange-400/30">
                {week17Stacks.length} {week17Stacks.length === 1 ? 'Matchup' : 'Matchups'}
              </Badge>
            </div>
          </div>
          
          <div className="grid gap-4 sm:gap-6">
            {week17Stacks.map((stack, index) => renderStackCard(stack, index, true))}
          </div>
          
          {/* Championship Week Summary */}
          <div className="mt-4 p-4 rounded-lg bg-gradient-to-r from-orange-900/20 to-red-900/20 border border-orange-500/30">
            <h3 className="font-semibold text-orange-300 mb-2">Championship Week Advantage</h3>
            <p className="text-sm text-gray-300 leading-relaxed">
              Having players from both sides of a Week 17 matchup creates elite ceiling potential when both teams need wins for playoff positioning.
            </p>
          </div>
        </div>
      )}

      {/* Team Stacks Section */}
      {teamStacks.length > 0 && (
        <div>
          <div className="flex items-center gap-3 mb-4">
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-full bg-gradient-to-r from-blue-500 to-purple-500 flex items-center justify-center">
                <span className="text-lg">🤝</span>
              </div>
              <div>
                <h2 className="text-xl font-bold text-white">Team Stacks</h2>
                <p className="text-sm text-gray-400">Same-team correlations</p>
              </div>
            </div>
            <div className="flex-1 flex justify-end">
              <Badge variant="outline" className="bg-blue-500/10 text-blue-300 border-blue-400/30">
                {teamStacks.length} {teamStacks.length === 1 ? 'Stack' : 'Stacks'}
              </Badge>
            </div>
          </div>
          
          <div className="grid gap-4 sm:gap-6">
            {teamStacks.map((stack, index) => renderStackCard(stack, index, false))}
          </div>
        </div>
      )}

      {/* Summary Section */}
      <div className="flex flex-col sm:flex-row gap-4 sm:gap-6">
        <div className="flex-1 p-4 rounded-lg bg-gradient-to-r from-slate-800/50 to-slate-700/30 border border-slate-600/30">
          <div className="flex items-center gap-2 mb-2">
            <TrendingUp className="h-5 w-5 text-green-400" />
            <span className="font-semibold text-white">Total Correlations</span>
          </div>
          <div className="text-2xl font-bold text-white">{stacks.length}</div>
        </div>
        
        {week17Stacks.length > 0 && (
          <div className="flex-1 p-4 rounded-lg bg-gradient-to-r from-orange-800/50 to-red-800/30 border border-orange-600/30">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-lg">🏆</span>
              <span className="font-semibold text-white">Week 17 Matchups</span>
            </div>
            <div className="text-2xl font-bold text-white">{week17Stacks.length}</div>
          </div>
        )}
        
        <div className="flex-1 p-4 rounded-lg bg-gradient-to-r from-yellow-800/50 to-orange-800/30 border border-yellow-600/30">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-lg">⭐</span>
            <span className="font-semibold text-white">Elite Strength</span>
          </div>
          <div className="text-2xl font-bold text-white">
            {stacks.filter(s => s.strength === 'Elite').length}
          </div>
        </div>
      </div>
    </div>
  );
}