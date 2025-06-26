import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

interface RosterData {
  [team: string]: {
    QB: string[];
    RB: string[];
    WR: string[];
    TE: string[];
  };
}

let rosterData: RosterData | null = null;

function loadRosterData(): RosterData {
  if (rosterData) return rosterData;
  
  try {
    const rosterPath = path.join(process.cwd(), 'server', 'roster-data.json');
    const rawData = fs.readFileSync(rosterPath, 'utf8');
    rosterData = JSON.parse(rawData);
    console.log('✅ Loaded authentic NFL roster data for team validation');
    return rosterData!;
  } catch (error) {
    console.error('❌ Failed to load roster data:', error);
    return {};
  }
}

export function validatePlayerTeam(playerName: string, currentTeam: string): string {
  const roster = loadRosterData();
  
  // Search through all teams and positions to find the correct team
  for (const [team, positions] of Object.entries(roster)) {
    for (const [position, players] of Object.entries(positions)) {
      if (players.some(player => 
        player.toLowerCase().trim() === playerName.toLowerCase().trim()
      )) {
        if (team !== currentTeam) {
          console.log(`🔄 Player team correction: ${playerName} moved from ${currentTeam} to ${team}`);
        }
        return team;
      }
    }
  }
  
  // If not found in roster data, return current team
  return currentTeam;
}

export function getPlayerPosition(playerName: string): string | null {
  const roster = loadRosterData();
  
  for (const [team, positions] of Object.entries(roster)) {
    for (const [position, players] of Object.entries(positions)) {
      if (players.some(player => 
        player.toLowerCase().trim() === playerName.toLowerCase().trim()
      )) {
        return position;
      }
    }
  }
  
  return null;
}

export function getTeammates(playerName: string): { team: string; teammates: string[] } | null {
  const roster = loadRosterData();
  
  for (const [team, positions] of Object.entries(roster)) {
    for (const [position, players] of Object.entries(positions)) {
      if (players.some(player => 
        player.toLowerCase().trim() === playerName.toLowerCase().trim()
      )) {
        // Get all teammates from all positions
        const teammates = Object.values(positions).flat();
        return { team, teammates };
      }
    }
  }
  
  return null;
}

export function validateStackCorrelation(player1: string, player2: string): boolean {
  const p1Info = getTeammates(player1);
  const p2Info = getTeammates(player2);
  
  if (!p1Info || !p2Info) return false;
  
  return p1Info.team === p2Info.team;
}