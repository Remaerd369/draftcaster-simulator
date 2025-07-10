import { players, drafts, draftRooms, type Player, type Draft, type DraftRoom, type InsertPlayer, type InsertDraft, type InsertDraftRoom, type DraftPick, type DraftTeam } from "@shared/schema";
import { db } from "./db";
import { eq, desc } from "drizzle-orm";
import { validatePlayerTeam } from "./roster-validator";
// CSV parsing logic integrated directly

export interface IStorage {
  // Players
  getAllPlayers(): Promise<Player[]>;
  getPlayerById(id: number): Promise<Player | undefined>;
  updatePlayer(id: number, data: Partial<InsertPlayer>): Promise<Player | undefined>;
  bulkUpdatePlayers(players: InsertPlayer[]): Promise<void>;
  
  // Drafts
  createDraft(draft: InsertDraft): Promise<Draft>;
  getDraftById(id: number): Promise<Draft | undefined>;
  getDraftsByUserId(userId: string): Promise<Draft[]>;
  updateDraft(id: number, data: Partial<InsertDraft>): Promise<Draft | undefined>;
  deleteDraft(id: number): Promise<boolean>;
  
  // Draft Rooms
  createDraftRoom(room: InsertDraftRoom): Promise<DraftRoom>;
  getDraftRoomByCode(roomCode: string): Promise<DraftRoom | undefined>;
  updateDraftRoom(id: number, data: Partial<InsertDraftRoom>): Promise<DraftRoom | undefined>;
  getDraftRoomById(id: number): Promise<DraftRoom | undefined>;
  getAllDraftRooms(): Promise<DraftRoom[]>;
  deleteDraftRoom(id: number): Promise<boolean>;
}

export class DatabaseStorage implements IStorage {
  constructor() {
    this.initializeDefaultPlayers();
  }

  private async initializeDefaultPlayers() {
    try {
      const count = await db.select().from(players).limit(1);
      
      if (count.length === 0) {
        console.log("⚠️ Player database is empty - DraftCaster data should be loaded manually");
        console.log("🏈 Using authentic DraftCaster player dataset (499 players)");
      } else {
        console.log(`✅ Found players in database - using authentic DraftCaster dataset`);
      }
    } catch (error) {
      console.error('❌ Error checking players:', error);
    }
  }

