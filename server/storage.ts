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
      // Always reload fresh DraftKings data on startup
      const existingPlayers = await db.select().from(players).limit(1);
      if (existingPlayers.length > 0) {
        console.log('🗑️ Clearing existing players to reload fresh DraftKings data');
        await db.delete(players);
      }
      
      // Load authentic DraftKings ADP data from CSV
      await this.loadPlayersFromCSV();
    } catch (error) {
      console.error('Error initializing players:', error);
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
          adp: parseFloat(adp) || 999,
          tier: this.calculateTier(parseFloat(adp) || 999)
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

  private calculateTier(adp: number): number {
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

  private async loadFallbackPlayers() {
    const fallbackPlayers: InsertPlayer[] = [
      { name: "Ja'Marr Chase", position: "WR", team: "CIN", adp: 1.1, tier: 1 },
      { name: "Saquon Barkley", position: "RB", team: "PHI", adp: 2.7, tier: 1 },
      { name: "Justin Jefferson", position: "WR", team: "MIN", adp: 3.2, tier: 1 },
      { name: "Bijan Robinson", position: "RB", team: "ATL", adp: 3.9, tier: 1 },
      { name: "Jahmyr Gibbs", position: "RB", team: "DET", adp: 5.4, tier: 1 },
      { name: "CeeDee Lamb", position: "WR", team: "DAL", adp: 5.6, tier: 1 },
      { name: "Malik Nabers", position: "WR", team: "NYG", adp: 11.1, tier: 2 },
      { name: "Amon-Ra St. Brown", position: "WR", team: "DET", adp: 10.6, tier: 2 },
      { name: "Josh Allen", position: "QB", team: "BUF", adp: 27.1, tier: 3 },
      { name: "Lamar Jackson", position: "QB", team: "BAL", adp: 29.9, tier: 3 }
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
      
      // Keep the player with the better ADP (non-zero and lower)
      if (!existing || (player.adp > 0 && (existing.adp === 0 || player.adp < existing.adp))) {
        uniquePlayers.set(key, player);
      }
    }
    
    const dedupedResult = Array.from(uniquePlayers.values()).sort((a, b) => {
      // Sort by ADP, with 0 ADP players at the end
      if (a.adp === 0 && b.adp === 0) return 0;
      if (a.adp === 0) return 1;
      if (b.adp === 0) return -1;
      return a.adp - b.adp;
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
        await db.insert(players).values({
          ...playerData,
          lastUpdated: new Date()
        });
      }
    }
  }

  async createDraft(draft: InsertDraft): Promise<Draft> {
    const [newDraft] = await db
      .insert(drafts)
      .values({
        sessionId: draft.sessionId,
        userId: draft.userId,
        draftPosition: draft.draftPosition,
        status: draft.status || "active",
        picks: draft.picks || [],
        teams: draft.teams || [],
        strategies: draft.strategies || [],
        teamStacks: draft.teamStacks || [],
        matchupStacks: draft.matchupStacks || [],
        currentPick: draft.currentPick || 1,
        currentRound: draft.currentRound || 1,
        currentTeam: draft.currentTeam || 1,
        timeRemaining: draft.timeRemaining || 30,
        grade: draft.grade,
        completedAt: draft.completedAt
      })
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
    
    // Ensure arrays are properly formatted
    if (data.strategies) updateData.strategies = Array.isArray(data.strategies) ? data.strategies : [];
    if (data.matchupStacks) updateData.matchupStacks = Array.isArray(data.matchupStacks) ? data.matchupStacks : [];
    if (data.teamStacks) updateData.teamStacks = Array.isArray(data.teamStacks) ? data.teamStacks : [];
    if (data.picks) updateData.picks = Array.isArray(data.picks) ? data.picks : [];
    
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
    const [newRoom] = await db.insert(draftRooms).values(room).returning();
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
    const [updatedRoom] = await db
      .update(draftRooms)
      .set({ ...data, updatedAt: new Date() })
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
