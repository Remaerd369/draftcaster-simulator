import type { DraftPick, DraftTeam } from "@shared/schema";

export const NUM_TEAMS = 12;
export const NUM_ROUNDS = 20;
export const TOTAL_PICKS = NUM_TEAMS * NUM_ROUNDS;

export function generateRoomCode(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  return Array.from({ length: 8 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
}

export function getSnakeTeamIndex(pickNumber: number, teams = 12): number {
  // pickNumber is 1-based (1–240)
  const round = Math.floor((pickNumber - 1) / teams);
  const posInRound = (pickNumber - 1) % teams;
  return round % 2 === 0
    ? posInRound + 1        // left to right
    : teams - posInRound;   // right to left
}

export function getCurrentPickTeam(room: any): number {
  const nextPickNumber = room.picks.length + 1; // 1-based pick number
  return getSnakeTeamIndex(nextPickNumber, 12);
}

export function getLetterGrade(score: number): string {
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

export function createDraftPick(
  pickNumber: number,
  player: any,
  teamNumber: number
): DraftPick {
  return {
    round: Math.ceil(pickNumber / NUM_TEAMS),
    pick: pickNumber,
    team: teamNumber,
    playerId: player.id,
    playerName: player.name,
    position: player.position,
    playerTeam: player.team,
    timestamp: new Date().toISOString(),
  };
}

export function isDraftComplete(picks: DraftPick[]): boolean {
  return picks.length >= TOTAL_PICKS;
}

export function getUserPicksFromDraft(picks: DraftPick[], userTeamId: number): DraftPick[] {
  return picks.filter(pick => pick.team === userTeamId);
}