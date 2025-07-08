import { storage } from "../storage";
import type { InsertPlayer } from "@shared/schema";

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

export async function checkForADPUpdates(): Promise<boolean> {
  try {
    console.log('🔄 Checking DraftCaster for ADP updates...');
    
    // Check if we've checked recently
    if (lastUpdateCheck && Date.now() - lastUpdateCheck.getTime() < ADP_UPDATE_INTERVAL) {
      console.log('⏭️ Skipping ADP check - checked recently');
      return false;
    }

    // Fetch latest ADP data from DraftCaster
    const response = await fetch('https://draftcaster.com/api/adp/latest', {
      headers: {
        'User-Agent': 'DraftCaster-Simulator/1.0',
        'Accept': 'application/json'
      }
    });

    if (!response.ok) {
      console.error('❌ Failed to fetch ADP data:', response.status);
      return false;
    }

    const adpData: DraftCasterADPData = await response.json();
    
    // Check if data is newer than our last update
    const currentPlayers = await storage.getAllPlayers();
    const ourLastUpdate = currentPlayers[0]?.updatedAt || new Date(0);
    const theirLastUpdate = new Date(adpData.lastUpdated);

    if (theirLastUpdate <= ourLastUpdate) {
      console.log('✅ ADP data is up to date');
      lastUpdateCheck = new Date();
      return false;
    }

    console.log(`📊 New ADP data available! Updating ${adpData.players.length} players...`);
    
    // Update our player database
    await updatePlayerADP(adpData.players);
    
    lastUpdateCheck = new Date();
    console.log('✅ ADP update complete');
    return true;

  } catch (error) {
    console.error('❌ Error checking for ADP updates:', error);
    return false;
  }
}

async function updatePlayerADP(newPlayers: DraftCasterADPData['players']): Promise<void> {
  const currentPlayers = await storage.getAllPlayers();
  const playerMap = new Map(currentPlayers.map(p => [p.name.toLowerCase(), p]));

  const updates: InsertPlayer[] = [];

  for (const newPlayer of newPlayers) {
    const existingPlayer = playerMap.get(newPlayer.name.toLowerCase());
    
    if (existingPlayer) {
      // Update existing player
      updates.push({
        id: existingPlayer.id,
        name: existingPlayer.name,
        position: newPlayer.position,
        team: newPlayer.team,
        adp: newPlayer.adp,
        tier: newPlayer.tier || calculateTier(newPlayer.adp),
        // Preserve other fields
        age: existingPlayer.age,
        byeWeek: existingPlayer.byeWeek,
        notes: existingPlayer.notes
      });
    } else {
      // Add new player
      const maxId = Math.max(...currentPlayers.map(p => p.id), 0);
      updates.push({
        id: maxId + 1,
        name: newPlayer.name,
        position: newPlayer.position,
        team: newPlayer.team,
        adp: newPlayer.adp,
        tier: newPlayer.tier || calculateTier(newPlayer.adp),
        age: 0, // Default values for new players
        byeWeek: 0,
        notes: ''
      });
    }
  }

  if (updates.length > 0) {
    await storage.bulkUpdatePlayers(updates);
    console.log(`📝 Updated ${updates.length} player ADPs`);
  }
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