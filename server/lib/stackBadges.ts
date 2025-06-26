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
  'WEEK_17_MATCHUP': {
    name: 'Week 17 Matchup',
    icon: '🏆',
    requirements: '1+ from each team, playing each other in W17',
    description: 'Both sides of W17 matchup'
  },
  'GAME_STACK_2V2': {
    name: 'Game Stack',
    icon: '🏈',
    requirements: '2v2, same NFL game',
    description: '2+ from both teams in one game'
  },
  'GAME_STACK_3V3': {
    name: 'Game Stack',
    icon: '💥',
    requirements: '3v3+, same NFL game',
    description: '3+ from both teams in one game'
  },
  'BRING_BACK': {
    name: 'Bring-Back',
    icon: '🔄',
    requirements: 'RB/WR/TE from both sides',
    description: 'Skill player from each team, same game'
  },

  // Team Core/Heavy Stack Badges  
  'TEAM_STACK': {
    name: 'Team Stack',
    icon: '🤝',
    requirements: '2+ players, same team',
    description: 'Usually QB + WR or RB'
  },
  'WR_DUO': {
    name: 'WR Duo',
    icon: '🤝',
    requirements: 'WR + WR',
    description: '2+ WR, same team'
  },
  'SKILL_STACK': {
    name: 'Skill Stack',
    icon: '🤝',
    requirements: 'RB+WR+TE, etc.',
    description: '3+ RB/WR/TE, same team'
  },
  'SKINNY_STACK': {
    name: 'Skinny Stack',
    icon: '🤝',
    requirements: 'QB + WR or RB or TE',
    description: 'QB + one skill, same team'
  },
  'HANDCUFF': {
    name: 'Handcuff',
    icon: '🔗',
    requirements: 'RB + RB',
    description: '2 RB, same team'
  },
  'POWER_STACK': {
    name: 'Power Stack',
    icon: '🎯',
    requirements: 'RB + TE',
    description: 'RB + TE, same team'
  },
  'QB_STACK': {
    name: 'QB Stack',
    icon: '🎯',
    requirements: 'QB + WR, QB + WR + WR, etc.',
    description: 'QB + skill(s), same team'
  },
  'DOUBLE_STACK': {
    name: 'Double Stack',
    icon: '👬',
    requirements: 'QB + WR + WR',
    description: 'QB + 2 WR, same team'
  },
  'TEAM_CORE': {
    name: 'Team Core',
    icon: '👑',
    requirements: 'All three',
    description: 'QB + RB + WR, same team'
  },
  'ONSLAUGHT': {
    name: 'Onslaught',
    icon: '🧨',
    requirements: 'Any 4+',
    description: '4+ same team'
  },
  'WR_AVALANCHE': {
    name: 'WR Avalanche',
    icon: '🌊',
    requirements: 'Either type',
    description: '3+ WR, same team or 5+ WR on roster'
  },

  // Draft Strategy Badges
  'ANCHOR_RB': {
    name: 'Anchor RB',
    icon: '🦸',
    requirements: '1 RB in rounds 1–3',
    description: '1 RB early, WR-heavy after'
  },
  'ZERO_RB': {
    name: 'Zero RB',
    icon: '🚫',
    requirements: 'No RBs rounds 1–5',
    description: 'No RB rounds 1–5'
  },
  'ROBUST_RB': {
    name: 'Robust RB',
    icon: '💪',
    requirements: 'RB in rounds 1,2,5',
    description: '3+ RB in first 5'
  },
  '4WR_EARLY': {
    name: '4WR Early',
    icon: '⚡',
    requirements: 'WR in rounds 1–6',
    description: '4+ WR in first 6'
  },
  'LATE_QB': {
    name: 'Late QB',
    icon: '⏰',
    requirements: 'No QB before round 9',
    description: 'First QB after round 8'
  },
  'HYPERFRAGILE': {
    name: 'Hyperfragile',
    icon: '🔺',
    requirements: '2–3 RBs by round 7, rest WR/TE',
    description: '2–3 RBs total, all early, rest WR/TE'
  },
  'DIVERSIFIED': {
    name: 'Diversified',
    icon: '🌐',
    requirements: 'Roster constraint',
    description: 'No more than 1 from any team'
  },
  'CONTRARIAN': {
    name: 'Contrarian',
    icon: '👽',
    requirements: 'Under-the-radar teams',
    description: '3+ players from <20% drafted teams'
  },
  'MAXIMUM_CORRELATION': {
    name: 'Maximum Correlation',
    icon: '🔥',
    requirements: 'Multiple stacks in lineup',
    description: '2+ game stacks'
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
  const totalPlayers = players.length;

  // Apply complete badge taxonomy with team-specific naming (only most relevant badge)
  if (totalPlayers >= 4) {
    badges.push(`🧨 ${team} Onslaught`);
  } else if (hasQB && hasRB && hasWR) {
    badges.push(`👑 ${team} Team Core`);
  } else if (hasQB && positionCounts.WR >= 2) {
    badges.push(`👬 ${team} Double Stack`);
  } else if (positionCounts.WR >= 3) {
    badges.push(`🌊 ${team} WR Avalanche`);
  } else if (hasQB && (hasWR || hasRB || hasTE)) {
    badges.push(`🎯 ${team} QB Stack`);
  } else if (hasRB && hasTE) {
    badges.push(`🎯 ${team} Power Stack`);
  } else if (positionCounts.RB >= 2) {
    badges.push(`🔗 ${team} Handcuff`);
  } else if (positionCounts.WR >= 2) {
    badges.push(`🤝 ${team} WR Duo`);
  } else if (hasQB && (hasWR || hasRB || hasTE)) {
    badges.push(`🤝 ${team} Skinny Stack`);
  } else if (totalPlayers >= 2) {
    badges.push(`🤝 ${team} Team Stack`);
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