import { W17_SCHEDULE, NUM_TEAMS } from './draft-constants';

export function getOpposingTeamW17(team: string): string | null {
  return W17_SCHEDULE[team?.toUpperCase()] || null;
}

export function getSnakeTeamIndex(pickNumber: number, teams = NUM_TEAMS): number {
  const oneBasedPick = pickNumber;
  const round = Math.floor((oneBasedPick - 1) / teams);
  const posInRound = (oneBasedPick - 1) % teams;
  
  if (round % 2 === 0) {
    return posInRound + 1;
  } else {
    return teams - posInRound;
  }
}

export function getPositionColor(position: string): string {
  switch (position) {
    case "QB": return "bg-green-600 text-white";
    case "RB": return "bg-red-600 text-white";
    case "WR": return "bg-yellow-600 text-white";
    case "TE": return "bg-blue-600 text-white";
    default: return "bg-gray-600 text-white";
  }
}

export function getGradeColor(grade: string): string {
  switch (grade) {
    case "A+":
    case "A":
      return "text-green-400";
    case "A-":
    case "B+":
    case "B":
      return "text-blue-400";
    case "B-":
    case "C+":
    case "C":
      return "text-yellow-400";
    case "C-":
    case "D":
      return "text-orange-400";
    case "F":
      return "text-red-400";
    default:
      return "text-gray-400";
  }
}

export function getStrategyName(id: string): string {
  const strategyMap: Record<string, string> = {
    'zero-rb': 'Zero RB',
    'anchor-rb': 'Anchor RB',
    'robust-rb': 'Robust RB',
    'wr-avalanche': 'WR Avalanche',
    '4wr-early': '4WR Early',
    'late-qb': 'Late QB',
    'hyperfragile': 'Hyperfragile',
    'diversified': 'Diversified',
    'contrarian': 'Contrarian',
    'bring-back': 'Bring-Back',
    'game-stack': 'Game Stack',
    'maximum-correlation': 'Maximum Correlation',
    'championship-week': 'Championship Week',
    'handcuff-heavy': 'Handcuff Heavy',
    'ceiling-chaser': 'Ceiling Chaser',
    'floor-prioritizer': 'Floor Prioritizer',
    'mini-stack': 'Mini Stack',
    'team-stack': 'Team Stack',
    'super-stack': 'Super Stack',
    'onslaught': 'Onslaught',
    'run-back': 'Run-Back',
    'skinny-stack': 'Skinny Stack',
    'double-stack': 'Double Stack',
    'leverage-play': 'Leverage Play'
  };
  
  return strategyMap[id] || id;
}