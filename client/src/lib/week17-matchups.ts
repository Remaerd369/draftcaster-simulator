// Week 17 Championship Week matchups with context
export const WEEK17_MATCHUPS = new Map([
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

// Get high-value matchups based on context
export function getHighValueMatchups(): string[] {
  const highValue: string[] = [];
  const processed = new Set<string>();
  
  WEEK17_MATCHUPS.forEach((data, team) => {
    const matchupKey = [team, data.opponent].sort().join('-');
    if (!processed.has(matchupKey)) {
      processed.add(matchupKey);
      
      // High-value matchups are division rivalries and high-scoring games
      if (data.context.includes('Division') || data.context.includes('High-scoring') || data.context.includes('Elite')) {
        highValue.push(`${team} vs ${data.opponent}`);
      }
    }
  });
  
  return highValue.slice(0, 3); // Return top 3
}

// Get matchups to avoid
export function getAvoidMatchups(): string[] {
  const avoid: string[] = [];
  const processed = new Set<string>();
  
  WEEK17_MATCHUPS.forEach((data, team) => {
    const matchupKey = [team, data.opponent].sort().join('-');
    if (!processed.has(matchupKey)) {
      processed.add(matchupKey);
      
      // Avoid matchups without playoff implications or lower scoring potential
      if (data.context.includes('Season finale') && !data.context.includes('Elite')) {
        avoid.push(`${team} vs ${data.opponent}`);
      }
    }
  });
  
  // Add some specific matchups that tend to be lower scoring
  if (avoid.length === 0) {
    avoid.push('BAL vs HOU', 'DEN vs KC');
  }
  
  return avoid.slice(0, 3); // Return top 3
}

// Get all Week 17 games for opportunity detection
export function getWeek17Games() {
  const games: Array<{ home: string; away: string; context: string }> = [];
  const processed = new Set<string>();
  
  WEEK17_MATCHUPS.forEach((data, team) => {
    const matchupKey = [team, data.opponent].sort().join('-');
    if (!processed.has(matchupKey)) {
      processed.add(matchupKey);
      games.push({
        home: team,
        away: data.opponent,
        context: data.context
      });
    }
  });
  
  return games;
}