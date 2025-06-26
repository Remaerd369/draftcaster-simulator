// Advanced Stack Badge Taxonomy with Team-Specific Labeling
// Based on comprehensive badge requirements for DraftCaster

export interface StackBadge {
  name: string;
  icon: string;
  requirements: string;
  description: string;
}

export const STACK_BADGE_TAXONOMY: Record<string, StackBadge> = {
  // Week 17 Matchup/Game Stack Badges
  'WEEK_17_CORRELATION': {
    name: 'Week 17 Correlation',
    icon: '🏆',
    requirements: '1+ player from each W17-opposing team',
    description: 'Both teams have a player for championship week'
  },
  'GAME_STACK_2V2': {
    name: 'Game Stack (2v2)',
    icon: '🔥', 
    requirements: '2+ players from each team in same NFL game',
    description: 'True "game stack" for max shootout upside'
  },
  'GAME_ONSLAUGHT_3V3': {
    name: 'Game Onslaught (3v3+)',
    icon: '💥',
    requirements: '3+ from each side, same game',
    description: 'Maximize game environment, unique upside'
  },
  'BRING_BACK_STACK': {
    name: 'Bring-back Stack',
    icon: '🔄',
    requirements: 'RB/WR/TE from both sides, same game',
    description: '"Bring-back" for correlated playoff exposure'
  },

  // Team Core/Heavy Stack Badges  
  'TEAM_TRIPLE_CORE': {
    name: 'Team Triple Core',
    icon: '👑',
    requirements: 'QB + RB + WR from same team',
    description: "Team's offensive core stack"
  },
  'TEAM_QUAD_STACK': {
    name: 'Team Quad Stack', 
    icon: '🏰',
    requirements: 'QB + 2 WR + RB/TE from same team',
    description: 'Main pass/catch/core group'
  },
  'WR_AVALANCHE': {
    name: 'WR Avalanche',
    icon: '🌊',
    requirements: '3+ WR from same team',
    description: 'Heavy pass game exposure'
  },
  'BACKFIELD_STACK': {
    name: 'Backfield Stack',
    icon: '🚚',
    requirements: '2+ RB from same team', 
    description: 'Handcuff or RB committee'
  },
  'QB_2WR_STACK': {
    name: 'QB + 2 WR Stack',
    icon: '🎯',
    requirements: 'QB + 2 WR from same team',
    description: 'Classic alpha stack'
  },
  'QB_TE_STACK': {
    name: 'QB + TE Stack',
    icon: '🪝',
    requirements: 'QB + TE from same team',
    description: 'QB/TE pairing'
  },
  'RB_WR_STACK': {
    name: 'RB + WR Stack',
    icon: '⚡',
    requirements: 'RB + WR from same team',
    description: 'Primary RB/WR duo'
  },
  'TEAM_ONSLAUGHT': {
    name: 'Team Onslaught',
    icon: '🧨',
    requirements: '4+ from same team',
    description: 'Team onslaught'
  }
};

export function generateTeamSpecificBadges(
  team: string, 
  players: any[], 
  isWeek17Matchup: boolean = false
): string[] {
  const badges: string[] = [];
  
  const positionCounts = players.reduce((acc, p) => {
    acc[p.position] = (acc[p.position] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const hasQB = positionCounts.QB >= 1;
  const hasRB = positionCounts.RB >= 1;
  const hasWR = positionCounts.WR >= 1;
  const hasTE = positionCounts.TE >= 1;

  // Team-specific badge generation with proper hierarchy
  if (players.length >= 4 && hasQB && positionCounts.WR >= 2 && (hasRB || hasTE)) {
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
  }

  return badges;
}

export function generateWeek17MatchupBadges(
  team1: string,
  team1Players: any[],
  team2: string, 
  team2Players: any[]
): string[] {
  const badges: string[] = [];
  const totalTeam1 = team1Players.length;
  const totalTeam2 = team2Players.length;

  // Game environment badges
  if (totalTeam1 >= 3 && totalTeam2 >= 3) {
    badges.push(`💥 Game Onslaught: ${team1} ${totalTeam1} + ${team2} ${totalTeam2}`);
  } else if (totalTeam1 >= 2 && totalTeam2 >= 2) {
    badges.push(`🔥 Game Stack: ${team1} ${totalTeam1} + ${team2} ${totalTeam2}`);
  } else {
    badges.push(`🏆 Week 17 Correlation: ${team1} vs ${team2}`);
  }

  // Add team-specific badges for each side
  if (team1Players.length >= 2) {
    badges.push(...generateTeamSpecificBadges(team1, team1Players, true));
  }
  if (team2Players.length >= 2) {
    badges.push(...generateTeamSpecificBadges(team2, team2Players, true));
  }

  // Bring-back detection
  if (totalTeam1 === 1 || totalTeam2 === 1) {
    const lonePlayer = totalTeam1 === 1 ? team1Players[0] : team2Players[0];
    if (['RB', 'WR', 'TE', 'QB'].includes(lonePlayer.position)) {
      badges.push(`🔄 Bring-Back: vs ${lonePlayer.position}`);
    }
  }

  return badges;
}