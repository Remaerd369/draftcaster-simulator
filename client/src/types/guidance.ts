export interface GuidanceData {
  userId: string;
  userDraftCount: number;
  fieldDraftCount: number;
  
  playerExposures: {
    user: {
      [playerName: string]: PlayerExposure;
    };
    field: {
      [playerName: string]: PlayerExposure;
    };
  };
  
  stackExposures: {
    user: {
      [team: string]: StackExposure;
    };
    field: {
      [team: string]: StackExposure;
    };
  };
  
  contrarianTargets: {
    players: ContrarianPlayer[];
    stacks: ContrarianStack[];
  };
  
  dataInsights: {
    uniqueBuildsUsed: string[];
    mostCommonPosition: number;
    totalDrafts: number;
    avgDraftPosition: number;
    gameStacksUsed: number;
  };
}

export interface PlayerExposure {
  count: number;
  exposureRate: number;
  avgPick: number;
  avgRound: number;
  position: string;
  team: string;
}

export interface StackExposure {
  count: number;
  exposureRate: number;
  primaryPlayers?: { [playerName: string]: number };
  keyPlayers?: { [playerName: string]: number };
}

export interface ContrarianPlayer {
  player: string;
  userRate: number;
  fieldRate: number;
  differential: number;
  score: number;
  recommendation: string;
}

export interface ContrarianStack {
  team: string;
  userCount: number;
  fieldCount: number;
  userRate: number;
  fieldRate: number;
  differential: number;
  score: number;
}

export interface TeamStackCombination {
  combination: string;
  team: string;
  players: string[];
  userCount: number;
  fieldCount: number;
  userRate: number;
  fieldRate: number;
  differential: number;
  score: number;
}

export interface PlayerHighlight {
  type: 'contrarian' | 'overexposed' | 'heavily-overexposed';
  message: string;
  color: 'green' | 'yellow' | 'red';
}

export interface StackRecommendation {
  recommendation: 'strong' | 'caution' | 'neutral';
  message: string;
}