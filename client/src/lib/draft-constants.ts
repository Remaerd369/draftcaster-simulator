export const W17_SCHEDULE: Record<string, string> = {
  WAS: "DAL", DAL: "WAS",
  MIN: "DET", DET: "MIN",
  KC: "DEN", DEN: "KC",
  CLE: "PIT", PIT: "CLE",
  IND: "JAX", JAX: "IND",
  MIA: "TB", TB: "MIA",
  NYJ: "NE", NE: "NYJ",
  TEN: "NO", NO: "TEN",
  BUF: "PHI", PHI: "BUF",
  SF: "CHI", CHI: "SF",
  ATL: "LAR", LAR: "ATL",
  CAR: "SEA", SEA: "CAR",
  CIN: "ARI", ARI: "CIN",
  GB: "BAL", BAL: "GB",
  HOU: "LAC", LAC: "HOU",
  LV: "NYG", NYG: "LV"
};

export const AVAILABLE_STRATEGIES = [
  "Zero RB", "Hero RB", "Late Round QB", "4WR Early", "RB Heavy", "Stack Strategy"
];

export const POPULAR_TEAMS = [
  "BUF", "CIN", "DET", "DAL", "KC", "SF", "MIA", "MIN", "PHI", "LAR"
];

export const W17_MATCHUPS = [
  "DAL@WAS", "MIN@DET", "KC@DEN", "CLE@PIT", "IND@JAX", 
  "MIA@TB", "NYJ@NE", "TEN@NO", "BUF@PHI", "SF@CHI",
  "ATL@LAR", "CAR@SEA", "CIN@ARI", "GB@BAL", "HOU@LAC", "LV@NYG"
];

export const POSITIONS = ["ALL", "QB", "RB", "WR", "TE"];

export const NUM_TEAMS = 12;

export const STRATEGY_OPTIONS = [
  // Core Position Strategies (8 strategies)
  { id: 'zero-rb', name: '🚫 Zero RB', desc: 'No RBs in first 5 rounds - prioritizing WR depth' },
  { id: 'anchor-rb', name: '🦸 Anchor RB', desc: '1 elite RB rounds 1-3, then WR heavy' },
  { id: 'robust-rb', name: '💪 Robust RB', desc: '3+ RBs early - position strength approach' },
  { id: 'wr-avalanche', name: '🌊 WR Avalanche', desc: '5+ WRs by round 7 - ceiling maximizing' },
  { id: '4wr-early', name: '⚡ 4WR Early', desc: '4 WRs in first 6 rounds - receiver priority' },
  { id: 'late-qb', name: '⏰ Late QB', desc: 'QB after round 8 - streaming approach' },
  { id: 'hyperfragile', name: '🔺 Hyperfragile', desc: '2-3 RBs total, rest WR/TE - high variance' },
  { id: 'diversified', name: '🌐 Diversified', desc: 'Max 1 player per NFL team - spread risk' },
  
  // Advanced Strategies (8 strategies)  
  { id: 'contrarian', name: '👽 Contrarian', desc: '3+ players from under-drafted teams' },
  { id: 'bring-back', name: '🔄 Bring-Back', desc: 'Stack opposing team vs your foundation pick' },
  { id: 'game-stack', name: '🎯 Game Stack', desc: '2+ players from same NFL matchup' },
  { id: 'maximum-correlation', name: '🔥 Max Correlation', desc: '5+ pass catchers from 2 teams max' },
  { id: 'championship-week', name: '🏆 Championship Week', desc: 'Target Week 17 playoff matchups' },
  { id: 'handcuff-heavy', name: '🔗 Handcuff Heavy', desc: '3+ RB handcuff pairs for security' },
  { id: 'ceiling-chaser', name: '🚀 Ceiling Chaser', desc: 'Young breakout candidates over safe vets' },
  { id: 'floor-prioritizer', name: '🛡️ Floor Prioritizer', desc: 'Target consistent weekly performers' },
  
  // Team Stack Strategies (8 strategies)
  { id: 'mini-stack', name: '🤏 Mini Stack', desc: '2 players same team - QB+WR or RB+WR' },
  { id: 'team-stack', name: '🤝 Team Stack', desc: '3 players same team for correlation' },
  { id: 'super-stack', name: '💥 Super Stack', desc: '4+ players same team - elite correlation' },
  { id: 'onslaught', name: '👑 Onslaught', desc: '5+ players same team - maximum exposure' },
  { id: 'run-back', name: '🏃 Run-Back', desc: 'Pair opposing RB with WR/TE stack' },
  { id: 'skinny-stack', name: '🥢 Skinny Stack', desc: 'QB + single pass catcher only' },
  { id: 'double-stack', name: '2️⃣ Double Stack', desc: 'QB + 2 pass catchers same team' },
  { id: 'leverage-play', name: '⚖️ Leverage Play', desc: 'Fade popular teams, target contrarian builds' }
];