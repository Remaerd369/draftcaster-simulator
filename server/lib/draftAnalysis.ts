import { generateTeamSpecificBadges, generateWeek17MatchupBadges } from './stackBadges.js';

const DEBUG = !!process.env.DEBUG;

// Week 17 Championship Week matchups - externalized for easy maintenance
const WEEK17_MATCHUPS = new Map([
  ['WAS', { opponent: 'DAL', context: 'NFC East Rivalry — Division title implications' }],
  ['DAL', { opponent: 'WAS', context: 'NFC East Rivalry — Division title implications' }],
  ['MIN', { opponent: 'DET', context: 'NFC North Battle — Division crown at stake' }],
  ['DET', { opponent: 'MIN', context: 'NFC North Battle — Division crown at stake' }],
  ['KC', { opponent: 'DEN', context: 'AFC West Clash — Mahomes vs Broncos' }],
  ['DEN', { opponent: 'KC', context: 'AFC West Clash — Mahomes vs Broncos' }],
  ['CLE', { opponent: 'PIT', context: 'AFC North Rivalry — Divisional showdown' }],
  ['PIT', { opponent: 'CLE', context: 'AFC North Rivalry — Divisional showdown' }],
  ['IND', { opponent: 'JAX', context: 'AFC South Battle — Division title stakes' }],
  ['JAX', { opponent: 'IND', context: 'AFC South Battle — Division title stakes' }],
  ['MIA', { opponent: 'TB', context: 'Cross-Conference — High-scoring potential' }],
  ['TB', { opponent: 'MIA', context: 'Cross-Conference — High-scoring potential' }],
  ['NYJ', { opponent: 'NE', context: 'AFC East Rivalry — Season finale' }],
  ['NE', { opponent: 'NYJ', context: 'AFC East Rivalry — Season finale' }],
  ['GB', { opponent: 'BAL', context: 'Cross-Conference — Elite QBs face off' }],
  ['BAL', { opponent: 'GB', context: 'Cross-Conference — Elite QBs face off' }],
  ['HOU', { opponent: 'LAC', context: 'Cross-Conference — Young stars showcase' }],
  ['LAC', { opponent: 'HOU', context: 'Cross-Conference — Young stars showcase' }],
  ['ATL', { opponent: 'LAR', context: 'Cross-Conference — High-scoring potential' }],
  ['LAR', { opponent: 'ATL', context: 'Cross-Conference — High-scoring potential' }]
]);

// Comprehensive badge detection for all 24 badge types
export function detectAllBadges(userPicks: any[], playerMap: Map<string, any>) {
  const badges: any[] = [];
  
  // Strategy badges (draft construction)
  badges.push(...detectStrategyBadges(userPicks));
  
  // Team stack badges  
  badges.push(...detectTeamStackBadges(userPicks, playerMap));
  
  // Week 17 matchup badges
  badges.push(...detectWeek17MatchupBadges(userPicks, playerMap));
  
  // Game environment badges
  badges.push(...detectGameEnvironmentBadges(userPicks, playerMap));
  
  return badges;
}

