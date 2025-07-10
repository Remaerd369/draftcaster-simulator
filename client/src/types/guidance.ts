export interface GuidanceData {
  userId: string;
  userDraftCount: number;
  fieldDraftCount: number;
  
  draftPositionHistory: {
    [position: string]: {
      draftCount: number;
      uniqueBuilds: string[];
      usedStacks: string[];
      recommendations: {
        avoidBuilds: string[];
        avoidStacks: string[];
      };
    };
  };
  
  fieldStackTrends?: {
    [team: string]: number;
  };
  
  topRecommendations?: Array<{
    player: string;
    reason: string;
    exposureDiff: number;
  }>;
  
  stackOpportunities?: Array<{
    team: string;
    players: string[];
  }>;
  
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
    teamStacks: TeamStackCombination[];
  };
  
  dataInsights: {
    uniqueBuildsUsed: string[];
    mostCommonPosition: number;
    leastCommonPosition: number;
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
  avgPick: number;
  position: string;
  team: string;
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