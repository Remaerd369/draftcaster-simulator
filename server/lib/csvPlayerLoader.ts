import { readFileSync } from 'fs';
import { join } from 'path';
import type { InsertPlayer } from '@shared/schema';

export interface CSVPlayer {
  id: number;
  name: string;
  position: string;
  adp: number;
  team: string;
}

export function loadPlayersFromLatestCSV(): CSVPlayer[] {
  try {
    const fs = require('fs');
    const assetsDir = join(process.cwd(), 'attached_assets');
    
    // Find all DraftKings CSV files
    const files = fs.readdirSync(assetsDir);
    const dkCsvFiles = files.filter((file: string) => 
      file.startsWith('DkPreDraftRankings') && file.endsWith('.csv')
    );
    
    if (dkCsvFiles.length === 0) {
      console.error('❌ No DraftKings CSV files found in attached_assets');
      return [];
    }
    
    // Sort to get the latest file (assuming newer files have higher numbers/timestamps)
    dkCsvFiles.sort((a: string, b: string) => b.localeCompare(a));
    const latestCsvFile = dkCsvFiles[0];
    
    console.log(`📄 Using latest DraftKings CSV: ${latestCsvFile}`);
    
    const csvPath = join(assetsDir, latestCsvFile);
    const csvContent = readFileSync(csvPath, 'utf8');
    const lines = csvContent.split('\n');
    
    const players: CSVPlayer[] = [];
    
    // Skip header line
    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;
      
      const parts = line.split(',');
      if (parts.length < 5) continue;
      
      const id = parseInt(parts[0]);
      const name = parts[1];
      const position = parts[2];
      const adp = parseFloat(parts[3]);
      const team = parts[4] || 'FA';
      
      // Skip invalid entries
      if (isNaN(id) || isNaN(adp) || !name || !position) continue;
      if (adp <= 0) continue;
      
      players.push({
        id,
        name,
        position,
        adp,
        team
      });
    }
    
    console.log(`📊 Loaded ${players.length} players from CSV, including:`, 
      players.filter(p => p.name.includes('Waller')).map(p => `${p.name} (${p.team})`));
    
    return players;
  } catch (error) {
    console.error('❌ Error loading CSV:', error);
    return [];
  }
}

export function mergePlayerData(apiPlayers: any[], csvPlayers: CSVPlayer[]): InsertPlayer[] {
  const playerMap = new Map<string, InsertPlayer>();
  
  // First, add all API players
  apiPlayers.forEach((player, index) => {
    const key = player.name.toLowerCase();
    playerMap.set(key, {
      id: index + 1,
      name: player.name,
      position: player.position,
      team: player.team,
      adp: player.adp,
      tier: player.tier || calculateTier(player.adp),
      age: 0,
      byeWeek: 0,
      notes: ''
    });
  });
  
  // Then, add or update with CSV players
  csvPlayers.forEach((csvPlayer) => {
    const key = csvPlayer.name.toLowerCase();
    const existing = playerMap.get(key);
    
    if (existing) {
      // Update existing player with CSV data
      existing.adp = csvPlayer.adp;
      existing.team = csvPlayer.team;
      existing.tier = calculateTier(csvPlayer.adp);
    } else {
      // Add new player from CSV
      const newId = playerMap.size + 1;
      playerMap.set(key, {
        id: newId,
        name: csvPlayer.name,
        position: csvPlayer.position,
        team: csvPlayer.team,
        adp: csvPlayer.adp,
        tier: calculateTier(csvPlayer.adp),
        age: 0,
        byeWeek: 0,
        notes: ''
      });
    }
  });
  
  // Convert map to array and sort by ID
  return Array.from(playerMap.values()).sort((a, b) => a.id - b.id);
}

function calculateTier(adp: number): number {
  if (adp <= 12) return 1;
  if (adp <= 24) return 2;
  if (adp <= 36) return 3;
  if (adp <= 48) return 4;
  if (adp <= 60) return 5;
  if (adp <= 84) return 6;
  if (adp <= 108) return 7;
  if (adp <= 132) return 8;
  if (adp <= 156) return 9;
  if (adp <= 180) return 10;
  if (adp <= 204) return 11;
  return 12;
}