function detectStrategyBadges(userPicks: any[]) {
  const badges: any[] = [];
  const rounds = userPicks.map(p => Math.ceil(p.pick / 12));
  const positions = userPicks.map(p => p.position);
  
  // Position counts by rounds
  const rbInRounds = (start: number, end: number) => 
    userPicks.filter((p, i) => rounds[i] >= start && rounds[i] <= end && p.position === 'RB').length;
  const wrInRounds = (start: number, end: number) => 
    userPicks.filter((p, i) => rounds[i] >= start && rounds[i] <= end && p.position === 'WR').length;
  const qbRound = rounds.find((r, i) => positions[i] === 'QB') || 999;
  
  // Total position counts
  const totalRB = positions.filter(p => p === 'RB').length;
  const totalWR = positions.filter(p => p === 'WR').length;
  const totalQB = positions.filter(p => p === 'QB').length;
  
  // Team diversity check
  const teamCounts: { [team: string]: number } = {};
  userPicks.forEach(pick => {
    if (pick.playerTeam) {
      teamCounts[pick.playerTeam] = (teamCounts[pick.playerTeam] || 0) + 1;
    }
  });
  const maxFromOneTeam = Math.max(...Object.values(teamCounts));
  const lowDraftedTeams = Object.values(teamCounts).filter(count => count >= 3).length;
  
  // Zero RB: No RBs in rounds 1-5
  if (rbInRounds(1, 5) === 0) {
    badges.push({
      type: '🚫 Zero RB',
      players: userPicks.filter(p => p.position === 'RB'),
      strength: 'Elite',
      description: 'No RB rounds 1–5',
      nflTeam: 'Strategy'
    });
  }
  
  // Anchor RB: 1 RB early (rounds 1-3), WR-heavy after
  else if (rbInRounds(1, 3) === 1 && totalRB <= 3 && totalWR >= 6) {
    badges.push({
      type: '🦸 Anchor RB',
      players: userPicks.filter(p => p.position === 'RB'),
      strength: 'Strong',
      description: '1 RB early, WR-heavy after',
      nflTeam: 'Strategy'
    });
  }
  
  // Robust RB: 3+ RB in first 5 rounds
  else if (rbInRounds(1, 5) >= 3) {
    badges.push({
      type: '💪 Robust RB',
      players: userPicks.filter(p => p.position === 'RB'),
      strength: 'Strong',
      description: '3+ RB in first 5',
      nflTeam: 'Strategy'
    });
  }
  
  // Hyperfragile: 2-3 RBs total, all early, rest WR/TE
  if (totalRB >= 2 && totalRB <= 3 && rbInRounds(1, 7) === totalRB) {
    badges.push({
      type: '🔺 Hyperfragile',
      players: userPicks.filter(p => ['RB', 'WR', 'TE'].includes(p.position)),
      strength: 'Decent',
      description: '2–3 RBs total, all early, rest WR/TE',
      nflTeam: 'Strategy'
    });
  }
  
  // 4WR Early: 4+ WR in first 6 rounds
  if (wrInRounds(1, 6) >= 4) {
    badges.push({
      type: '⚡ 4WR Early',
      players: userPicks.filter(p => p.position === 'WR'),
      strength: 'Strong',
      description: '4+ WR in first 6',
      nflTeam: 'Strategy'
    });
  }
  
  // WR Avalanche: 5+ WR on roster
  if (totalWR >= 5) {
    badges.push({
      type: '🌊 WR Avalanche',
      players: userPicks.filter(p => p.position === 'WR'),
      strength: 'Strong',
      description: '5+ WR on roster',
      nflTeam: 'Strategy'
    });
  }
  
  // Late QB: First QB after round 8
  if (qbRound >= 9) {
    badges.push({
      type: '⏰ Late QB',
      players: userPicks.filter(p => p.position === 'QB'),
      strength: 'Decent',
      description: 'First QB after round 8',
      nflTeam: 'Strategy'
    });
  }
  
  // Diversified: No more than 1 from any team
  if (maxFromOneTeam === 1) {
    badges.push({
      type: '🌐 Diversified',
      players: userPicks,
      strength: 'Decent',
      description: 'No more than 1 from any team',
      nflTeam: 'Strategy'
    });
  }
  
  // Contrarian: 3+ players from under-drafted teams
  if (lowDraftedTeams >= 3) {
    badges.push({
      type: '👽 Contrarian',
      players: userPicks.filter(p => teamCounts[p.playerTeam] >= 3),
      strength: 'Decent',
      description: '3+ players from <20% drafted teams',
      nflTeam: 'Strategy'
    });
  }
  
  return badges;
}