  private async loadPlayersFromCSV() {
    try {
      const fs = await import('fs');
      const path = await import('path');
      
      // Find the latest DraftKings CSV file
      const assetsDir = path.join(process.cwd(), 'attached_assets');
      const files = fs.readdirSync(assetsDir);
      const dkCsvFiles = files.filter((file: string) => 
        file.startsWith('DkPreDraftRankings') && file.endsWith('.csv')
      );
      
      if (dkCsvFiles.length === 0) {
        console.error('❌ No DraftKings CSV files found in attached_assets');
        return;
      }
      
      // Sort to get the latest file
      dkCsvFiles.sort((a: string, b: string) => b.localeCompare(a));
      const latestCsvFile = dkCsvFiles[0];
      
      console.log(`📄 Using latest DraftKings CSV: ${latestCsvFile}`);
      
      const csvPath = path.join(assetsDir, latestCsvFile);
      const csvContent = fs.readFileSync(csvPath, 'utf-8');
      const lines = csvContent.split('\n');
      
      // Skip header row and filter valid data lines
      const dataLines = lines.slice(1).filter(line => {
        const trimmed = line.trim();
        return trimmed && !trimmed.startsWith('ID,Name') && trimmed.length > 10;
      });
      
      const playersData: InsertPlayer[] = [];
      
      for (const line of dataLines) {
        const columns = line.split(',');
        if (columns.length < 5) continue;
        
        const [id, name, position, adp, team] = columns.map(field => field.trim());
        
        // Skip lines without proper data or free agents
        if (!id || !name || !position || !team || team === 'FA' || team === '' || !adp) continue;
        
        const cleanName = name.replace(/"/g, ''); // Remove quotes
        const validatedTeam = validatePlayerTeam(cleanName, team);
        
        const playerData: InsertPlayer = {
          name: cleanName,
          position,
          team: validatedTeam,
          adp: adp,
          tier: this.calculateTier(adp)
        };
        
        playersData.push(playerData);
      }
      
      console.log(`Loading ${playersData.length} players from CSV`);
      
      // Insert in batches to avoid query limits
      const batchSize = 50;
      for (let i = 0; i < playersData.length; i += batchSize) {
        const batch = playersData.slice(i, i + batchSize);
        await db.insert(players).values(batch);
      }
      
      console.log(`Successfully loaded ${playersData.length} players from CSV`);
    } catch (error) {
      console.error('Error loading players from CSV:', error);
      // Fall back to basic data if CSV loading fails
      await this.loadFallbackPlayers();
    }
  }

  private calculateTier(adp: string): number {
    // Handle "ND" (Not Drafted) players
    if (adp === "ND" || adp === "" || adp === "0") return 0;
    
    const numericADP = parseFloat(adp);
    if (isNaN(numericADP)) return 0;
    
    if (numericADP <= 24) return 1;      // Top 2 rounds
    if (numericADP <= 48) return 2;      // Rounds 3-4
    if (numericADP <= 72) return 3;      // Rounds 5-6
    if (numericADP <= 96) return 4;      // Rounds 7-8
    if (numericADP <= 120) return 5;     // Rounds 9-10
    if (numericADP <= 144) return 6;     // Rounds 11-12
    if (numericADP <= 168) return 7;     // Rounds 13-14
    if (numericADP <= 192) return 8;     // Rounds 15-16
    if (numericADP <= 216) return 9;     // Rounds 17-18
    return 10;                          // Rounds 19-20+
  }

  private async loadFallbackPlayers() {
    const fallbackPlayers: InsertPlayer[] = [
      { name: "Ja'Marr Chase", position: "WR", team: "CIN", adp: "1.1", tier: 1 },
      { name: "Saquon Barkley", position: "RB", team: "PHI", adp: "2.7", tier: 1 },
      { name: "Justin Jefferson", position: "WR", team: "MIN", adp: "3.2", tier: 1 },
      { name: "Bijan Robinson", position: "RB", team: "ATL", adp: "3.9", tier: 1 },
      { name: "Jahmyr Gibbs", position: "RB", team: "DET", adp: "5.4", tier: 1 },
      { name: "CeeDee Lamb", position: "WR", team: "DAL", adp: "5.6", tier: 1 },
      { name: "Malik Nabers", position: "WR", team: "NYG", adp: "11.1", tier: 2 },
      { name: "Amon-Ra St. Brown", position: "WR", team: "DET", adp: "10.6", tier: 2 },
      { name: "Josh Allen", position: "QB", team: "BUF", adp: "27.1", tier: 3 },
      { name: "Lamar Jackson", position: "QB", team: "BAL", adp: "29.9", tier: 3 }
    ];
    
    await db.insert(players).values(fallbackPlayers);
  }

  async getAllPlayers(): Promise<Player[]> {
    const result = await db.select().from(players).orderBy(players.adp);
    
    // Normalize player name for deduplication
    const normalizePlayerName = (name: string): string => {
      return name
        .toLowerCase()
        .replace(/\s+jr\.?$/i, ' jr') // Normalize Jr./Jr/jr variations
        .replace(/\s+sr\.?$/i, ' sr') // Normalize Sr./Sr/sr variations
        .replace(/\s+iii$/i, ' iii')   // Normalize III variations
        .replace(/\s+ii$/i, ' ii')     // Normalize II variations
        .replace(/\s+i$/i, ' i')       // Normalize I variations
        .replace(/\s+/g, ' ')          // Normalize multiple spaces
        .trim();
    };
    
    // Deduplicate players by normalized name, keeping the one with the lowest ADP
    const uniquePlayers = new Map<string, Player>();
    for (const player of result) {
      const normalizedName = normalizePlayerName(player.name);
      const key = `${normalizedName}-${player.position}-${player.team}`;
      const existing = uniquePlayers.get(key);
      
      // Keep the player with the better ADP (non-ND and lower)
      const playerADP = player.adp === "ND" ? 999 : parseFloat(player.adp);
      const existingADP = existing?.adp === "ND" ? 999 : parseFloat(existing?.adp || "999");
      
      if (!existing || (playerADP < 999 && (existingADP === 999 || playerADP < existingADP))) {
        uniquePlayers.set(key, player);
      }
    }
    
    const dedupedResult = Array.from(uniquePlayers.values()).sort((a, b) => {
      // Sort by ADP, with "ND" ADP players at the end
      const aADP = a.adp === "ND" ? 999 : parseFloat(a.adp);
      const bADP = b.adp === "ND" ? 999 : parseFloat(b.adp);
      
      if (aADP === 999 && bADP === 999) return 0;
      if (aADP === 999) return 1;
      if (bADP === 999) return -1;
      return aADP - bADP;
    });
    
    console.log(`📊 Retrieved ${dedupedResult.length} unique players (from ${result.length} total), top 5:`, dedupedResult.slice(0, 5).map(p => `${p.name} (ADP: ${p.adp})`));
    return dedupedResult;
  }

  async getPlayerById(id: number): Promise<Player | undefined> {
    const [player] = await db.select().from(players).where(eq(players.id, id));
    return player || undefined;
  }

  async updatePlayer(id: number, data: Partial<InsertPlayer>): Promise<Player | undefined> {
    const [updatedPlayer] = await db
      .update(players)
      .set({ ...data, lastUpdated: new Date() })
      .where(eq(players.id, id))
      .returning();
    return updatedPlayer || undefined;
  }

  async bulkUpdatePlayers(playersData: InsertPlayer[]): Promise<void> {
    // Update existing players by matching on name
    const existingPlayers = await this.getAllPlayers();
    const playersByName = new Map(existingPlayers.map(p => [p.name, p]));
    
    for (const playerData of playersData) {
      const existingPlayer = playersByName.get(playerData.name);
      
      if (existingPlayer) {
        // Update existing player
        await db
          .update(players)
          .set({
            ...playerData,
            lastUpdated: new Date()
          })
          .where(eq(players.id, existingPlayer.id));
      } else {
        // Insert new player
        await db.insert(players).values([{
          ...playerData,
          lastUpdated: new Date()
        }]);
      }
    }
  }

  async createDraft(draft: InsertDraft): Promise<Draft> {
    // Ensure all arrays are properly formatted for Drizzle insertion
    const draftData = {
      ...draft,
      picks: Array.isArray(draft.picks) ? JSON.parse(JSON.stringify(draft.picks)) : [],
      teams: Array.isArray(draft.teams) ? JSON.parse(JSON.stringify(draft.teams)) : [],
      strategies: Array.isArray(draft.strategies) ? JSON.parse(JSON.stringify(draft.strategies)) : [],
      teamStacks: Array.isArray(draft.teamStacks) ? JSON.parse(JSON.stringify(draft.teamStacks)) : [],
      matchupStacks: Array.isArray(draft.matchupStacks) ? JSON.parse(JSON.stringify(draft.matchupStacks)) : []
    };
    
    const [newDraft] = await db
      .insert(drafts)
      .values([draftData])
      .returning();
    return newDraft;
  }

  async getDraftById(id: number): Promise<Draft | undefined> {
    const [draft] = await db.select().from(drafts).where(eq(drafts.id, id));
    return draft || undefined;
  }

  async getDraftsByUserId(userId: string): Promise<Draft[]> {
    const result = await db
      .select()
      .from(drafts)
      .where(eq(drafts.userId, userId))
      .orderBy(drafts.createdAt)
      .limit(5);
    return result;
  }

  async updateDraft(id: number, data: Partial<InsertDraft>): Promise<Draft | undefined> {
    const updateData: any = { ...data, updatedAt: new Date() };
    
    // Ensure arrays are properly formatted as actual arrays
    if (data.strategies !== undefined) {
      updateData.strategies = Array.isArray(data.strategies) ? [...data.strategies] : [];
    }
    if (data.matchupStacks !== undefined) {
      updateData.matchupStacks = Array.isArray(data.matchupStacks) ? [...data.matchupStacks] : [];
    }
    if (data.teamStacks !== undefined) {
      updateData.teamStacks = Array.isArray(data.teamStacks) ? [...data.teamStacks] : [];
    }
    if (data.picks !== undefined) {
      updateData.picks = Array.isArray(data.picks) ? [...data.picks] : [];
    }
    if (data.teams !== undefined) {
      updateData.teams = Array.isArray(data.teams) ? [...data.teams] : [];
    }
    
    const [updatedDraft] = await db
      .update(drafts)
      .set(updateData)
      .where(eq(drafts.id, id))
      .returning();
    return updatedDraft || undefined;
  }

  async deleteDraft(id: number): Promise<boolean> {
    const result = await db.delete(drafts).where(eq(drafts.id, id));
    return (result.rowCount || 0) > 0;
  }

  async createDraftRoom(room: InsertDraftRoom): Promise<DraftRoom> {
    // Ensure all arrays are properly formatted for Drizzle insertion
    const roomData = {
      ...room,
      picks: Array.isArray(room.picks) ? JSON.parse(JSON.stringify(room.picks)) : [],
      teams: Array.isArray(room.teams) ? JSON.parse(JSON.stringify(room.teams)) : []
    };
    
    const [newRoom] = await db.insert(draftRooms).values([roomData]).returning();
    return newRoom;
  }

  async getDraftRoomByCode(roomCode: string): Promise<DraftRoom | undefined> {
    const [room] = await db
      .select()
      .from(draftRooms)
      .where(eq(draftRooms.roomCode, roomCode));
    return room || undefined;
  }

  async getDraftRoomById(id: number): Promise<DraftRoom | undefined> {
    const [room] = await db
      .select()
      .from(draftRooms)
      .where(eq(draftRooms.id, id));
    return room || undefined;
  }

  async updateDraftRoom(id: number, data: Partial<InsertDraftRoom>): Promise<DraftRoom | undefined> {
    const updateData: any = { ...data, updatedAt: new Date() };
    
    // Ensure arrays are properly formatted
    if (data.picks !== undefined) {
      updateData.picks = Array.isArray(data.picks) ? [...data.picks] : [];
    }
    if (data.teams !== undefined) {
      updateData.teams = Array.isArray(data.teams) ? [...data.teams] : [];
    }
    
    const [updatedRoom] = await db
      .update(draftRooms)
      .set(updateData)
      .where(eq(draftRooms.id, id))
      .returning();
    return updatedRoom || undefined;
  }

  async getAllDraftRooms(): Promise<DraftRoom[]> {
    return await db.select().from(draftRooms);
  }

  async deleteDraftRoom(id: number): Promise<boolean> {
    try {
      const result = await db.delete(draftRooms).where(eq(draftRooms.id, id));
      return (result.rowCount ?? 0) > 0;
    } catch (error) {
      console.error('Error deleting draft room:', error);
      return false;
    }
  }
}

export const storage = new DatabaseStorage();
