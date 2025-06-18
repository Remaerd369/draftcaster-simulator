export interface DraftStrategy {
  id: string;
  name: string;
  category: string;
  description: string;
  targets: string[];
  avoids: string[];
  detectionRules: {
    rounds: number[];
    positions: string[];
    minCount?: number;
    maxCount?: number;
  };
}

export const DRAFT_STRATEGIES: DraftStrategy[] = [
  // 1. Positional Anchor/Zero Strategies
  {
    id: "zero_rb",
    name: "Zero RB",
    category: "Positional Anchor/Zero",
    description: "RBs faded, heavy WRs early",
    targets: ["WR", "TE", "QB"],
    avoids: ["RB"],
    detectionRules: {
      rounds: [1, 2, 3, 4],
      positions: ["WR", "TE", "QB"],
      minCount: 3
    }
  },
  {
    id: "hero_rb",
    name: "Hero RB / Anchor RB",
    category: "Positional Anchor/Zero",
    description: "One RB early, then mostly WR/TE/QB",
    targets: ["RB (1 early)", "WR", "TE", "QB"],
    avoids: ["Multiple early RBs"],
    detectionRules: {
      rounds: [1, 2, 3],
      positions: ["RB"],
      maxCount: 1
    }
  },
  {
    id: "dual_hero_rb",
    name: "Dual/Double Hero RB",
    category: "Positional Anchor/Zero",
    description: "Two RBs early, then wait",
    targets: ["2 early RBs", "WR", "TE"],
    avoids: ["Late RBs"],
    detectionRules: {
      rounds: [1, 2, 3],
      positions: ["RB"],
      minCount: 2,
      maxCount: 2
    }
  },
  {
    id: "zero_wr",
    name: "Zero WR",
    category: "Positional Anchor/Zero",
    description: "WRs faded, heavy RB/TE/QB early",
    targets: ["RB", "TE", "QB"],
    avoids: ["WR"],
    detectionRules: {
      rounds: [1, 2, 3, 4],
      positions: ["RB", "TE", "QB"],
      minCount: 3
    }
  },
  {
    id: "zero_te",
    name: "Zero TE",
    category: "Positional Anchor/Zero",
    description: "TE faded until late rounds",
    targets: ["RB", "WR", "QB"],
    avoids: ["Early TE"],
    detectionRules: {
      rounds: [1, 2, 3, 4, 5, 6, 7, 8],
      positions: ["TE"],
      maxCount: 0
    }
  },
  {
    id: "hero_wr",
    name: "Hero WR",
    category: "Positional Anchor/Zero",
    description: "One WR early, then heavy RB/TE",
    targets: ["WR (1 early)", "RB", "TE"],
    avoids: ["Multiple early WRs"],
    detectionRules: {
      rounds: [1, 2, 3],
      positions: ["WR"],
      maxCount: 1
    }
  },
  {
    id: "zero_qb",
    name: "Zero QB",
    category: "Positional Anchor/Zero",
    description: "QB(s) only late rounds",
    targets: ["RB", "WR", "TE"],
    avoids: ["Early QB"],
    detectionRules: {
      rounds: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
      positions: ["QB"],
      maxCount: 0
    }
  },

  // 2. Modified/"Bimodal" Strategies
  {
    id: "bimodal_rb",
    name: "Bimodal RB",
    category: "Modified/Bimodal",
    description: "Two RBs in first 3 rounds, then WRs",
    targets: ["2 early RBs", "WRs after"],
    avoids: ["Middle round RBs"],
    detectionRules: {
      rounds: [1, 2, 3],
      positions: ["RB"],
      minCount: 2
    }
  },
  {
    id: "hyperfragile",
    name: "Hyperfragile",
    category: "Modified/Bimodal",
    description: "Three RBs in first 5 rounds, then stop at 3-4 RBs",
    targets: ["3 early RBs", "Stop at RB"],
    avoids: ["Late RBs"],
    detectionRules: {
      rounds: [1, 2, 3, 4, 5],
      positions: ["RB"],
      minCount: 3
    }
  },
  {
    id: "modified_zero_rb",
    name: "Modified Zero RB",
    category: "Modified/Bimodal",
    description: "First RB in Rounds 4-6",
    targets: ["Late-ish first RB", "WR early"],
    avoids: ["Very early RBs"],
    detectionRules: {
      rounds: [4, 5, 6],
      positions: ["RB"],
      minCount: 1
    }
  },

  // 3. Balanced/Classic Strategies
  {
    id: "balanced",
    name: "Balanced",
    category: "Balanced/Classic",
    description: "Mix positions in early rounds, no heavy fades",
    targets: ["Mix of all positions"],
    avoids: ["Heavy fades"],
    detectionRules: {
      rounds: [1, 2, 3, 4, 5],
      positions: ["RB", "WR"],
      minCount: 2
    }
  },
  {
    id: "robust_rb",
    name: "Robust RB",
    category: "Balanced/Classic",
    description: "3+ RBs in first 5 rounds",
    targets: ["Heavy early RBs"],
    avoids: ["RB scarcity"],
    detectionRules: {
      rounds: [1, 2, 3, 4, 5],
      positions: ["RB"],
      minCount: 3
    }
  },
  {
    id: "robust_wr",
    name: "Robust WR",
    category: "Balanced/Classic",
    description: "3+ WRs in first 5 rounds",
    targets: ["Heavy early WRs"],
    avoids: ["WR scarcity"],
    detectionRules: {
      rounds: [1, 2, 3, 4, 5],
      positions: ["WR"],
      minCount: 3
    }
  },

  // 4. Elite Stacking Structures
  {
    id: "elite_qb_stack",
    name: "Elite QB Stack",
    category: "Elite Stacking",
    description: "Elite QB stacked with top WR/TE",
    targets: ["Elite QB", "Same team WR/TE"],
    avoids: ["Naked QB"],
    detectionRules: {
      rounds: [1, 2, 3, 4, 5],
      positions: ["QB"],
      minCount: 1
    }
  },
  {
    id: "double_stack",
    name: "Double Stack",
    category: "Elite Stacking",
    description: "QB with two WRs/TEs from same team",
    targets: ["QB + 2 pass catchers"],
    avoids: ["Single stacks"],
    detectionRules: {
      rounds: [1, 2, 3, 4, 5, 6, 7, 8],
      positions: ["QB", "WR", "TE"],
      minCount: 3
    }
  },
  {
    id: "bring_back_stack",
    name: "Bring Back Stack",
    category: "Elite Stacking",
    description: "Stack QB + two WR/TE plus opponent WR/TE",
    targets: ["QB stack + opponent"],
    avoids: ["Single team focus"],
    detectionRules: {
      rounds: [1, 2, 3, 4, 5, 6, 7, 8],
      positions: ["QB", "WR", "TE"],
      minCount: 4
    }
  },
  {
    id: "super_stack",
    name: "Super Stack",
    category: "Elite Stacking",
    description: "QB with three or more pass-catchers",
    targets: ["QB + 3+ WR/TE"],
    avoids: ["Light stacking"],
    detectionRules: {
      rounds: [1, 2, 3, 4, 5, 6, 7, 8],
      positions: ["QB", "WR", "TE"],
      minCount: 4
    }
  },
  {
    id: "game_stack",
    name: "Game Stack",
    category: "Elite Stacking",
    description: "Target both sides of high-scoring matchup",
    targets: ["Both teams in game"],
    avoids: ["Single team"],
    detectionRules: {
      rounds: [1, 2, 3, 4, 5, 6, 7, 8],
      positions: ["QB", "WR", "TE", "RB"],
      minCount: 4
    }
  },
  {
    id: "naked_qb",
    name: "Naked QB",
    category: "Elite Stacking",
    description: "QB with no pass-catchers from same team",
    targets: ["QB only"],
    avoids: ["Stacking"],
    detectionRules: {
      rounds: [1, 2, 3, 4, 5, 6, 7, 8],
      positions: ["QB"],
      minCount: 1
    }
  },

  // 7. Advanced/Tournament Approaches
  {
    id: "elite_te",
    name: "Elite TE",
    category: "Advanced/Tournament",
    description: "Spend up on Kelce/Andrews/Pitts etc.",
    targets: ["Top 3 TE"],
    avoids: ["Late TE"],
    detectionRules: {
      rounds: [1, 2, 3, 4, 5],
      positions: ["TE"],
      minCount: 1
    }
  },
  {
    id: "elite_qb",
    name: "Elite QB",
    category: "Advanced/Tournament",
    description: "Spend on Hurts/Allen/Mahomes, then wait",
    targets: ["Top 5 QB"],
    avoids: ["Late QB"],
    detectionRules: {
      rounds: [1, 2, 3, 4, 5],
      positions: ["QB"],
      minCount: 1
    }
  }
];

