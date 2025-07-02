import type { Player } from "@shared/schema";

export interface DraftSetupOptions {
  draftPosition: number;
  enabledStrategies: string[];
  enabledTeamStacks: string[];
  enabledW17Matchups: string[];
}

export interface DraftState {
  sessionId: string;
  teams: Array<{
    id: number;
    name: string;
    picks: any[];
    isUser: boolean;
  }>;
  playerPool: Player[];
  currentPick: number;
  userTeamIndex: number;
  status: string;
  currentTeam: number;
  timeRemaining?: number;
  setupOptions?: DraftSetupOptions;
  allPicks?: any[];
}

export interface PlayerWithHighlights extends Player {
  highlights?: string[];
}

export interface DraftSummaryData {
  gradeData: {
    overall: string;
    strategyAdherence: number;
    valueGrabbed: number;
    positionBalance: number;
  };
  bestPicks: any[];
  questionablePicks: any[];
  missedOpportunities: any[];
  stackAnalysis: any[];
  rosterConstruction: any;
  areasForImprovement: any[];
}