export function generateRoomCode(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = '';
  for (let i = 0; i < 8; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

export function getSnakeTeamIndex(pickNumber: number, teams = 12): number {
  const oneBasedPick = pickNumber;
  const round = Math.floor((oneBasedPick - 1) / teams);
  const posInRound = (oneBasedPick - 1) % teams;
  
  if (round % 2 === 0) {
    return posInRound + 1;
  } else {
    return teams - posInRound;
  }
}

export function getLetterGrade(score: number): string {
  if (score >= 95) return "A+";
  if (score >= 90) return "A";
  if (score >= 85) return "A-";
  if (score >= 80) return "B+";
  if (score >= 75) return "B";
  if (score >= 70) return "B-";
  if (score >= 65) return "C+";
  if (score >= 60) return "C";
  if (score >= 55) return "C-";
  if (score >= 50) return "D";
  return "F";
}