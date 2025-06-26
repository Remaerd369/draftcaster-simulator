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

export function analyzeTeamStacks(userPicks: any[], playerMap: Map<string, any>) {
  if (DEBUG) console.log('🔍 FRESH Stack Analysis - Processing picks:', userPicks.map(p => `${p.playerName}(${p.position},${p.playerTeam})`));
  
  // Group ALL picks by exact playerTeam field
  const teamGroups: { [team: string]: any[] } = {};
  
  userPicks.forEach(pick => {
    const nflTeam = pick.playerTeam;
    
    if (nflTeam) {
      if (!teamGroups[nflTeam]) {
        teamGroups[nflTeam] = [];
      }
      const player = playerMap.get(pick.playerName);
      
      teamGroups[nflTeam].push({
        name: pick.playerName,
        position: pick.position,
        round: Math.ceil(pick.pick / 12),
        teamAffiliation: nflTeam,
        pick: pick.pick,
        adp: player?.adp || 0,
        adpDelta: player?.adp ? (player.adp - pick.pick) : 0
      });
    }
  });

  if (DEBUG) {
    console.log('🔍 Current Team Groups:', Object.entries(teamGroups).map(([team, players]) => 
      `${team}: ${players.map(p => `${p.name}(${p.position})`).join(', ')}`
    ));
  }

  const stacks: any[] = [];
  
  // Check for Week 17 matchup stacks
  const processedMatchups = new Set<string>();
  
  Object.entries(teamGroups).forEach(([team, players]) => {
    const matchupInfo = WEEK17_MATCHUPS.get(team);
    if (!matchupInfo || players.length === 0) return;
    
    const opponent = matchupInfo.opponent;
    const opponentPlayers = teamGroups[opponent] || [];
    const matchupKey = [team, opponent].sort().join('-');
    
    if (DEBUG) console.log(`🏆 Week 17 Check: ${team}(${players.length}) vs ${opponent}(${opponentPlayers.length})`);
    
    if (processedMatchups.has(matchupKey)) return;
    processedMatchups.add(matchupKey);
    
    // Only create Week 17 stack if user has players from BOTH teams
    if (players.length > 0 && opponentPlayers.length > 0) {
      if (DEBUG) console.log(`✅ Week 17 Matchup Stack: ${team} vs ${opponent}`);
      
      stacks.push({
        type: 'Week 17 Matchup',
        players: [...players, ...opponentPlayers],
        strength: 'Elite',
        description: `${team} vs ${opponent} Championship Week — ${matchupInfo.context}`,
        nflTeam: `${team}/${opponent}`
      });
    }
  });

  // Create individual team stacks for ANY team with 2+ players using advanced taxonomy
  Object.entries(teamGroups).forEach(([team, players]) => {
    if (players.length >= 2) {
      if (DEBUG) console.log(`🤝 Team Stack: ${team} with ${players.length} players - ${players.map(p => `${p.name}(${p.position})`).join(', ')}`);
      
      const positionCounts = players.reduce((acc, p) => {
        acc[p.position] = (acc[p.position] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);
      
      const hasQB = positionCounts.QB >= 1;
      const hasRB = positionCounts.RB >= 1;
      const hasWR = positionCounts.WR >= 1;
      const hasTE = positionCounts.TE >= 1;
      
      let stackType = `${team} Team Stack`;
      let strength: 'Elite' | 'Strong' | 'Decent' | 'Weak' = 'Decent';
      let description = `${team} team stack with ${players.length} players`;

      // Advanced taxonomy with team-specific labeling
      if (players.length >= 4 && hasQB && positionCounts.WR >= 2 && (hasRB || hasTE)) {
        stackType = `${team} Team Onslaught`;
        strength = 'Elite';
        description = `Elite ${team} team onslaught with ${players.length} players`;
      } else if (hasQB && hasRB && hasWR) {
        stackType = `${team} Team Triple Core`;
        strength = 'Elite';
        description = `Elite ${team} triple core with QB, RB, and WR`;
      } else if (hasQB && positionCounts.WR >= 2 && (hasRB || hasTE)) {
        stackType = `${team} Team Quad Stack`;
        strength = 'Strong';
        description = `Strong ${team} quad stack with QB and multiple skill players`;
      } else if (positionCounts.WR >= 3) {
        stackType = `${team} WR Avalanche`;
        strength = 'Strong';
        description = `${team} receiver avalanche with ${positionCounts.WR} wide receivers`;
      } else if (hasQB && positionCounts.WR >= 2) {
        stackType = `${team} QB + 2 WR Stack`;
        strength = 'Strong';
        description = `Strong ${team} game stack with QB and multiple receivers`;
      } else if (positionCounts.RB >= 2) {
        stackType = `${team} Backfield Stack`;
        strength = 'Decent';
        description = `${team} backfield stack with multiple running backs`;
      } else if (hasQB && hasTE) {
        stackType = `${team} QB + TE Stack`;
        strength = 'Strong';
        description = `${team} QB and tight end connection`;
      } else if (hasRB && hasWR) {
        stackType = `${team} RB + WR Stack`;
        strength = 'Decent';
        description = `${team} skill position duo`;
      } else if (positionCounts.WR >= 2) {
        stackType = `${team} WR/TE Pass Stack`;
        strength = 'Decent';
        description = `${team} receiver duo providing positional correlation`;
      }
      
      // Use advanced badge taxonomy for team-specific labeling
      const teamBadges = generateTeamSpecificBadges(team, players);
      const finalStackType = teamBadges.length > 0 ? teamBadges[0] : stackType;
      
      stacks.push({
        type: finalStackType,
        players: players,
        strength: strength,
        description: description,
        nflTeam: team
      });
    }
  });

  // Handle Week 17 matchup stacks using the correct data structure
  const WEEK17_PAIRS = [
    ['WAS', 'DAL'], ['MIN', 'DET'], ['KC', 'DEN'], ['CLE', 'PIT'],
    ['MIA', 'TB'], ['GB', 'BAL'], ['LAR', 'ARI'], ['ATL', 'CAR']
  ];
  
  WEEK17_PAIRS.forEach(([team1, team2]) => {
    const team1Players = teamGroups.get(team1) || [];
    const team2Players = teamGroups.get(team2) || [];
    
    if (team1Players.length > 0 && team2Players.length > 0) {
      const allMatchupPlayers = [...team1Players, ...team2Players];
      const matchupBadges = generateWeek17MatchupBadges(team1, team1Players, team2, team2Players);
      
      if (matchupBadges.length > 0) {
        stacks.push({
          type: matchupBadges[0], // Primary badge
          players: allMatchupPlayers,
          strength: 'Elite' as const,
          description: `Championship week correlation between ${team1} and ${team2}`,
          nflTeam: `${team1} vs ${team2}`
        });
      }
    }
  });

  if (DEBUG) {
    console.log('📊 FINAL Stack Analysis Complete:', stacks.length, 'total stacks');
    stacks.forEach(stack => {
      console.log(`📊 ${stack.type}: ${stack.nflTeam} - ${stack.players.map((p: any) => `${p.name}(${p.position})`).join(', ')}`);
    });
  }
  
  return stacks;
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