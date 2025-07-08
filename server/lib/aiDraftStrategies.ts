import { Player } from "@shared/schema";

export interface AIStrategy {
  name: string;
  description: string;
  evaluate: (
    pick: number,
    currentRoster: Player[],
    availablePlayers: Player[],
    round: number
  ) => Player | null;
}

// Helper function to count positions in roster
function countPosition(roster: Player[], position: string): number {
  return roster.filter(p => p.position === position).length;
}

// Helper function to get best available by position
function getBestByPosition(players: Player[], position: string, maxReach: number = 20): Player[] {
  return players
    .filter(p => p.position === position)
    .sort((a, b) => a.adp - b.adp)
    .slice(0, maxReach);
}

// Helper function to calculate reach value (how many picks ahead of ADP)
function calculateReach(player: Player, currentPick: number): number {
  return Math.max(0, player.adp - currentPick);
}

export const AI_STRATEGIES: Record<string, AIStrategy> = {
  ZERO_RB: {
    name: "Zero RB",
    description: "Load up on WRs and elite TEs early, wait on RBs until round 5+",
    evaluate: (pick, roster, available, round) => {
      const rbCount = countPosition(roster, "RB");
      const wrCount = countPosition(roster, "WR");
      const teCount = countPosition(roster, "TE");
      
      // First 4 rounds: Target WRs and elite TEs only
      if (round <= 4) {
        // Prioritize WRs
        const topWRs = getBestByPosition(available, "WR", 15);
        
        // Consider elite TEs in rounds 2-3
        if (round >= 2 && teCount === 0) {
          const eliteTEs = getBestByPosition(available, "TE", 5)
            .filter(te => te.adp <= 40); // Elite TEs only
          
          if (eliteTEs.length > 0 && Math.random() > 0.5) {
            return eliteTEs[0];
          }
        }
        
        return topWRs[0] || null;
      }
      
      // Rounds 5-8: Start taking RBs
      if (round >= 5 && round <= 8 && rbCount < 4) {
        const rbs = getBestByPosition(available, "RB", 20);
        return rbs[0] || null;
      }
      
      // Default to BPA with position needs
      return null;
    }
  },

  ROBUST_RB: {
    name: "Robust RB",
    description: "Take RBs with first 3-4 picks, creating a strong RB foundation",
    evaluate: (pick, roster, available, round) => {
      const rbCount = countPosition(roster, "RB");
      const wrCount = countPosition(roster, "WR");
      
      // First 4 rounds: Heavily prioritize RBs
      if (round <= 4 && rbCount < 3) {
        const topRBs = getBestByPosition(available, "RB", 15);
        
        // Will reach up to 15 picks for the right RB
        if (topRBs.length > 0) {
          const reach = calculateReach(topRBs[0], pick);
          if (reach <= 15) {
            return topRBs[0];
          }
        }
      }
      
      // After loading RBs, focus on WRs
      if (rbCount >= 3 && wrCount < 3) {
        const wrs = getBestByPosition(available, "WR", 20);
        return wrs[0] || null;
      }
      
      return null;
    }
  },

  HERO_RB: {
    name: "Hero RB",
    description: "One elite RB early, then WRs, wait on RB2 until late",
    evaluate: (pick, roster, available, round) => {
      const rbCount = countPosition(roster, "RB");
      const wrCount = countPosition(roster, "WR");
      
      // Round 1-2: Get one elite RB
      if (round <= 2 && rbCount === 0) {
        const eliteRBs = getBestByPosition(available, "RB", 10)
          .filter(rb => rb.adp <= 20); // Top 20 ADP RBs only
        
        if (eliteRBs.length > 0) {
          return eliteRBs[0];
        }
      }
      
      // Rounds 2-6: Focus heavily on WRs
      if (rbCount >= 1 && round <= 6 && wrCount < 4) {
        const wrs = getBestByPosition(available, "WR", 20);
        
        // Willing to reach for the right WR
        if (wrs.length > 0) {
          const reach = calculateReach(wrs[0], pick);
          if (reach <= 20) {
            return wrs[0];
          }
        }
      }
      
      // Round 7+: Look for RB2
      if (round >= 7 && rbCount === 1) {
        const rbs = getBestByPosition(available, "RB", 25);
        return rbs[0] || null;
      }
      
      return null;
    }
  },

  WR_HEAVY: {
    name: "WR Heavy",
    description: "Prioritize WRs early and often, creating WR depth",
    evaluate: (pick, roster, available, round) => {
      const wrCount = countPosition(roster, "WR");
      const rbCount = countPosition(roster, "RB");
      
      // First 5 rounds: Heavily favor WRs
      if (round <= 5 && wrCount < 4) {
        const wrs = getBestByPosition(available, "WR", 20);
        
        // But don't completely ignore elite RBs
        if (rbCount === 0 && round <= 2) {
          const eliteRBs = getBestByPosition(available, "RB", 5)
            .filter(rb => rb.adp <= 10);
          
          if (eliteRBs.length > 0 && Math.random() > 0.6) {
            return eliteRBs[0];
          }
        }
        
        return wrs[0] || null;
      }
      
      // After WR depth, fill RB needs
      if (wrCount >= 4 && rbCount < 3) {
        const rbs = getBestByPosition(available, "RB", 20);
        return rbs[0] || null;
      }
      
      return null;
    }
  },

  LATE_QB: {
    name: "Late QB",
    description: "Wait on QB until round 8+, load up on skill positions",
    evaluate: (pick, roster, available, round) => {
      const qbCount = countPosition(roster, "QB");
      const rbCount = countPosition(roster, "RB");
      const wrCount = countPosition(roster, "WR");
      
      // Avoid QB early at all costs
      if (round < 8 && qbCount === 0) {
        // Focus on RB/WR balance
        if (rbCount <= wrCount) {
          const rbs = getBestByPosition(available, "RB", 15);
          if (rbs.length > 0) return rbs[0];
        } else {
          const wrs = getBestByPosition(available, "WR", 15);
          if (wrs.length > 0) return wrs[0];
        }
      }
      
      // Round 8+: Finally take a QB
      if (round >= 8 && qbCount === 0) {
        const qbs = getBestByPosition(available, "QB", 30);
        
        // Willing to reach significantly for the right QB
        if (qbs.length > 0) {
          const reach = calculateReach(qbs[0], pick);
          if (reach <= 25) {
            return qbs[0];
          }
        }
      }
      
      return null;
    }
  },

  BALANCED: {
    name: "Balanced",
    description: "Best player available with slight positional weighting",
    evaluate: (pick, roster, available, round) => {
      const qbCount = countPosition(roster, "QB");
      const rbCount = countPosition(roster, "RB");
      const wrCount = countPosition(roster, "WR");
      const teCount = countPosition(roster, "TE");
      
      // Balanced approach with position needs
      const needs = {
        QB: qbCount === 0 && round >= 4 ? 1.1 : 1.0,
        RB: rbCount < 2 ? 1.2 : rbCount < 4 ? 1.1 : 1.0,
        WR: wrCount < 2 ? 1.2 : wrCount < 4 ? 1.1 : 1.0,
        TE: teCount === 0 && round >= 3 ? 1.15 : 1.0
      };
      
      // Find best value considering position needs
      let bestPlayer: Player | null = null;
      let bestValue = -1;
      
      for (const player of available.slice(0, 30)) {
        const reach = calculateReach(player, pick);
        if (reach > 20) continue; // Don't reach too far
        
        const positionWeight = needs[player.position as keyof typeof needs] || 1.0;
        const value = positionWeight / (player.adp + reach * 0.5);
        
        if (value > bestValue) {
          bestValue = value;
          bestPlayer = player;
        }
      }
      
      return bestPlayer;
    }
  }
};

