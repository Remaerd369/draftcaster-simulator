import fs from 'fs';
import path from 'path';
import type { InsertPlayer } from '@shared/schema';

export class ADPParser {
  static parseDraftKingsCSV(csvPath: string): InsertPlayer[] {
    if (!fs.existsSync(csvPath)) {
      throw new Error(`CSV file not found: ${csvPath}`);
    }

    const csvContent = fs.readFileSync(csvPath, 'utf-8');
    const lines = csvContent.split('\n').slice(1); // Skip header row

    const playersData: InsertPlayer[] = [];
    
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line || line.includes('Instructions')) continue;

      // Parse CSV format: ID,Name,Position,ADP,Team,,Instructions
      const columns = this.parseCSVLine(line);
      
      if (columns.length < 5) continue;

      const playerId = columns[0]?.trim();
      const playerName = columns[1]?.trim();
      const position = columns[2]?.trim();
      const adpValue = parseFloat(columns[3]) || 0;
      const team = columns[4]?.trim();

      // Validate required fields
      if (!playerName || !position || !team || !playerId) continue;
      if (playerName.toLowerCase().includes('instruction')) continue;

      const playerData: InsertPlayer = {
        name: playerName,
        position: position,
        team: team,
        adp: adpValue,
        tier: this.calculateTier(adpValue)
      };

      playersData.push(playerData);
    }

    return playersData;
  }

  private static parseCSVLine(line: string): string[] {
    const columns: string[] = [];
    let currentColumn = '';
    let inQuotes = false;
    
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      
      if (char === '"') {
        inQuotes = !inQuotes;
      } else if (char === ',' && !inQuotes) {
        columns.push(currentColumn.trim());
        currentColumn = '';
      } else {
        currentColumn += char;
      }
    }
    
    // Add the last column
    columns.push(currentColumn.trim());
    
    return columns;
  }

  private static calculateTier(adp: number): number {
    // Undrafted players (ADP 0) get tier 0
    if (adp === 0) return 0;      // Waiver wire/undrafted
    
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
}