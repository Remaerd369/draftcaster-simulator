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

  // Create individual team stacks for ANY team with 2+ players
  Object.entries(teamGroups).forEach(([team, players]) => {
    if (players.length >= 2) {
      if (DEBUG) console.log(`🤝 Team Stack: ${team} with ${players.length} players - ${players.map(p => `${p.name}(${p.position})`).join(', ')}`);
      
      const positions = players.map(p => p.position);
      const hasQB = positions.includes('QB');
      const hasRB = positions.includes('RB');
      const hasWR = positions.includes('WR');
      const hasTE = positions.includes('TE');
      
      let strength: 'Elite' | 'Strong' | 'Decent' = 'Decent';
      let description = '';
      
      // Assumption: Elite stack = QB + 2+ pass catchers or 3+ players with QB
      // Strong stack = QB + pass catcher or RB + pass catcher  
      // Decent stack = any 2+ players from same team
      if (players.length >= 3 && hasQB) {
        strength = 'Elite';
        description = `${team} Super Stack - Elite ceiling potential`;
      } else if (hasQB && (hasWR || hasTE)) {
        strength = 'Strong';
        description = `${team} QB + pass catcher - Strong correlation upside`;
      } else if (hasRB && (hasWR || hasTE)) {
        strength = 'Strong';
        description = `${team} RB + pass catcher - Strong correlation upside`;
      } else {
        strength = 'Decent';
        description = `${team} team correlation - Decent upside potential`;
      }
      
      stacks.push({
        type: 'Team Stack',
        players: players,
        strength: strength,
        description: description,
        nflTeam: team
      });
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