// Assign strategies to teams based on draft position
export function assignTeamStrategy(teamId: number, draftPosition: number): string {
  const strategies = Object.keys(AI_STRATEGIES);
  
  // Draft position influences strategy preference
  const positionBias: Record<string, number[]> = {
    ROBUST_RB: [1, 2, 3, 4], // Early picks favor RB-heavy
    HERO_RB: [1, 2, 3, 4, 5, 6],
    ZERO_RB: [7, 8, 9, 10, 11, 12], // Late picks favor Zero RB
    WR_HEAVY: [5, 6, 7, 8, 9, 10],
    LATE_QB: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], // Any position
    BALANCED: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] // Any position
  };
  
  // Filter strategies that work well from this draft position
  const viableStrategies = strategies.filter(strategy => 
    positionBias[strategy].includes(draftPosition)
  );
  
  // Random selection with some weighting
  if (Math.random() < 0.3) {
    // 30% chance to just go balanced
    return "BALANCED";
  }
  
  // Otherwise pick from viable strategies
  return viableStrategies[Math.floor(Math.random() * viableStrategies.length)] || "BALANCED";
}

// Check if a player would complete a team stack
function checkStackPotential(player: Player, roster: Player[]): boolean {
  // Count teammates already on roster
  const teammates = roster.filter(p => p.team === player.team);
  
  // QB-WR/TE stack is most valuable
  if (player.position === "QB" && teammates.some(p => ["WR", "TE"].includes(p.position))) {
    return true;
  }
  
  // WR/TE-QB stack (reverse)
  if (["WR", "TE"].includes(player.position) && teammates.some(p => p.position === "QB")) {
    return true;
  }
  
  // WR-WR stack can be valuable too
  if (player.position === "WR" && teammates.some(p => p.position === "WR")) {
    return true;
  }
  
  return false;
}