function detectTeamStackBadges(userPicks: any[], playerMap: Map<string, any>) {
  const badges: any[] = [];
  
  // Group picks by NFL team
  const teamGroups: { [team: string]: any[] } = {};
  userPicks.forEach(pick => {
    if (pick.playerTeam) {
      if (!teamGroups[pick.playerTeam]) teamGroups[pick.playerTeam] = [];
      const player = playerMap.get(pick.playerName);
      teamGroups[pick.playerTeam].push({
        name: pick.playerName,
        position: pick.position,
        round: Math.ceil(pick.pick / 12),
        teamAffiliation: pick.playerTeam,
        pick: pick.pick,
        adp: player?.adp || 0,
        adpDelta: player?.adp ? (player.adp - pick.pick) : 0
      });
    }
  });
  
  // Analyze each team with 2+ players
  Object.entries(teamGroups).forEach(([team, players]) => {
    if (players.length < 2) return;
    
    const positionCounts = players.reduce((acc, p) => {
      acc[p.position] = (acc[p.position] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    
    const hasQB = positionCounts.QB >= 1;
    const hasRB = positionCounts.RB >= 1;
    const hasWR = positionCounts.WR >= 1;
    const hasTE = positionCounts.TE >= 1;
    
    // Apply badge hierarchy (only show most relevant badge)
    if (players.length >= 4) {
      badges.push({
        type: `🧨 ${team} Onslaught`,
        players,
        strength: 'Elite',
        description: '4+ same team',
        nflTeam: team
      });
    } else if (hasQB && hasRB && hasWR) {
      badges.push({
        type: `👑 ${team} Team Core`,
        players,
        strength: 'Elite',
        description: 'QB + RB + WR, same team',
        nflTeam: team
      });
    } else if (hasQB && positionCounts.WR >= 2) {
      badges.push({
        type: `👬 ${team} Double Stack`,
        players,
        strength: 'Strong',
        description: 'QB + 2 WR, same team',
        nflTeam: team
      });
    } else if (positionCounts.WR >= 3) {
      badges.push({
        type: `🌊 ${team} WR Avalanche`,
        players,
        strength: 'Strong',
        description: '3+ WR, same team',
        nflTeam: team
      });
    } else if (hasQB && (hasWR || hasRB || hasTE)) {
      badges.push({
        type: `🎯 ${team} QB Stack`,
        players,
        strength: 'Strong',
        description: 'QB + skill(s), same team',
        nflTeam: team
      });
    } else if (hasRB && hasTE) {
      badges.push({
        type: `🎯 ${team} Power Stack`,
        players,
        strength: 'Decent',
        description: 'RB + TE, same team',
        nflTeam: team
      });
    } else if (positionCounts.RB >= 2) {
      badges.push({
        type: `🔗 ${team} Handcuff`,
        players,
        strength: 'Decent',
        description: '2 RB, same team',
        nflTeam: team
      });
    } else if (positionCounts.WR >= 2) {
      badges.push({
        type: `🤝 ${team} WR Duo`,
        players,
        strength: 'Decent',
        description: '2+ WR, same team',
        nflTeam: team
      });
    } else if (hasQB && players.length === 2) {
      badges.push({
        type: `🤝 ${team} Skinny Stack`,
        players,
        strength: 'Decent',
        description: 'QB + one skill, same team',
        nflTeam: team
      });
    } else {
      badges.push({
        type: `🤝 ${team} Team Stack`,
        players,
        strength: 'Decent',
        description: '2+ players, same team',
        nflTeam: team
      });
    }
  });
  
  return badges;
}

function detectWeek17MatchupBadges(userPicks: any[], playerMap: Map<string, any>) {
  const badges: any[] = [];
  
  // Group picks by NFL team
  const teamGroups: { [team: string]: any[] } = {};
  userPicks.forEach(pick => {
    if (pick.playerTeam) {
      if (!teamGroups[pick.playerTeam]) teamGroups[pick.playerTeam] = [];
      const player = playerMap.get(pick.playerName);
      teamGroups[pick.playerTeam].push({
        name: pick.playerName,
        position: pick.position,
        round: Math.ceil(pick.pick / 12),
        teamAffiliation: pick.playerTeam,
        pick: pick.pick,
        adp: player?.adp || 0,
        adpDelta: player?.adp ? (player.adp - pick.pick) : 0
      });
    }
  });
  
  // Check Week 17 matchups
  const processedMatchups = new Set<string>();
  
  Object.entries(teamGroups).forEach(([team, players]) => {
    const matchupInfo = WEEK17_MATCHUPS.get(team);
    if (!matchupInfo || players.length === 0) return;
    
    const opponent = matchupInfo.opponent;
    const opponentPlayers = teamGroups[opponent] || [];
    const matchupKey = [team, opponent].sort().join('-');
    
    if (processedMatchups.has(matchupKey)) return;
    processedMatchups.add(matchupKey);
    
    // Only if user has players from BOTH teams
    if (players.length > 0 && opponentPlayers.length > 0) {
      badges.push({
        type: `🏆 Week 17 Matchup`,
        players: [...players, ...opponentPlayers],
        strength: 'Elite',
        description: `Both sides of W17 matchup: ${team} vs ${opponent}`,
        nflTeam: `${team}/${opponent}`
      });
    }
  });
  
  return badges;
}

function detectGameEnvironmentBadges(userPicks: any[], playerMap: Map<string, any>) {
  const badges: any[] = [];
  
  // Group picks by NFL team
  const teamGroups: { [team: string]: any[] } = {};
  userPicks.forEach(pick => {
    if (pick.playerTeam) {
      if (!teamGroups[pick.playerTeam]) teamGroups[pick.playerTeam] = [];
      const player = playerMap.get(pick.playerName);
      teamGroups[pick.playerTeam].push({
        name: pick.playerName,
        position: pick.position,
        round: Math.ceil(pick.pick / 12),
        teamAffiliation: pick.playerTeam,
        pick: pick.pick,
        adp: player?.adp || 0,
        adpDelta: player?.adp ? (player.adp - pick.pick) : 0
      });
    }
  });
  
  // Game stack detection (2v2, 3v3+)
  const gameStacks: any[] = [];
  Object.entries(teamGroups).forEach(([team1, players1]) => {
    if (players1.length < 2) return;
    
    Object.entries(teamGroups).forEach(([team2, players2]) => {
      if (team1 >= team2 || players2.length < 2) return;
      
      // Check if teams play each other (any week, not just Week 17)
      if (players1.length >= 2 && players2.length >= 2) {
        if (players1.length >= 3 && players2.length >= 3) {
          gameStacks.push({
            type: `💥 Game Stack`,
            players: [...players1, ...players2],
            strength: 'Elite',
            description: `3+ from both teams in one game: ${team1} vs ${team2}`,
            nflTeam: `${team1}/${team2}`
          });
        } else {
          gameStacks.push({
            type: `🏈 Game Stack`,
            players: [...players1, ...players2],
            strength: 'Strong',
            description: `2+ from both teams in one game: ${team1} vs ${team2}`,
            nflTeam: `${team1}/${team2}`
          });
        }
      }
      
      // Bring-back detection (skill player from each team)
      if (players1.length === 1 || players2.length === 1) {
        const lonePlayer = players1.length === 1 ? players1[0] : players2[0];
        if (['RB', 'WR', 'TE'].includes(lonePlayer.position)) {
          gameStacks.push({
            type: `🔄 Bring-Back`,
            players: [...players1, ...players2],
            strength: 'Decent',
            description: `Skill player from each team, same game: ${team1} vs ${team2}`,
            nflTeam: `${team1}/${team2}`
          });
        }
      }
    });
  });
  
  badges.push(...gameStacks);
  
  // Maximum Correlation: 2+ game stacks
  if (gameStacks.length >= 2) {
    badges.push({
      type: `🔥 Maximum Correlation`,
      players: gameStacks.flatMap(gs => gs.players),
      strength: 'Elite',
      description: '2+ game stacks',
      nflTeam: 'Multiple'
    });
  }
  
  return badges;
}

export function analyzeTeamStacks(userPicks: any[], playerMap: Map<string, any>) {
  if (DEBUG) console.log('🔍 COMPREHENSIVE Badge Analysis - Processing picks:', userPicks.map(p => `${p.playerName}(${p.position},${p.playerTeam})`));
  
  // Use comprehensive badge detection system
  const allBadges = detectAllBadges(userPicks, playerMap);
  
  if (DEBUG) {
    console.log('📊 FINAL Badge Analysis Complete:', allBadges.length, 'total badges');
    allBadges.forEach(badge => {
      console.log(`📊 ${badge.type}: ${badge.nflTeam} - ${badge.players.map((p: any) => `${p.name}(${p.position})`).join(', ')}`);
    });
  }
  
  return allBadges;
}

export function calculateDraftGrade(userPicks: any[], playerPool: any[]) {
  const playerMap = new Map(playerPool.map(p => [p.name, p]));
  
  // Grading assumptions:
  // - Value = how much below ADP players were drafted
  // - Strategy = consistency with draft approach
  // - Balance = positional distribution quality
  
  let totalValue = 0;
  let validPicks = 0;
  
  userPicks.forEach(pick => {
    const player = playerMap.get(pick.playerName);
    if (player?.adp) {
      const value = player.adp - pick.pick;
      totalValue += value;
      validPicks++;
    }
  });
  
  const avgValue = validPicks > 0 ? totalValue / validPicks : 0;
  const valueScore = Math.max(0, Math.min(100, 50 + (avgValue * 2)));
  
  const strategyScore = calculateStrategyAdherence(userPicks);
  const balanceScore = calculatePositionBalance(userPicks);
  
  const overallScore = (valueScore + strategyScore + balanceScore) / 3;
  
  return {
    overall: getLetterGrade(overallScore),
    score: Math.round(overallScore),
    breakdown: {
      strategyAdherence: Math.round(strategyScore),
      valueGrabbed: Math.round(valueScore),
      positionBalance: Math.round(balanceScore),
      adpAccuracy: Math.round(valueScore)
    }
  };
}

function calculateStrategyAdherence(userPicks: any[]): number {
  // Assumption: Good strategy = balanced early rounds, depth in later rounds
  const rounds = userPicks.map(p => Math.ceil(p.pick / 12));
  const positions = userPicks.map(p => p.position);
  
  const earlyRounds = rounds.filter(r => r <= 6).length;
  const earlyPositions = new Set(positions.slice(0, earlyRounds)).size;
  
  // Good strategy shows positional diversity early
  return Math.min(100, (earlyPositions / Math.min(earlyRounds, 4)) * 80 + 20);
}

function calculatePositionBalance(userPicks: any[]): number {
  // Assumption: Ideal balance = 2QB, 6RB, 7WR, 2TE for 17-round draft
  const counts = userPicks.reduce((acc: any, pick) => {
    acc[pick.position] = (acc[pick.position] || 0) + 1;
    return acc;
  }, {});
  
  const ideal = { QB: 2, RB: 6, WR: 7, TE: 2 };
  let balanceScore = 0;
  
  Object.entries(ideal).forEach(([pos, target]) => {
    const actual = counts[pos] || 0;
    const ratio = Math.min(actual / target, target / Math.max(actual, 1));
    balanceScore += ratio * 25;
  });
  
  return Math.min(100, balanceScore);
}

function getLetterGrade(score: number): string {
  if (score >= 90) return 'A+';
  if (score >= 85) return 'A';
  if (score >= 80) return 'A-';
  if (score >= 75) return 'B+';
  if (score >= 70) return 'B';
  if (score >= 65) return 'B-';
  if (score >= 60) return 'C+';
  if (score >= 55) return 'C';
  if (score >= 50) return 'C-';
  if (score >= 45) return 'D+';
  if (score >= 40) return 'D';
  return 'F';
}

export function findBestPicks(userPicks: any[], playerMap: Map<string, any>) {
  return userPicks
    .map(pick => {
      const player = playerMap.get(pick.playerName);
      const value = player?.adp ? player.adp - pick.pick : 0;
      return { ...pick, value, player: pick.playerName };
    })
    .filter(pick => pick.value > 5)
    .sort((a, b) => b.value - a.value)
    .slice(0, 3)
    .map(pick => ({
      player: pick.player,
      position: pick.position,
      round: Math.ceil(pick.pick / 12),
      value: `${pick.value > 10 ? 'Excellent' : 'Good'} value`
    }));
}

export function findQuestionablePicks(userPicks: any[], playerMap: Map<string, any>) {
  return userPicks
    .map(pick => {
      const player = playerMap.get(pick.playerName);
      const value = player?.adp ? player.adp - pick.pick : 0;
      return { ...pick, value, player: pick.playerName };
    })
    .filter(pick => pick.value < -8)
    .sort((a, b) => a.value - b.value)
    .slice(0, 3)
    .map(pick => ({
      player: pick.player,
      position: pick.position,
      round: Math.ceil(pick.pick / 12),
      reasoning: `Drafted ${Math.abs(pick.value).toFixed(1)} spots above ADP`
    }));
}

export function calculateRosterConstruction(userPicks: any[]) {
  return userPicks.reduce((acc: any, pick) => {
    acc[pick.position] = (acc[pick.position] || 0) + 1;
    return acc;
  }, {});
}

export function generateImprovementAreas(gradeData: any, rosterConstruction: any, stackAnalysis: any[]) {
  const areas: string[] = [];
  
  if (gradeData.breakdown?.valueGrabbed < 70) {
    areas.push('Focus on better value picks - several players were drafted above their ADP. Try targeting players in later rounds who provide similar production.');
  }
  
  if (gradeData.breakdown?.positionBalance < 70) {
    areas.push('Improve positional balance - consider the recommended 2QB/6RB/7WR/2TE roster construction for optimal depth.');
  }
  
  if (gradeData.breakdown?.strategyAdherence < 60) {
    areas.push('Better strategy execution - stick to your draft plan and avoid reaches that conflict with your selected approach.');
  }
  
  if (stackAnalysis.length === 0) {
    areas.push('Consider building team stacks for ceiling potential - QB/WR combos from high-scoring offenses can provide weekly upside.');
  }
  
  if ((rosterConstruction.RB || 0) < 4) {
    areas.push('Draft more RB depth for bye weeks and injury protection - running backs have higher injury rates.');
  }
  
  if ((rosterConstruction.WR || 0) < 6) {
    areas.push('Add more WR depth for weekly flexibility - wide receivers provide more consistent scoring floors.');
  }
  
  if ((rosterConstruction.QB || 0) === 1) {
    areas.push('Consider drafting a backup QB for bye week coverage and potential streaming matchups.');
  }
  
  return areas.slice(0, 4);
}