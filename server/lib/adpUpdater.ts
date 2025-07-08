import { storage } from "../storage";
import type { InsertPlayer } from "@shared/schema";
import { loadPlayersFromLatestCSV, mergePlayerData } from "./csvPlayerLoader";

interface DraftCasterADPData {
  lastUpdated: string;
  players: Array<{
    name: string;
    position: string;
    team: string;
    adp: number;
    tier?: number;
  }>;
}

const ADP_UPDATE_INTERVAL = 3600000; // 1 hour in milliseconds
let lastUpdateCheck: Date | null = null;
let lastDataVersion: string | null = null;

export async function checkForADPUpdates(): Promise<boolean> {
  try {
    console.log('🔄 Checking DraftCaster for ADP updates...');
    
    // Check if we've checked recently
    if (lastUpdateCheck && Date.now() - lastUpdateCheck.getTime() < ADP_UPDATE_INTERVAL) {
      console.log('⏭️ Skipping ADP check - checked recently');
      return false;
    }

    // Fetch latest ADP data from DraftCaster public API
    const response = await fetch('https://draftcaster.com/api/players/adp-data', {
      headers: {
        'User-Agent': 'DraftCaster-Simulator/1.0',
        'Accept': 'application/json'
      }
    });

    if (!response.ok) {
      console.error('❌ Failed to fetch ADP data:', response.status);
      return false;
    }

    const rawData = await response.json();
    
    // Transform API response to match our interface and filter out icon duplicates
    const adpData: DraftCasterADPData = {
      lastUpdated: rawData.lastUpdated || new Date().toISOString(),
      players: rawData.players
        .filter((p: any) => !p.name.includes(' icon'))  // Filter out icon duplicates
        .filter((p: any) => p.adp !== null && p.adp !== undefined && p.adp > 0)  // Filter out null/invalid ADP values
        .map((p: any) => ({
          name: p.name,
          position: p.position,
          team: p.nflTeam || 'FA',  // Map nflTeam to team, default to FA if null
          adp: p.adp,
          tier: p.tier || calculateTier(p.adp)
        }))
    };
    
    // Check if this is the same data version we already have
    const currentDataVersion = adpData.lastUpdated || new Date().toISOString();
    
    if (lastDataVersion === currentDataVersion) {
      console.log('✅ ADP data version unchanged, skipping update');
      lastUpdateCheck = new Date();
      return false;
    }

    console.log(`📊 New ADP data version detected! Full refresh with ${adpData.players.length} players...`);
    console.log(`📊 Old version: ${lastDataVersion || 'none'}, New version: ${currentDataVersion}`);

    // Perform full refresh - clear old data and insert new
    await fullRefreshPlayerData(adpData.players);

    // Store the new data version
    lastDataVersion = currentDataVersion;
    lastUpdateCheck = new Date();
    console.log('✅ ADP full refresh complete');
    return true;

  } catch (error) {
    console.error('❌ Error checking for ADP updates:', error);
    return false;
  }
}

async function fullRefreshPlayerData(newPlayers: DraftCasterADPData['players']): Promise<void> {
  // Clear existing players to avoid conflicts
  console.log('🗑️ Clearing existing player data for fresh import...');
  const db = await import('../db');
  const { players } = await import('@shared/schema');
  
  // Delete all existing players
  await db.db.delete(players);
  
  // Load players from CSV file to ensure we have all players
  const csvPlayers = loadPlayersFromLatestCSV();
  console.log(`📄 Loaded ${csvPlayers.length} players from CSV file`);
  
  // Merge API and CSV data to get comprehensive player list
  const mergedPlayers = mergePlayerData(newPlayers, csvPlayers);
  console.log(`🔀 Merged to ${mergedPlayers.length} total players (API + CSV)`);
  
  // Log if we found specific players like Darren Waller
  const wallerCheck = mergedPlayers.find(p => p.name.toLowerCase().includes('waller'));
  if (wallerCheck) {
    console.log(`✅ Found ${wallerCheck.name} - ${wallerCheck.position} - ${wallerCheck.team} - ADP: ${wallerCheck.adp}`);
  }

  // Batch insert all players
  const batchSize = 100;
  for (let i = 0; i < mergedPlayers.length; i += batchSize) {
    const batch = mergedPlayers.slice(i, i + batchSize);
    await storage.bulkUpdatePlayers(batch);
    console.log(`📝 Imported ${Math.min(i + batchSize, mergedPlayers.length)}/${mergedPlayers.length} players...`);
  }
  
  console.log(`✅ Successfully imported ${mergedPlayers.length} players with fresh ADP data`);
}

function calculateTier(adp: number): number {
  if (adp <= 12) return 1;
  if (adp <= 24) return 2;
  if (adp <= 36) return 3;
  if (adp <= 48) return 4;
  if (adp <= 60) return 5;
  if (adp <= 84) return 6;
  if (adp <= 108) return 7;
  if (adp <= 144) return 8;
  if (adp <= 180) return 9;
  return 10;
}

// Start automatic checking
export function startADPUpdateChecker(): void {
  // Initial check
  checkForADPUpdates();
  
  // Set up periodic checking
  setInterval(() => {
    checkForADPUpdates();
  }, ADP_UPDATE_INTERVAL);
  
  console.log('🔄 ADP update checker started (checking every hour)');
}