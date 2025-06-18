import { players, drafts, draftRooms, type Player, type Draft, type DraftRoom, type InsertPlayer, type InsertDraft, type InsertDraftRoom, type DraftPick, type DraftTeam } from "@shared/schema";
import { db } from "./db";
import { eq } from "drizzle-orm";

export interface IStorage {
  // Players
  getAllPlayers(): Promise<Player[]>;
  getPlayerById(id: number): Promise<Player | undefined>;
  updatePlayer(id: number, data: Partial<InsertPlayer>): Promise<Player | undefined>;
  bulkUpdatePlayers(players: InsertPlayer[]): Promise<void>;
  
  // Drafts
  createDraft(draft: InsertDraft): Promise<Draft>;
  getDraftsByUserId(userId: string): Promise<Draft[]>;
  updateDraft(id: number, data: Partial<InsertDraft>): Promise<Draft | undefined>;
  deleteDraft(id: number): Promise<boolean>;
  
  // Draft Rooms
  createDraftRoom(room: InsertDraftRoom): Promise<DraftRoom>;
  getDraftRoomByCode(roomCode: string): Promise<DraftRoom | undefined>;
  updateDraftRoom(id: number, data: Partial<InsertDraftRoom>): Promise<DraftRoom | undefined>;
  getDraftRoomById(id: number): Promise<DraftRoom | undefined>;
}

export class DatabaseStorage implements IStorage {
  constructor() {
    this.initializeDefaultPlayers();
  }

  private async initializeDefaultPlayers() {
    const defaultPlayers: InsertPlayer[] = [
      { name: "Christian McCaffrey", position: "RB", team: "SF", adp: 1.2, tier: 1 },
      { name: "Tyreek Hill", position: "WR", team: "MIA", adp: 1.8, tier: 1 },
      { name: "Josh Allen", position: "QB", team: "BUF", adp: 2.1, tier: 1 },
      { name: "Cooper Kupp", position: "WR", team: "LAR", adp: 2.3, tier: 1 },
      { name: "Jonathan Taylor", position: "RB", team: "IND", adp: 2.5, tier: 1 },
      { name: "Davante Adams", position: "WR", team: "LV", adp: 2.7, tier: 1 },
      { name: "Derrick Henry", position: "RB", team: "TEN", adp: 2.9, tier: 1 },
      { name: "Stefon Diggs", position: "WR", team: "BUF", adp: 3.1, tier: 1 },
      { name: "Austin Ekeler", position: "RB", team: "LAC", adp: 3.3, tier: 1 },
      { name: "Travis Kelce", position: "TE", team: "KC", adp: 3.5, tier: 1 },
      { name: "Patrick Mahomes", position: "QB", team: "KC", adp: 3.7, tier: 1 },
      { name: "DeAndre Hopkins", position: "WR", team: "ARI", adp: 3.9, tier: 1 },
      { name: "Saquon Barkley", position: "RB", team: "NYG", adp: 4.1, tier: 1 },
      { name: "Xavier Worthy", position: "WR", team: "KC", adp: 4.2, tier: 2 },
      { name: "Isiah Pacheco", position: "RB", team: "KC", adp: 4.5, tier: 2 },
      { name: "James Cook", position: "RB", team: "BUF", adp: 4.7, tier: 2 },
      { name: "Dalton Kincaid", position: "TE", team: "BUF", adp: 4.9, tier: 2 },
      { name: "Tua Tagovailoa", position: "QB", team: "MIA", adp: 5.1, tier: 2 },
      { name: "De'Von Achane", position: "RB", team: "MIA", adp: 5.3, tier: 2 },
      { name: "Mike Gesicki", position: "TE", team: "MIA", adp: 5.5, tier: 2 },
    ];

    try {
      // Check if players already exist
      const existingPlayers = await db.select().from(players).limit(1);
      if (existingPlayers.length === 0) {
        // Insert default players if none exist
        await db.insert(players).values(defaultPlayers);
      }
    } catch (error) {
      console.error('Error initializing default players:', error);
    }
  }

  async getAllPlayers(): Promise<Player[]> {
    const result = await db.select().from(players).orderBy(players.adp);
    return result;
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
    // Clear existing players and insert new ones
    await db.delete(players);
    await db.insert(players).values(playersData);
  }

  async createDraft(draft: InsertDraft): Promise<Draft> {
    const draftData = {
      userId: draft.userId,
      draftPosition: draft.draftPosition,
      status: draft.status || "active",
      strategies: draft.strategies || [],
      matchupStacks: draft.matchupStacks || [],
      teamStacks: draft.teamStacks || [],
      picks: draft.picks || [],
      grade: draft.grade || null,
      currentRound: draft.currentRound || 1,
      currentPick: draft.currentPick || 1,
      currentTeam: draft.currentTeam || 1,
      timeRemaining: draft.timeRemaining || 30
    };
    
    const [newDraft] = await db.insert(drafts).values(draftData).returning();
    return newDraft;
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
    const [newRoom] = await db.insert(draftRooms).values({
      ...room,
      picks: room.picks || [],
      teams: room.teams || []
    }).returning();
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
}

export const storage = new DatabaseStorage();