export const WEEK_17_MATCHUPS = [
  { teams: ["KC", "DEN"], game: "Chiefs @ Broncos", projected: "High scoring" },
  { teams: ["BUF", "NYJ"], game: "Bills @ Jets", projected: "Medium scoring" },
  { teams: ["PHI", "DAL"], game: "Eagles @ Cowboys", projected: "High scoring" },
  { teams: ["DET", "SF"], game: "Lions @ 49ers", projected: "High scoring" },
  { teams: ["BAL", "CLE"], game: "Ravens @ Browns", projected: "Medium scoring" },
  { teams: ["MIA", "NE"], game: "Dolphins @ Patriots", projected: "Medium scoring" },
  { teams: ["ATL", "CAR"], game: "Falcons @ Panthers", projected: "Medium scoring" },
  { teams: ["TB", "NO"], game: "Buccaneers @ Saints", projected: "Medium scoring" },
  { teams: ["CIN", "PIT"], game: "Bengals @ Steelers", projected: "Medium scoring" },
  { teams: ["TEN", "HOU"], game: "Titans @ Texans", projected: "Medium scoring" },
  { teams: ["IND", "JAX"], game: "Colts @ Jaguars", projected: "Low scoring" },
  { teams: ["GB", "CHI"], game: "Packers @ Bears", projected: "Medium scoring" },
  { teams: ["MIN", "WAS"], game: "Vikings @ Commanders", projected: "Medium scoring" },
  { teams: ["LAR", "SEA"], game: "Rams @ Seahawks", projected: "Medium scoring" },
  { teams: ["LV", "LAC"], game: "Raiders @ Chargers", projected: "Medium scoring" },
  { teams: ["ARI", "NYG"], game: "Cardinals @ Giants", projected: "Low scoring" }
];

