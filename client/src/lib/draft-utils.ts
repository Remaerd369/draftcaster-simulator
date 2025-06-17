import type { DraftPick } from "@shared/schema";

export function calculateGrade(
  userPicks: DraftPick[],
  strategies: string[],
  matchupStacks: string[],
  teamStacks: string[]
): string {
  if (userPicks.length === 0) return "N/A";

  let score = 100;
  let totalCriteria = 0;
  let metCriteria = 0;

  // Strategy adherence scoring
  strategies.forEach(strategy => {
    totalCriteria++;
    
    switch (strategy) {
      case "zero-rb":
        // Check if no RBs were drafted in first 4 rounds
        const earlyRBs = userPicks.filter(p => p.round <= 4 && p.position === "RB");
        if (earlyRBs.length === 0) metCriteria++;
        break;
        
      case "anchor-rb":
        // Check if at least one RB was drafted in first 2 rounds
        const anchorRBs = userPicks.filter(p => p.round <= 2 && p.position === "RB");
        if (anchorRBs.length >= 1) metCriteria++;
        break;
        
      case "4wr-early":
        // Check if 4 WRs were drafted before round 7
        const earlyWRs = userPicks.filter(p => p.round < 7 && p.position === "WR");
        if (earlyWRs.length >= 4) metCriteria++;
        break;
        
      case "rb-heavy":
        // Check if 3+ RBs were drafted early
        const heavyRBs = userPicks.filter(p => p.round <= 8 && p.position === "RB");
        if (heavyRBs.length >= 3) metCriteria++;
        break;
    }
  });

  // Team stack scoring
  teamStacks.forEach(stack => {
    totalCriteria++;
    
    const teamName = getTeamFromStack(stack);
    const teamPlayers = userPicks.filter(p => p.playerTeam === teamName);
    
    // Basic team stack: 2+ players from same team
    if (teamPlayers.length >= 2) {
      metCriteria++;
    }
  });

  // Matchup stack scoring (simplified)
  matchupStacks.forEach(matchup => {
    totalCriteria++;
    
    const teams = getTeamsFromMatchup(matchup);
    const matchupPlayers = userPicks.filter(p => teams.includes(p.playerTeam));
    
    // Basic matchup stack: 1+ player from each team
    if (matchupPlayers.length >= 2) {
      const uniqueTeams = new Set(matchupPlayers.map(p => p.playerTeam));
      if (uniqueTeams.size >= 2) metCriteria++;
    }
  });

  // Calculate final grade
  if (totalCriteria === 0) return "N/A";
  
  const adherencePercent = (metCriteria / totalCriteria) * 100;
  
  if (adherencePercent >= 90) return "A+";
  if (adherencePercent >= 85) return "A";
  if (adherencePercent >= 80) return "A-";
  if (adherencePercent >= 75) return "B+";
  if (adherencePercent >= 70) return "B";
  if (adherencePercent >= 65) return "B-";
  if (adherencePercent >= 60) return "C+";
  if (adherencePercent >= 55) return "C";
  if (adherencePercent >= 50) return "C-";
  if (adherencePercent >= 45) return "D+";
  if (adherencePercent >= 40) return "D";
  return "F";
}

function getTeamFromStack(stackId: string): string {
  const teamMap: Record<string, string> = {
    "buf": "BUF", "mia": "MIA", "ne": "NE", "nyj": "NYJ",
    "bal": "BAL", "cin": "CIN", "cle": "CLE", "pit": "PIT",
    "hou": "HOU", "ind": "IND", "jax": "JAX", "ten": "TEN",
    "den": "DEN", "kc": "KC", "lv": "LV", "lac": "LAC",
    "dal": "DAL", "nyg": "NYG", "phi": "PHI", "was": "WAS",
    "chi": "CHI", "det": "DET", "gb": "GB", "min": "MIN",
    "atl": "ATL", "car": "CAR", "no": "NO", "tb": "TB",
    "ari": "ARI", "lar": "LAR", "sf": "SF", "sea": "SEA",
  };
  
  return teamMap[stackId] || "";
}

function getTeamsFromMatchup(matchupId: string): string[] {
  const matchupMap: Record<string, string[]> = {
    "min-det": ["MIN", "DET"],
    "gb-bal": ["GB", "BAL"],
    "buf-ne": ["BUF", "NE"],
    "kc-den": ["KC", "DEN"],
    "dal-phi": ["DAL", "PHI"],
    "mia-nyj": ["MIA", "NYJ"],
  };
  
  return matchupMap[matchupId] || [];
}

export function generateDraftOrder(round: number): number[] {
  // Snake draft: odd rounds go 1-12, even rounds go 12-1
  if (round % 2 === 1) {
    return Array.from({ length: 12 }, (_, i) => i + 1);
  } else {
    return Array.from({ length: 12 }, (_, i) => 12 - i);
  }
}

export function calculatePickNumber(round: number, team: number): number {
  let pickNumber = 0;
  
  for (let r = 1; r < round; r++) {
    pickNumber += 12; // 12 picks per round
  }
  
  const roundOrder = generateDraftOrder(round);
  const positionInRound = roundOrder.indexOf(team) + 1;
  
  return pickNumber + positionInRound;
}
