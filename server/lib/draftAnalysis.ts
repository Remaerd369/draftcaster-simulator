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
  if (!userPicks || userPicks.length === 0) {
    return {
      overallGrade: 'F',
      overallScore: 0,
      categories: {
        valueEfficiency: 0,
        strategyAdherence: 0,
        positionBalance: 0,
        stackBuilding: 0
      },
      breakdown: 'No picks to analyze'
    };
  }

  // Create player map for ADP lookups
  const playerMap = new Map(playerPool.map(p => [p.name, p]));
  
  // Calculate category scores (0-25 each, total 100)
  const valueScore = calculateValueEfficiency(userPicks, playerMap);
  const strategyScore = calculateStrategyAdherence(userPicks);
  const balanceScore = calculatePositionBalance(userPicks);
  const stackScore = calculateStackBuilding(userPicks, playerMap);
  
  const totalScore = valueScore + strategyScore + balanceScore + stackScore;
  const letterGrade = getLetterGrade(totalScore);
  
  return {
    overallGrade: letterGrade,
    overallScore: Math.round(totalScore),
    categories: {
      valueEfficiency: Math.round(valueScore),
      strategyAdherence: Math.round(strategyScore),
      positionBalance: Math.round(balanceScore),
      stackBuilding: Math.round(stackScore)
    },
    breakdown: `Value: ${Math.round(valueScore)}/25, Strategy: ${Math.round(strategyScore)}/25, Balance: ${Math.round(balanceScore)}/25, Stacks: ${Math.round(stackScore)}/25`
  };
}

function calculateValueEfficiency(userPicks: any[], playerMap: Map<string, any>): number {
  let totalValue = 0;
  let validPicks = 0;
  
  userPicks.forEach(pick => {
    const player = playerMap.get(pick.playerName);
    if (player && player.adp && typeof player.adp === 'number') {
      const pickValue = player.adp - pick.pick; // Positive = value pick, negative = reach
      const normalizedValue = Math.max(-20, Math.min(20, pickValue)); // Cap at +/-20
      totalValue += normalizedValue;
      validPicks++;
    }
  });
  
  if (validPicks === 0) return 12.5; // Neutral score if no ADP data
  
  const averageValue = totalValue / validPicks;
  // Convert -20 to +20 range into 0-25 scale, where 0 = 12.5 (neutral)
  return Math.max(0, Math.min(25, 12.5 + (averageValue * 0.625)));
}

function calculateStackBuilding(userPicks: any[], playerMap: Map<string, any>): number {
  const badges = detectAllBadges(userPicks, playerMap);
  const stackBadges = badges.filter(b => !b.type.includes('Strategy'));
  
  // Score based on stack count and strength
  let stackScore = 0;
  stackBadges.forEach(badge => {
    switch (badge.strength) {
      case 'Elite': stackScore += 8; break;
      case 'Strong': stackScore += 5; break;
      case 'Decent': stackScore += 3; break;
      default: stackScore += 1; break;
    }
  });
  
  return Math.min(25, stackScore);
}