export function detectStrategy(picks: any[], totalRounds: number = 20): string[] {
  const detectedStrategies: string[] = [];
  
  // Analyze position distribution by rounds
  const positionsByRound: { [round: number]: string[] } = {};
  const positionCounts: { [position: string]: number } = {};
  
  picks.forEach(pick => {
    if (!positionsByRound[pick.round]) {
      positionsByRound[pick.round] = [];
    }
    positionsByRound[pick.round].push(pick.position);
    positionCounts[pick.position] = (positionCounts[pick.position] || 0) + 1;
  });
  
  // Check each strategy
  DRAFT_STRATEGIES.forEach(strategy => {
    const { rounds, positions, minCount = 0, maxCount = Infinity } = strategy.detectionRules;
    
    let matchCount = 0;
    rounds.forEach(round => {
      if (positionsByRound[round]) {
        positions.forEach(position => {
          matchCount += positionsByRound[round].filter(p => p === position).length;
        });
      }
    });
    
    if (matchCount >= minCount && matchCount <= maxCount) {
      detectedStrategies.push(strategy.id);
    }
  });
  
  // Add roster construction shorthand
  const qbCount = positionCounts["QB"] || 0;
  const rbCount = positionCounts["RB"] || 0;
  const wrCount = positionCounts["WR"] || 0;
  const teCount = positionCounts["TE"] || 0;
  
  detectedStrategies.push(`${qbCount}QB-${rbCount}RB-${wrCount}WR-${teCount}TE`);
  
  return detectedStrategies;
}

export function calculateStrategyGrade(selectedStrategies: string[], detectedStrategies: string[]): string {
  if (selectedStrategies.length === 0) return "C";
  
  const matchCount = selectedStrategies.filter(strategy => 
    detectedStrategies.includes(strategy)
  ).length;
  
  const adherenceRate = matchCount / selectedStrategies.length;
  
  if (adherenceRate >= 0.9) return "A+";
  if (adherenceRate >= 0.8) return "A";
  if (adherenceRate >= 0.7) return "A-";
  if (adherenceRate >= 0.6) return "B+";
  if (adherenceRate >= 0.5) return "B";
  if (adherenceRate >= 0.4) return "B-";
  if (adherenceRate >= 0.3) return "C+";
  if (adherenceRate >= 0.2) return "C";
  if (adherenceRate >= 0.1) return "C-";
  return "D";
}