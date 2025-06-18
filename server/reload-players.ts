import { db } from "./db";
import { players } from "@shared/schema";
import { ADPParser } from "./adp-parser";
import path from 'path';

async function reloadPlayers() {
  try {
    console.log('Reloading players from authentic DraftKings ADP data...');
    
    // Clear existing players
    await db.delete(players);
    
    // Parse the CSV data
    const csvPath = path.join(process.cwd(), 'attached_assets', 'DkPreDraftRankings (3)_1750204631865.csv');
    const playersData = ADPParser.parseDraftKingsCSV(csvPath);
    
    console.log(`Found ${playersData.length} players in CSV`);
    
    // Insert in batches
    const batchSize = 50;
    for (let i = 0; i < playersData.length; i += batchSize) {
      const batch = playersData.slice(i, i + batchSize);
      await db.insert(players).values(batch);
      console.log(`Inserted batch ${Math.floor(i/batchSize) + 1}/${Math.ceil(playersData.length/batchSize)}`);
    }
    
    console.log(`Successfully reloaded ${playersData.length} players with authentic team assignments`);
    
    // Verify the data
    const allPlayers = await db.select().from(players).limit(10);
    console.log('Sample players:', allPlayers.map(p => `${p.name} (${p.position}, ${p.team})`));
    
  } catch (error) {
    console.error('Error reloading players:', error);
  }
}

reloadPlayers();