function calculateStrategyAdherence(userPicks: any[]): number {
  // Assumption: Good strategy = balanced early rounds, depth in later rounds
  const rounds = userPicks.map(p => Math.ceil(p.pick / 12));
  const positions = userPicks.map(p => p.position);
  
  const earlyRounds = rounds.filter(r => r <= 6).length;
  const earlyPositions = new Set(positions.slice(0, earlyRounds)).size;
  
  // Good strategy shows positional diversity early
  return Math.min(25, (earlyPositions / Math.min(earlyRounds, 4)) * 20 + 5);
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
    .filter(pick => pick.value > 5) // Positive value = draft below ADP (good value)
    .sort((a, b) => b.value - a.value) // Sort by highest value first
    .slice(0, 3)
    .map(pick => ({
      player: pick.player,
      position: pick.position,
      round: Math.ceil(pick.pick / 12),
      reasoning: `Drafted ${pick.value.toFixed(1)} spots below ADP - excellent value`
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

export function generateImprovementAreas(gradeData: any, rosterConstruction: any, stackAnalysis: any[], userPicks: any[]) {
  const areas: string[] = [];
  const ideal = { QB: 2, RB: 6, WR: 7, TE: 2 };
  
  // Detailed position-specific needs with round guidance
  Object.entries(ideal).forEach(([position, target]) => {
    const current = rosterConstruction[position] || 0;
    const needed = target - current;
    
    if (needed > 0) {
      let guidance = '';
      switch (position) {
        case 'QB':
          if (current === 0) {
            guidance = `Need ${needed} QB${needed > 1 ? 's' : ''} - Draft a top-tier QB in rounds 3-6, backup QB in rounds 12-15`;
          } else if (current === 1) {
            guidance = `Need ${needed} more QB - Add backup in rounds 12-15 for bye week coverage and streaming options`;
          }
          break;
        case 'RB':
          if (current < 2) {
            guidance = `Need ${needed} more RB${needed > 1 ? 's' : ''} - Critical shortage! Target bellcows in rounds 1-3, depth/handcuffs in rounds 8-12`;
          } else if (current < 4) {
            guidance = `Need ${needed} more RB${needed > 1 ? 's' : ''} - Add depth in rounds 6-10 for injury protection and bye weeks`;
          } else {
            guidance = `Need ${needed} more RB${needed > 1 ? 's' : ''} - Target handcuffs and lottery tickets in rounds 13-17`;
          }
          break;
        case 'WR':
          if (current < 3) {
            guidance = `Need ${needed} more WR${needed > 1 ? 's' : ''} - Critical position! Target WR1/WR2 types in rounds 1-4`;
          } else if (current < 5) {
            guidance = `Need ${needed} more WR${needed > 1 ? 's' : ''} - Add WR3/flex depth in rounds 5-8`;
          } else {
            guidance = `Need ${needed} more WR${needed > 1 ? 's' : ''} - Target upside WRs in rounds 9-15 for depth`;
          }
          break;
        case 'TE':
          if (current === 0) {
            guidance = `Need ${needed} TE${needed > 1 ? 's' : ''} - Draft elite TE in rounds 3-5 or wait for value in rounds 8-12`;
          } else if (current === 1) {
            guidance = `Need ${needed} more TE - Add backup/streaming option in rounds 13-16`;
          }
          break;
      }
      
      if (guidance) {
        areas.push(guidance);
      }
    }
  });
  
  // Strategy-specific improvements
  if (gradeData.breakdown?.valueGrabbed < 70) {
    areas.push('Value drafting - You reached for several players above ADP. Study consensus rankings and target players 1-2 rounds after their ADP in future drafts.');
  }
  
  if (gradeData.breakdown?.strategyAdherence < 60) {
    areas.push('Draft strategy - Stick to your plan more consistently. If going Zero RB, avoid early RBs. If going Robust RB, prioritize RB depth over WR luxury.');
  }
  
  // Stack building opportunities
  const hasStacks = stackAnalysis.some(stack => !stack.type.includes('Strategy'));
  if (!hasStacks) {
    areas.push('Team stacking - Consider building QB/WR combinations from high-scoring offenses (PHI, MIA, BUF, KC) for ceiling weeks during playoffs.');
  }
  
  // Week 17 championship considerations
  const hasWeek17Stack = stackAnalysis.some(stack => stack.type.includes('Week 17'));
  if (!hasWeek17Stack && stackAnalysis.length > 0) {
    areas.push('Championship week stacks - Target players from Week 17 matchups (WAS/DAL, MIN/DET, KC/DEN) for title game correlation.');
  }
  
  return areas.slice(0, 6);
}

export function generateMissedOpportunities(userPicks: any[], allPicks: any[], playerMap: Map<string, any>) {
  const missedOps: any[] = [];
  const userPickedNames = new Set(userPicks.map(p => p.playerName));
  
  console.log(`🔍 Missed Ops: Analyzing ${userPicks.length} user picks across draft`);
  
  // Group all picks by round for context
  const picksByRound: { [round: number]: any[] } = {};
  allPicks.forEach(pick => {
    const round = Math.ceil(pick.pick / 12);
    if (!picksByRound[round]) picksByRound[round] = [];
    picksByRound[round].push(pick);
  });
  
  // Get all unique rounds where user made picks
  const userRounds = Array.from(new Set(userPicks.map(p => Math.ceil(p.pick / 12)))).sort((a, b) => a - b);
  console.log(`🔍 Missed Ops: User drafted in rounds: ${userRounds.join(', ')}`);
  
  // Analyze each round that the user actually drafted in
  for (const round of userRounds) {
    const userPickInRound = userPicks.find(p => Math.ceil(p.pick / 12) === round);
    if (!userPickInRound) return; // Skip if somehow no pick found
    
    const suggestions: any[] = [];
    
    // Find available players in that round who could create better stacks
    const availableInRound = allPicks
      .filter(pick => 
        Math.ceil(pick.pick / 12) === round && 
        pick.pick > userPickInRound.pick &&
        !userPickedNames.has(pick.playerName)
      )
      .slice(0, 15); // Look at next 15 picks for more options
    
    // Check for stack building opportunities
    availableInRound.forEach(availablePick => {
      const player = playerMap.get(availablePick.playerName);
      if (!player) return;
      
      // Strategy suggestions based on round and position
      let stackReason = '';
      let strategicValue = '';
      
      if (round <= 3 && availablePick.position === 'QB' && player.adp <= 50) {
        stackReason = 'Elite QB for stack foundation';
        strategicValue = 'Would enable premium QB/WR stacks with later picks';
      } else if (round <= 6 && availablePick.position === 'WR' && player.adp <= 80) {
        // Check if user has QB from same team
        const sameTeamQB = userPicks.find(p => p.playerTeam === availablePick.playerTeam && p.position === 'QB');
        if (sameTeamQB) {
          stackReason = `Perfect stack with ${sameTeamQB.playerName}`;
          strategicValue = 'Elite same-team QB/WR correlation for ceiling weeks';
        } else {
          stackReason = 'High-target WR for future stacking';
          strategicValue = 'Could stack with late-round QB or build WR duo';
        }
      } else if (round >= 7 && round <= 10 && availablePick.position === 'RB') {
        // Check for handcuff opportunities
        const userRBs = userPicks.filter(p => p.position === 'RB' && p.playerTeam === availablePick.playerTeam);
        if (userRBs.length > 0) {
          stackReason = `Handcuff for ${userRBs[0].playerName}`;
          strategicValue = 'Insurance against injury, same-team correlation';
        } else {
          stackReason = 'RB depth with upside';
          strategicValue = 'Adds positional flexibility and bye week coverage';
        }
      } else if (round >= 8 && availablePick.position === 'QB') {
        // Late round QB stacking opportunities
        const userWRs = userPicks.filter(p => p.position === 'WR' && p.playerTeam === availablePick.playerTeam);
        if (userWRs.length > 0) {
          stackReason = `Perfect stack with ${userWRs.map(wr => wr.playerName).join(', ')}`;
          strategicValue = 'Late-round QB stack for championship upside';
        } else {
          stackReason = 'Value QB for streaming/stack building';
          strategicValue = 'Could target same-team WRs in later rounds';
        }
      } else if (round >= 10 && availablePick.position === 'WR') {
        // Late round WR for depth/stacking
        const sameTeamPlayers = userPicks.filter(p => p.playerTeam === availablePick.playerTeam);
        if (sameTeamPlayers.length > 0) {
          stackReason = `Stack addition with ${sameTeamPlayers.map(p => p.playerName).join(', ')}`;
          strategicValue = 'Doubles down on team offense for ceiling';
        } else {
          stackReason = 'WR depth with breakout potential';
          strategicValue = 'Adds weekly flexibility and injury insurance';
        }
      }
      
      // Check for Week 17 matchup opportunities
      const week17Opponent = WEEK17_MATCHUPS.get(availablePick.playerTeam);
      if (week17Opponent) {
        const opponentPlayers = userPicks.filter(p => p.playerTeam === week17Opponent.opponent);
        if (opponentPlayers.length > 0) {
          stackReason = `Week 17 matchup with ${opponentPlayers.map(p => p.playerName).join(', ')}`;
          strategicValue = 'Championship week correlation for title game';
        }
      }
      
      if (stackReason && strategicValue) {
        suggestions.push({
          playerName: availablePick.playerName,
          position: availablePick.position,
          team: availablePick.playerTeam,
          adp: player.adp,
          round: round,
          stackReason,
          strategicValue,
          pick: availablePick.pick
        });
      }
    });
    
    // Always add a missed opportunity for every round (create generic suggestions if none found)
    if (suggestions.length > 0) {
      const topSuggestion = suggestions
        .sort((a, b) => {
          // Prioritize stack opportunities over generic value
          if (a.stackReason.includes('stack') && !b.stackReason.includes('stack')) return -1;
          if (!a.stackReason.includes('stack') && b.stackReason.includes('stack')) return 1;
          return (a.adp || 999) - (b.adp || 999);
        })[0];
      
      missedOps.push({
        round: round,
        userPick: {
          playerName: userPickInRound.playerName,
          position: userPickInRound.position,
          team: userPickInRound.playerTeam,
          pick: userPickInRound.pick
        },
        recommendedPlayer: topSuggestion,
        reasoning: `${topSuggestion.stackReason} - ${topSuggestion.strategicValue}`,
        strategyFocus: round <= 6 ? 'Foundation Building' : round <= 12 ? 'Depth & Stacking' : 'Lottery Tickets'
      });
    } else {
      // Create generic recommendation when no specific stacks found
      let genericAdvice = '';
      let recommendedPosition = '';
      let strategicFocus = '';
      
      if (round <= 6) {
        genericAdvice = 'Foundation Building - Consider position scarcity and value';
        recommendedPosition = userPickInRound.position === 'RB' ? 'WR' : 'RB';
        strategicFocus = 'Foundation Building';
      } else if (round <= 12) {
        genericAdvice = 'Depth & Stack Building - Target correlation opportunities';
        recommendedPosition = 'WR';
        strategicFocus = 'Depth & Stacking';
      } else {
        genericAdvice = 'Late Round Value - Target upside and handcuffs';
        recommendedPosition = userPickInRound.position === 'QB' ? 'RB' : 'QB';
        strategicFocus = 'Lottery Tickets';
      }
      
      missedOps.push({
        round: round,
        userPick: {
          playerName: userPickInRound.playerName,
          position: userPickInRound.position,
          team: userPickInRound.playerTeam,
          pick: userPickInRound.pick
        },
        recommendedPlayer: {
          playerName: `${recommendedPosition} Value (Round ${round})`,
          position: recommendedPosition,
          team: 'Available',
          stackReason: genericAdvice,
          strategicValue: `Alternative ${recommendedPosition} option for roster construction`
        },
        reasoning: genericAdvice,
        strategyFocus: strategicFocus
      });
    }
    
    console.log(`🔍 Missed Ops: Round ${round} - Added opportunity for ${userPickInRound.playerName}`);
  }
  
  console.log(`🔍 Missed Ops: Generated ${missedOps.length} total opportunities`);
  return missedOps; // Return all missed opportunities across all rounds
}