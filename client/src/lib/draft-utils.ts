export function getPositionColor(position: string) {
  switch (position) {
    case 'QB': return 'bg-green-500/20 text-green-400';
    case 'RB': return 'bg-red-500/20 text-red-400';
    case 'WR': return 'bg-yellow-500/20 text-yellow-400';
    case 'TE': return 'bg-blue-500/20 text-blue-400';
    default: return 'bg-gray-500/20 text-gray-400';
  }
}

export function getGradeColor(grade: string) {
  switch (grade) {
    case 'A+':
    case 'A':
      return 'text-green-500';
    case 'A-':
    case 'B+':
      return 'text-green-400';
    case 'B':
    case 'B-':
      return 'text-blue-500';
    case 'C+':
    case 'C':
      return 'text-yellow-500';
    case 'C-':
    case 'D+':
      return 'text-orange-500';
    case 'D':
    case 'D-':
    case 'F':
      return 'text-red-500';
    default:
      return 'text-gray-500';
  }
}

export function getOpposingTeamW17(team: string): string | null {
  const week17Matchups: Record<string, string> = {
    'WAS': 'DAL', 'DAL': 'WAS',
    'MIN': 'DET', 'DET': 'MIN',
    'KC': 'DEN', 'DEN': 'KC',
    'LAC': 'HOU', 'HOU': 'LAC',
    'TEN': 'IND', 'IND': 'TEN',
    'MIA': 'TB', 'TB': 'MIA',
    'JAX': 'CAR', 'CAR': 'JAX',
    'CLE': 'PIT', 'PIT': 'CLE',
    'PHI': 'NYG', 'NYG': 'PHI',
    'NE': 'BUF', 'BUF': 'NE',
    'CIN': 'BAL', 'BAL': 'CIN',
    'ARI': 'SF', 'SF': 'ARI',
    'GB': 'NO', 'NO': 'GB',
    'LV': 'ATL', 'ATL': 'LV',
    'NYJ': 'SEA', 'SEA': 'NYJ',
    'LAR': 'CHI', 'CHI': 'LAR'
  };
  
  return week17Matchups[team] || null;
}

export function getSnakeTeamIndex(pickNumber: number, teams = 12): number {
  const round = Math.floor((pickNumber - 1) / teams);
  const posInRound = (pickNumber - 1) % teams;
  return round % 2 === 0
    ? posInRound + 1
    : teams - posInRound;
}

export function getStrategyName(strategy: string): string {
  const strategyNames: Record<string, string> = {
    'zero-rb': 'Zero RB',
    'hero-rb': 'Hero RB',
    'robust-rb': 'Robust RB',
    'wr-avalanche': 'WR Avalanche',
    '4wr-early': '4WR Early',
    'late-qb': 'Late QB'
  };
  
  return strategyNames[strategy] || strategy;
}