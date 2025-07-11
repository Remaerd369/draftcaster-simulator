import type { Player } from "@shared/schema";

export interface DraftSetupOptions {
  draftPosition: number;
  enabledStrategies: string[];
  enabledTeamStacks: string[];
  enabledW17Matchups: string[];
}

export interface DraftTeam {
  id: number;
  name: string;
  isUser: boolean;
  userId?: string;
  picks: DraftPick[];
  strategy?: string;
  draftPosition?: number;
}

export interface DraftPick {
  round: number;
  pick: number;
  team: number;
  playerId: number;
  playerName: string;
  position: string;
  playerTeam: string;
  timestamp: string;
}

export interface DraftState {
  sessionId: string;
  teams: DraftTeam[];
  playerPool: Player[];
  currentPick: number;
  userTeamIndex: number;
  status: 'active' | 'completed' | 'paused';
  currentTeam: number;
  allPicks: DraftPick[];
  timeRemaining?: number;
  setupOptions?: DraftSetupOptions;
}

export interface GuidanceData {
  exposureData: {
    user: Record<string, number>;
    field: Record<string, number>;
  };
  buildData: {
    strategies: string[];
    stacks: string[];
  };
  week17Data: {
    targets: string[];
    matchups: string[];
  };
  valueTargets: {
    undervalued: string[];
    overvalued: string[];
  };
  contrarianTargets: string[];
  positionLimits: {
    QB: number;
    RB: number;
    WR: number;
    TE: number;
  };
}