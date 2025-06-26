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
  
  console.log('🔍 StackAnalysis Debug:', {
    totalStacks: stacks.length,
    week17Count: week17Matchups.length,
    teamStackCount: teamStacks.length,
    week17Teams: week17Matchups.map(s => s.nflTeam),
    teamStackTeams: teamStacks.map(s => ({ team: s.nflTeam, type: s.type }))
  });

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
    
    const isSteal = adpDelta >= 3;
    const isReach = adpDelta <= -3;
    
    if (isSteal) {
      return {
        text: `+${adpDelta.toFixed(1)}`,
        color: 'bg-green-500/90 text-white border-green-400',
        tooltip: `Steal - ADP ${adpDelta.toFixed(1)} spots later`
      };
    } else if (isReach) {
      return {
        text: `${adpDelta.toFixed(1)}`,
        color: 'bg-red-500/90 text-white border-red-400',
        tooltip: `Reach - ADP ${Math.abs(adpDelta).toFixed(1)} spots earlier`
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

  function getStackTypeBadges(players: StackPlayer[]) {
    const badges = [];
    const positionCounts = { QB: 0, RB: 0, WR: 0, TE: 0 };
    
    players.forEach(p => {
      if (positionCounts.hasOwnProperty(p.position)) {
        positionCounts[p.position as keyof typeof positionCounts]++;
      }
    });

    // Stack type detection logic (same as draft badging)
    if (positionCounts.QB >= 1 && positionCounts.WR >= 2) badges.push('Game Stack');
    if (positionCounts.QB >= 1 && positionCounts.WR >= 1) badges.push('Skinny Stack');
    if (positionCounts.WR >= 3) badges.push('WR Heavy');
    if (positionCounts.RB >= 2) badges.push('RB Stack');
    if (positionCounts.QB >= 2) badges.push('QB Stack');

    return badges;
  }

  function renderTeamColumn(teamPlayers: StackPlayer[], teamName: string, isLeft: boolean) {
    return (
      <div className={`flex-1 ${isLeft ? 'pr-3' : 'pl-3'}`}>
        <div className={`text-center mb-3 px-3 py-2 rounded-lg font-bold text-sm ${
          isLeft ? 'bg-blue-500/20 text-blue-300 border border-blue-400/30' : 'bg-red-500/20 text-red-300 border border-red-400/30'
        }`}>
          {teamName}
        </div>
        <div className="space-y-2">
          {teamPlayers.map((player, playerIndex) => {
            const adpBadge = getADPDeltaBadge(player.adpDelta);
            return (
              <div 
                key={`${player.name}-${playerIndex}`}
                className={`relative flex items-center gap-3 p-3 rounded-lg border ${getPositionColor(player.position)} backdrop-blur-sm`}
              >
                <div className="flex-shrink-0">
                  <Badge variant="outline" className="text-xs font-bold">
                    {player.position}
                  </Badge>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold truncate">{player.name}</div>
                  {player.round && (
                    <div className="text-xs opacity-75">Round {player.round}</div>
                  )}
                </div>
                {adpBadge && (
                  <div 
                    className={`absolute top-1 right-1 px-1.5 py-0.5 text-xs font-bold rounded-full border ${adpBadge.color}`}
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
    const stackTypeBadges = getStackTypeBadges(stack.players);

    // For Week 17 matchups, separate players by team
    if (isMatchup && stack.nflTeam.includes('/')) {
      const [team1, team2] = stack.nflTeam.split('/');
      
      // Split players based on team affiliation from description
      const leftTeamPlayers: StackPlayer[] = [];
      const rightTeamPlayers: StackPlayer[] = [];

      stack.players.forEach(player => {
        // Use teamAffiliation if available, otherwise fall back to name-based detection
        if (player.teamAffiliation) {
          if (player.teamAffiliation === team1) {
            leftTeamPlayers.push(player);
          } else {
            rightTeamPlayers.push(player);
          }
        } else {
          // Fallback: detect team by player NFL team for MIA vs TB matchup
          if (stack.description.includes('MIA vs TB')) {
            if (['Tyreek Hill', 'Tua Tagovailoa'].includes(player.name)) {
              leftTeamPlayers.push(player);
            } else if (['Mike Evans', 'Chris Godwin', 'Baker Mayfield'].includes(player.name)) {
              rightTeamPlayers.push(player);
            }
          } else if (stack.description.includes('MIN vs DET')) {
            if (['Justin Jefferson', 'Aaron Jones'].includes(player.name)) {
              leftTeamPlayers.push(player);
            } else if (['Amon-Ra St. Brown', 'Jahmyr Gibbs'].includes(player.name)) {
              rightTeamPlayers.push(player);
            }
          } else {
            // For other matchups, split evenly
            if (leftTeamPlayers.length <= rightTeamPlayers.length) {
              leftTeamPlayers.push(player);
            } else {
              rightTeamPlayers.push(player);
            }
          }
        }
      });

      return (
        <div 
          key={`${stack.nflTeam}-${index}`} 
          className="relative overflow-hidden rounded-xl p-6 border-2 transition-all duration-300 hover:scale-[1.02] hover:shadow-2xl bg-gradient-to-br from-orange-900/30 via-red-900/20 to-purple-900/30 border-orange-500/50"
        >
          {/* Background Pattern */}
          <div className="absolute inset-0 opacity-5">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,rgba(255,255,255,0.15)_1px,transparent_0)] [background-size:20px_20px]"></div>
          </div>
          
          {/* Header Section */}
          <div className="relative z-10 flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="px-4 py-2 rounded-full font-bold text-lg bg-gradient-to-r from-orange-500 to-red-500 text-white shadow-lg">
                {stack.nflTeam}
              </div>
              <Badge className={`${getStackStrengthColor(stack.strength)} px-3 py-1 text-sm font-semibold`}>
                {stack.strength}
              </Badge>
            </div>
            
            <div className="flex items-center gap-2 px-3 py-1 rounded-full text-sm font-medium bg-orange-500/20 text-orange-300 border border-orange-400/30">
              <span className="text-lg">{getStackTypeIcon(stack.type)}</span>
              {stack.type}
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
          <div className="relative z-10 flex gap-4 mb-4">
            {renderTeamColumn(leftTeamPlayers, team1, true)}
            <div className="w-px bg-gradient-to-b from-transparent via-orange-400/30 to-transparent"></div>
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
        className="relative overflow-hidden rounded-xl p-6 border-2 transition-all duration-300 hover:scale-[1.02] hover:shadow-2xl bg-gradient-to-br from-slate-800/50 via-slate-700/30 to-slate-600/20 border-slate-500/30"
      >
        {/* Background Pattern */}
        <div className="absolute inset-0 opacity-5">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,rgba(255,255,255,0.15)_1px,transparent_0)] [background-size:20px_20px]"></div>
        </div>
        
        {/* Header Section */}
        <div className="relative z-10 flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="px-4 py-2 rounded-full font-bold text-lg bg-gradient-to-r from-slate-600 to-slate-700 text-white shadow-lg">
              {stack.nflTeam}
            </div>
            <Badge className={`${getStackStrengthColor(stack.strength)} px-3 py-1 text-sm font-semibold`}>
              {stack.strength}
            </Badge>
          </div>
          
          <div className="flex items-center gap-2 px-3 py-1 rounded-full text-sm font-medium bg-slate-500/20 text-slate-300 border border-slate-400/30">
            <span className="text-lg">{getStackTypeIcon(stack.type)}</span>
            {stack.type}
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
        <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
          {stack.players.map((player, playerIndex) => {
            const adpBadge = getADPDeltaBadge(player.adpDelta);
            return (
              <div 
                key={`${player.name}-${playerIndex}`}
                className={`relative flex items-center gap-3 p-3 rounded-lg border ${getPositionColor(player.position)} backdrop-blur-sm`}
              >
                <div className="flex-shrink-0">
                  <Badge variant="outline" className="text-xs font-bold">
                    {player.position}
                  </Badge>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold truncate">{player.name}</div>
                  {player.round && (
                    <div className="text-xs opacity-75">Round {player.round}</div>
                  )}
                </div>
                {adpBadge && (
                  <div 
                    className={`absolute top-1 right-1 px-1.5 py-0.5 text-xs font-bold rounded-full border ${adpBadge.color}`}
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
      <CardContent className="space-y-6">
        
        {/* Week 17 Championship Matchups Section */}
        {week17Matchups.length > 0 && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 mb-4">
              <Trophy className="h-5 w-5 text-orange-400" />
              <h3 className="text-lg font-semibold text-orange-400">Championship Week Matchups</h3>
              <Badge className="bg-orange-500/20 text-orange-300 border-orange-400/30">
                Week 17
              </Badge>
            </div>
            
            <div className="space-y-4">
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
          <div className="space-y-4">
            <div className="flex items-center gap-2 mb-4">
              <Users className="h-5 w-5 text-blue-400" />
              <h3 className="text-lg font-semibold text-blue-400">Team Stacks</h3>
              <Badge className="bg-blue-500/20 text-blue-300 border-blue-400/30">
                {teamStacks.length} {teamStacks.length === 1 ? 'Stack' : 'Stacks'}
              </Badge>
            </div>
            
            <div className="space-y-4">
              {teamStacks.map((stack, index) => renderStackCard(stack, index, false))}
            </div>
          </div>
        )}

        {/* Team Stacks Section */}
        {teamStacks.length > 0 && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 mb-4">
              <Users className="h-5 w-5 text-blue-400" />
              <h3 className="text-lg font-semibold text-blue-400">Team Correlations</h3>
              <Badge className="bg-blue-500/20 text-blue-300 border-blue-400/30">
                {teamStacks.length} Stack{teamStacks.length !== 1 ? 's' : ''}
              </Badge>
            </div>
            
            <div className="grid gap-4">
              {teamStacks.map((stack, index) => renderStackCard(stack, index, false))}
            </div>
          </div>
        )}

        {/* Summary Statistics */}
        <div className="mt-8 p-6 rounded-xl bg-gradient-to-r from-slate-800/50 to-slate-700/30 border border-slate-500/30">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-center">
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