// Calculate stack value bonus
function getStackBonus(player: Player, roster: Player[]): number {
  const teammates = roster.filter(p => p.team === player.team);
  
  // QB completing a stack with 2+ pass catchers is extremely valuable
  if (player.position === "QB" && teammates.filter(p => ["WR", "TE"].includes(p.position)).length >= 2) {
    return 2.0; // Double the value
  }
  
  // QB with 1 pass catcher is very valuable
  if (player.position === "QB" && teammates.some(p => ["WR", "TE"].includes(p.position))) {
    return 1.5;
  }
  
  // Pass catcher with QB already rostered
  if (["WR", "TE"].includes(player.position) && teammates.some(p => p.position === "QB")) {
    return 1.3;
  }
  
  // WR with another WR (WR duo)
  if (player.position === "WR" && teammates.some(p => p.position === "WR")) {
    return 1.2;
  }
  
  return 1.0;
}

// Main AI draft function that considers strategy AND stacking
export function makeStrategicPick(
  teamId: number,
  draftPosition: number,
  currentPick: number,
  round: number,
  roster: Player[],
  availablePlayers: Player[],
  teamStrategy?: string
): Player {
  // Get or assign strategy for this team
  const strategy = teamStrategy || assignTeamStrategy(teamId, draftPosition);
  const aiStrategy = AI_STRATEGIES[strategy];
  
  // First, check for high-value stacking opportunities
  const stackCandidates = availablePlayers
    .slice(0, 40) // Look at top 40 players
    .filter(p => checkStackPotential(p, roster))
    .map(p => ({
      player: p,
      stackBonus: getStackBonus(p, roster),
      reach: calculateReach(p, currentPick)
    }))
    .filter(({ reach }) => reach <= 30) // Don't reach too far even for stacks
    .sort((a, b) => {
      // Sort by value considering stack bonus and reach
      const aValue = a.stackBonus / (1 + a.reach * 0.1);
      const bValue = b.stackBonus / (1 + b.reach * 0.1);
      return bValue - aValue;
    });
  
  // If we have a strong stacking opportunity, take it
  if (stackCandidates.length > 0 && stackCandidates[0].stackBonus >= 1.5) {
    const stackPick = stackCandidates[0].player;
    console.log(`🎯 Team ${teamId} (${strategy}) completing stack: ${stackPick.name} (ADP ${stackPick.adp}) - Stack bonus: ${stackCandidates[0].stackBonus}x`);
    return stackPick;
  }
  
  // Otherwise, let strategy evaluate the pick
  const strategicPick = aiStrategy.evaluate(
    currentPick,
    roster,
    availablePlayers,
    round
  );
  
  // If strategy has a strong recommendation, use it
  if (strategicPick) {
    console.log(`🎯 Team ${teamId} (${strategy}) making strategic pick: ${strategicPick.name} (ADP ${strategicPick.adp})`);
    return strategicPick;
  }
  
  // Otherwise fall back to value-based drafting with some randomness
  const topPlayers = availablePlayers.slice(0, 15);
  
  // Add some randomness to avoid predictability
  const weights = topPlayers.map((player, index) => {
    const baseWeight = 1 / (index + 1);
    const randomFactor = 0.8 + Math.random() * 0.4; // 0.8 to 1.2
    return baseWeight * randomFactor;
  });
  
  // Weighted random selection
  const totalWeight = weights.reduce((a, b) => a + b, 0);
  let random = Math.random() * totalWeight;
  
  for (let i = 0; i < topPlayers.length; i++) {
    random -= weights[i];
    if (random <= 0) {
      console.log(`🎲 Team ${teamId} (${strategy}) taking value pick: ${topPlayers[i].name}`);
      return topPlayers[i];
    }
  }
  
  // Fallback to best available
  return availablePlayers[0];
}