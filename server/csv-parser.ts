import fs from 'fs';
import path from 'path';
import { db } from './db';
import { players, type InsertPlayer } from '@shared/schema';

export async function loadPlayersFromCSV(csvPath: string): Promise<void> {
  try {
    const csvContent = fs.readFileSync(csvPath, 'utf-8');
    const lines = csvContent.split('\n');
    
    // Skip header row
    const dataLines = lines.slice(1).filter(line => line.trim() && !line.startsWith('ID,Name'));
    
    const playersData: InsertPlayer[] = [];
    
    for (const line of dataLines) {
      const [id, name, position, adp, team] = line.split(',').map(field => field.trim());
      
      // Skip lines without proper data
      if (!id || !name || !position || !team || team === 'FA') continue;
      
      const playerData: InsertPlayer = {
        name: name.replace(/"/g, ''), // Remove quotes
        position,
        team,
        adp: parseFloat(adp) || 999,
        tier: calculateTier(parseFloat(adp) || 999)
      };
      
      playersData.push(playerData);
    }
    
    // Clear existing players and insert new data
    await db.delete(players);
    
    // Insert in batches of 100 to avoid potential query limits
    const batchSize = 100;
    for (let i = 0; i < playersData.length; i += batchSize) {
      const batch = playersData.slice(i, i + batchSize);
      await db.insert(players).values(batch);
    }
    
    console.log(`Successfully loaded ${playersData.length} players from CSV`);
  } catch (error) {
    console.error('Error loading players from CSV:', error);
    throw error;
  }
}

function calculateTier(adp: number): number {
  if (adp <= 24) return 1;      // Top 2 rounds
  if (adp <= 48) return 2;      // Rounds 3-4
  if (adp <= 72) return 3;      // Rounds 5-6
  if (adp <= 96) return 4;      // Rounds 7-8
  if (adp <= 120) return 5;     // Rounds 9-10
  if (adp <= 144) return 6;     // Rounds 11-12
  if (adp <= 168) return 7;     // Rounds 13-14
  if (adp <= 192) return 8;     // Rounds 15-16
  if (adp <= 216) return 9;     // Rounds 17-18
  return 10;                    // Rounds 19-20+
}

// Team mapping for consistent team names
export const NFL_TEAMS = {
  'ARI': { name: 'Arizona Cardinals', city: 'Arizona' },
  'ATL': { name: 'Atlanta Falcons', city: 'Atlanta' },
  'BAL': { name: 'Baltimore Ravens', city: 'Baltimore' },
  'BUF': { name: 'Buffalo Bills', city: 'Buffalo' },
  'CAR': { name: 'Carolina Panthers', city: 'Carolina' },
  'CHI': { name: 'Chicago Bears', city: 'Chicago' },
  'CIN': { name: 'Cincinnati Bengals', city: 'Cincinnati' },
  'CLE': { name: 'Cleveland Browns', city: 'Cleveland' },
  'DAL': { name: 'Dallas Cowboys', city: 'Dallas' },
  'DEN': { name: 'Denver Broncos', city: 'Denver' },
  'DET': { name: 'Detroit Lions', city: 'Detroit' },
  'GB': { name: 'Green Bay Packers', city: 'Green Bay' },
  'HOU': { name: 'Houston Texans', city: 'Houston' },
  'IND': { name: 'Indianapolis Colts', city: 'Indianapolis' },
  'JAX': { name: 'Jacksonville Jaguars', city: 'Jacksonville' },
  'KC': { name: 'Kansas City Chiefs', city: 'Kansas City' },
  'LV': { name: 'Las Vegas Raiders', city: 'Las Vegas' },
  'LAC': { name: 'Los Angeles Chargers', city: 'Los Angeles' },
  'LAR': { name: 'Los Angeles Rams', city: 'Los Angeles' },
  'MIA': { name: 'Miami Dolphins', city: 'Miami' },
  'MIN': { name: 'Minnesota Vikings', city: 'Minnesota' },
  'NE': { name: 'New England Patriots', city: 'New England' },
  'NO': { name: 'New Orleans Saints', city: 'New Orleans' },
  'NYG': { name: 'New York Giants', city: 'New York' },
  'NYJ': { name: 'New York Jets', city: 'New York' },
  'PHI': { name: 'Philadelphia Eagles', city: 'Philadelphia' },
  'PIT': { name: 'Pittsburgh Steelers', city: 'Pittsburgh' },
  'SF': { name: 'San Francisco 49ers', city: 'San Francisco' },
  'SEA': { name: 'Seattle Seahawks', city: 'Seattle' },
  'TB': { name: 'Tampa Bay Buccaneers', city: 'Tampa Bay' },
  'TEN': { name: 'Tennessee Titans', city: 'Tennessee' },
  'WAS': { name: 'Washington Commanders', city: 'Washington' }
} as const;

export type TeamCode = keyof typeof NFL_TEAMS;