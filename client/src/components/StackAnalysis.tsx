import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Trophy, Users, Zap, Crown } from "lucide-react";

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
  // Separate team stacks from Week 17 matchups
  // Properly separate Week 17 matchups from regular team stacks
  const week17Matchups = stacks.filter(stack => stack.type === 'Week 17 Matchup');
  const teamStacks = stacks.filter(stack => stack.type !== 'Week 17 Matchup');
  


  function getStackStrengthColor(strength: string) {
    switch (strength) {
      case 'Elite':
        return 'bg-gradient-to-r from-purple-500 to-pink-500 text-white shadow-lg';
      case 'Strong':
        return 'bg-gradient-to-r from-green-500 to-emerald-500 text-white shadow-lg';
      case 'Decent':
        return 'bg-gradient-to-r from-blue-500 to-cyan-500 text-white shadow-lg';
      case 'Weak':
        return 'bg-gradient-to-r from-orange-500 to-red-500 text-white shadow-lg';
      default:
        return 'bg-gradient-to-r from-gray-500 to-slate-500 text-white shadow-lg';
    }
  }

  function getADPDeltaBadge(adpDelta?: number) {
    if (!adpDelta || Math.abs(adpDelta) < 3) {
      return null; // Neutral picks don't show badge
    }
    
    const isReach = adpDelta >= 3; // Positive = drafted before ADP = reach (RED)
    const isSteal = adpDelta <= -3; // Negative = drafted after ADP = steal (GREEN)
    
    if (isReach) {
      return {
        text: `+${adpDelta.toFixed(1)}`,
        color: 'bg-red-500/90 text-white border-red-400',
        tooltip: `Reach - Drafted ${adpDelta.toFixed(1)} spots before ADP`
      };
    } else if (isSteal) {
      return {
        text: `${adpDelta.toFixed(1)}`,
        color: 'bg-green-500/90 text-white border-green-400',
        tooltip: `Steal - Drafted ${Math.abs(adpDelta).toFixed(1)} spots after ADP`
      };
    }
    
    return null;
  }

  function getPositionColor(position: string) {
    switch (position) {
      case 'QB':
        return 'bg-red-500/90 text-white border-red-400 shadow-md';
      case 'RB':
        return 'bg-green-500/90 text-white border-green-400 shadow-md';
      case 'WR':
        return 'bg-yellow-500/90 text-black border-yellow-400 shadow-md';
      case 'TE':
        return 'bg-blue-500/90 text-white border-blue-400 shadow-md';
      default:
        return 'bg-gray-500/90 text-white border-gray-400 shadow-md';
    }
  }

  function getStackTypeIcon(type: string) {
    if (type.includes('Week 17')) return '🏆';
    if (type.includes('Super')) return '⭐';
    if (type.includes('Heavy')) return '💪';
    if (type.includes('RB')) return '🏃';
    return '🤝';
  }

  function getStackTypeBadges(players: StackPlayer[], isWeek17Matchup: boolean = false) {
    const badges = [];
    
    if (isWeek17Matchup) {
      // Week 17 matchup badges with team-specific labeling
      const teamGroups = players.reduce((acc, player) => {
        const team = player.teamAffiliation || '';
        if (!acc[team]) acc[team] = [];
        acc[team].push(player);
        return acc;
      }, {} as Record<string, StackPlayer[]>);

      const teamNames = Object.keys(teamGroups);
      const teamCounts = teamNames.map(team => teamGroups[team].length);
      
      // Game environment badges based on team distribution
      if (teamCounts.every(count => count >= 3)) {
        badges.push(`💥 Game Onslaught: ${teamNames[0]} ${teamCounts[0]} + ${teamNames[1]} ${teamCounts[1]}`);
      } else if (teamCounts.every(count => count >= 2)) {
        badges.push(`🔥 Game Stack: ${teamNames[0]} ${teamCounts[0]} + ${teamNames[1]} ${teamCounts[1]}`);
      } else {
        badges.push(`🏆 Week 17 Correlation: ${teamNames.join(' vs ')}`);
      }

      // Team-specific badges for each side using advanced taxonomy
      Object.entries(teamGroups).forEach(([team, teamPlayers]) => {
        if (teamPlayers.length >= 2) {
          const teamPositions = teamPlayers.reduce((acc, p) => {
            acc[p.position] = (acc[p.position] || 0) + 1;
            return acc;
          }, {} as Record<string, number>);

          const hasQB = teamPositions.QB >= 1;
          const hasRB = teamPositions.RB >= 1;
          const hasWR = teamPositions.WR >= 1;
          const hasTE = teamPositions.TE >= 1;

          // Team-specific badge generation with proper hierarchy
          if (teamPlayers.length >= 4 && hasQB && teamPositions.WR >= 2 && (hasRB || hasTE)) {
            badges.push(`🧨 ${team} Team Onslaught`);
          } else if (hasQB && hasRB && hasWR) {
            badges.push(`👑 ${team} Team Triple Core`);
          } else if (hasQB && teamPositions.WR >= 2 && (hasRB || hasTE)) {
            badges.push(`🏰 ${team} Team Quad Stack`);
          } else if (teamPositions.WR >= 3) {
            badges.push(`🌊 ${team} WR Avalanche`);
          } else if (hasQB && teamPositions.WR >= 2) {
            badges.push(`🎯 ${team} QB + 2 WR Stack`);
          } else if (teamPositions.RB >= 2) {
            badges.push(`🚚 ${team} Backfield Stack`);
          } else if (hasQB && hasTE) {
            badges.push(`🪝 ${team} QB + TE Stack`);
          } else if (hasRB && hasWR) {
            badges.push(`⚡ ${team} RB + WR Stack`);
          }
        }
      });

      // Bring-back detection for Week 17 matchups
      const bringBackTeamCounts = players.reduce((acc, player) => {
        const team = player.teamAffiliation || '';
        acc[team] = (acc[team] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);
      
      const loneTeam = Object.entries(bringBackTeamCounts).find(([team, count]) => count === 1);
      if (loneTeam) {
        const lonePlayer = players.find(p => p.teamAffiliation === loneTeam[0]);
        if (lonePlayer && ['RB', 'WR', 'QB', 'TE'].includes(lonePlayer.position)) {
          badges.push(`🔄 Bring-Back: vs ${lonePlayer.position}`);
        }
      }
    } else {
      // Regular team stack badges with team-specific labeling
      const team = players[0]?.teamAffiliation || 'Team';
      const positionCounts = players.reduce((acc, p) => {
        acc[p.position] = (acc[p.position] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      const hasQB = positionCounts.QB >= 1;
      const hasRB = positionCounts.RB >= 1;
      const hasWR = positionCounts.WR >= 1;
      const hasTE = positionCounts.TE >= 1;
      const totalPlayers = players.length;

      // Apply advanced taxonomy with team-specific naming
      if (totalPlayers >= 4 && hasQB && positionCounts.WR >= 2 && (hasRB || hasTE)) {
        badges.push(`🧨 ${team} Team Onslaught`);
      } else if (hasQB && hasRB && hasWR) {
        badges.push(`👑 ${team} Team Triple Core`);
      } else if (hasQB && positionCounts.WR >= 2 && (hasRB || hasTE)) {
        badges.push(`🏰 ${team} Team Quad Stack`);
      } else if (positionCounts.WR >= 3) {
        badges.push(`🌊 ${team} WR Avalanche`);
      } else if (hasQB && positionCounts.WR >= 2) {
        badges.push(`🎯 ${team} QB + 2 WR Stack`);
      } else if (positionCounts.RB >= 2) {
        badges.push(`🚚 ${team} Backfield Stack`);
      } else if (hasQB && hasTE) {
        badges.push(`🪝 ${team} QB + TE Stack`);
      } else if (hasRB && hasWR) {
        badges.push(`⚡ ${team} RB + WR Stack`);
      } else if (positionCounts.WR >= 2) {
        badges.push(`✈️ ${team} WR/TE Pass Stack`);
      } else {
        badges.push(`🤝 ${team} Team Stack`);
      }
    }

    return badges;
  }

  function renderTeamColumn(teamPlayers: StackPlayer[], teamName: string, isLeft: boolean) {
    return (
      <div className={`flex-1 ${isLeft ? 'sm:pr-3' : 'sm:pl-3'}`}>
        <div className={`text-center mb-2 sm:mb-3 px-2 sm:px-3 py-1 sm:py-2 rounded-lg font-bold text-xs sm:text-sm ${
          isLeft ? 'bg-blue-500/20 text-blue-300 border border-blue-400/30' : 'bg-red-500/20 text-red-300 border border-red-400/30'
        }`}>
          {teamName}
        </div>
        <div className="space-y-1 sm:space-y-2">
          {teamPlayers.map((player, playerIndex) => {
            const adpBadge = getADPDeltaBadge(player.adpDelta);
            return (
              <div 
                key={`${player.name}-${playerIndex}`}
                className={`relative flex items-center gap-2 sm:gap-3 p-2 sm:p-3 rounded-lg border ${getPositionColor(player.position)} backdrop-blur-sm`}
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
    const isWeek17Matchup = stack.type === 'Week 17 Matchup';
    
    return (
      <div key={index} className="mb-4">
        <div className="text-sm font-medium text-gray-700 mb-1">
          {isWeek17Matchup ? "Week 17 Matchup" : "Team Stack"}
        </div>
        <div className="text-lg font-bold text-gray-900 mb-1">
          {stack.nflTeam} • {stack.players.length} players
        </div>
        <div className="text-sm font-medium text-gray-900 mb-2">
          Elite
        </div>
        <p className="text-sm text-gray-600 mb-3 leading-relaxed">
          {stack.description}
        </p>
        <div className="space-y-1">
          {stack.players.map((player, idx) => (
            <div key={idx} className="text-sm text-gray-700">
              ({player.position})
            </div>
          ))}
        </div>
      </div>
    );
  }

  function renderStackCardOld(stack: StackAnalysis, index: number, isMatchup = false) {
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
            <div className="px-3 sm:px-4 py-1 sm:py-2 rounded-full font-bold text-sm sm:text-lg bg-gradient-to-r from-slate-600 to-slate-700 text-white shadow-lg">
              {stack.nflTeam}
            </div>
            <Badge className={`${getStackStrengthColor(stack.strength)} px-2 sm:px-3 py-1 text-xs sm:text-sm font-semibold`}>
              {stack.strength}
            </Badge>
          </div>
          
          <div className="flex items-center gap-2 px-2 sm:px-3 py-1 rounded-full text-xs sm:text-sm font-medium bg-slate-500/20 text-slate-300 border border-slate-400/30 self-start sm:self-auto">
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
                className="text-xs bg-slate-500/10 text-slate-300 border-slate-400/30"
              >
                {badge}
              </Badge>
            ))}
          </div>
        )}

        {/* Players Grid */}
        <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3 mb-3 sm:mb-4">
          {stack.players.map((player, playerIndex) => {
            const adpBadge = getADPDeltaBadge(player.adpDelta);
            return (
              <div 
                key={`${player.name}-${playerIndex}`}
                className={`relative flex items-center gap-2 sm:gap-3 p-2 sm:p-3 rounded-lg border ${getPositionColor(player.position)} backdrop-blur-sm`}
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
          <div className="text-center py-12">
            <Users className="h-16 w-16 text-gray-500 mx-auto mb-4" />
            <div className="text-gray-400 text-lg mb-2">No correlations detected</div>
            <div className="text-sm text-gray-500">Consider building QB + WR stacks for ceiling potential</div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="glass-card">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-white">
          <Zap className="h-5 w-5 text-blue-400" />
          Stack Analysis
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 sm:space-y-6 p-3 sm:p-6">
        
        {/* Week 17 Championship Matchups Section */}
        {week17Matchups.length > 0 && (
          <div className="space-y-3 sm:space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 mb-3 sm:mb-4">
              <div className="flex items-center gap-2">
                <Trophy className="h-4 sm:h-5 w-4 sm:w-5 text-orange-400" />
                <h3 className="text-base sm:text-lg font-semibold text-orange-400">Championship Week Matchups</h3>
              </div>
              <Badge className="bg-orange-500/20 text-orange-300 border-orange-400/30 self-start sm:self-auto">
                Week 17
              </Badge>
            </div>
            
            <div className="space-y-3 sm:space-y-4">
              {week17Matchups.map((stack, index) => renderStackCard(stack, index, true))}
            </div>
            
            <div className="p-4 rounded-lg bg-gradient-to-r from-orange-500/10 to-red-500/10 border border-orange-500/20">
              <div className="flex items-center gap-2 mb-2">
                <Crown className="h-4 w-4 text-orange-400" />
                <span className="text-sm font-semibold text-orange-300">Championship Week Advantage</span>
              </div>
              <p className="text-xs text-gray-300 leading-relaxed">
                Having players from both sides of a Week 17 matchup creates elite ceiling potential when both teams need wins for playoff positioning.
              </p>
            </div>
          </div>
        )}

        {/* Separator if both sections exist */}
        {week17Matchups.length > 0 && teamStacks.length > 0 && (
          <Separator className="my-6 bg-gradient-to-r from-transparent via-slate-500 to-transparent" />
        )}

        {/* Team Stacks Section */}
        {teamStacks.length > 0 && (
          <div className="space-y-3 sm:space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 mb-3 sm:mb-4">
              <div className="flex items-center gap-2">
                <Users className="h-4 sm:h-5 w-4 sm:w-5 text-blue-400" />
                <h3 className="text-base sm:text-lg font-semibold text-blue-400">Team Stacks</h3>
              </div>
              <Badge className="bg-blue-500/20 text-blue-300 border-blue-400/30 self-start sm:self-auto">
                {teamStacks.length} {teamStacks.length === 1 ? 'Stack' : 'Stacks'}
              </Badge>
            </div>
            
            <div className="space-y-3 sm:space-y-4">
              {teamStacks.map((stack, index) => renderStackCard(stack, index, false))}
            </div>
          </div>
        )}



        {/* Summary Statistics */}
        <div className="mt-6 sm:mt-8 p-3 sm:p-6 rounded-xl bg-gradient-to-r from-slate-800/50 to-slate-700/30 border border-slate-500/30">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 text-center">
            <div>
              <div className="text-2xl font-bold text-white">{stacks.length}</div>
              <div className="text-xs text-gray-400">Total Correlations</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-orange-400">{week17Matchups.length}</div>
              <div className="text-xs text-gray-400">Week 17 Matchups</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-green-400">
                {stacks.filter(s => s.strength === 'Elite').length}
              </div>
              <div className="text-xs text-gray-400">Elite Strength</div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}