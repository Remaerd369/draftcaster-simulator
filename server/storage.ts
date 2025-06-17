import { players, drafts, draftRooms, type Player, type Draft, type DraftRoom, type InsertPlayer, type InsertDraft, type InsertDraftRoom, type DraftPick, type DraftTeam } from "@shared/schema";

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

export class MemStorage implements IStorage {
  private players: Map<number, Player>;
  private drafts: Map<number, Draft>;
  private draftRooms: Map<number, DraftRoom>;
  private currentPlayerId: number;
  private currentDraftId: number;
  private currentRoomId: number;

  constructor() {
    this.players = new Map();
    this.drafts = new Map();
    this.draftRooms = new Map();
    this.currentPlayerId = 1;
    this.currentDraftId = 1;
    this.currentRoomId = 1;
    
    this.initializeDefaultPlayers();
  }

  private initializeDefaultPlayers() {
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

    defaultPlayers.forEach(player => {
      const newPlayer: Player = {
        ...player,
        id: this.currentPlayerId++,
        tier: player.tier || 1,
        lastUpdated: new Date(),
      };
      this.players.set(newPlayer.id, newPlayer);
    });
  }

  async getAllPlayers(): Promise<Player[]> {
    return Array.from(this.players.values()).sort((a, b) => a.adp - b.adp);
  }

  async getPlayerById(id: number): Promise<Player | undefined> {
    return this.players.get(id);
  }

  async updatePlayer(id: number, data: Partial<InsertPlayer>): Promise<Player | undefined> {
    const player = this.players.get(id);
    if (!player) return undefined;

    const updatedPlayer: Player = {
      ...player,
      ...data,
      lastUpdated: new Date(),
    };
    this.players.set(id, updatedPlayer);
    return updatedPlayer;
  }

  async bulkUpdatePlayers(playersData: InsertPlayer[]): Promise<void> {
    this.players.clear();
    this.currentPlayerId = 1;
    
    playersData.forEach(playerData => {
      const player: Player = {
        ...playerData,
        id: this.currentPlayerId++,
        tier: playerData.tier || 1,
        lastUpdated: new Date(),
      };
      this.players.set(player.id, player);
    });
  }

  async createDraft(draft: InsertDraft): Promise<Draft> {
    const newDraft: Draft = {
      ...draft,
      id: this.currentDraftId++,
      status: draft.status || "active",
      strategies: Array.isArray(draft.strategies) ? draft.strategies as string[] : [],
      matchupStacks: Array.isArray(draft.matchupStacks) ? draft.matchupStacks as string[] : [],
      teamStacks: Array.isArray(draft.teamStacks) ? draft.teamStacks as string[] : [],
      picks: Array.isArray(draft.picks) ? draft.picks as DraftPick[] : [],
      grade: draft.grade || null,
      currentRound: draft.currentRound || 1,
      currentPick: draft.currentPick || 1,
      currentTeam: draft.currentTeam || 1,
      timeRemaining: draft.timeRemaining || 30,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.drafts.set(newDraft.id, newDraft);
    return newDraft;
  }

  async getDraftsByUserId(userId: string): Promise<Draft[]> {
    return Array.from(this.drafts.values())
      .filter(draft => draft.userId === userId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, 5); // Limit to 5 most recent
  }

  async updateDraft(id: number, data: Partial<InsertDraft>): Promise<Draft | undefined> {
    const draft = this.drafts.get(id);
    if (!draft) return undefined;

    const updatedDraft: Draft = {
      ...draft,
      ...data,
      strategies: data.strategies ? (Array.isArray(data.strategies) ? data.strategies as string[] : []) : draft.strategies,
      matchupStacks: data.matchupStacks ? (Array.isArray(data.matchupStacks) ? data.matchupStacks as string[] : []) : draft.matchupStacks,
      teamStacks: data.teamStacks ? (Array.isArray(data.teamStacks) ? data.teamStacks as string[] : []) : draft.teamStacks,
      picks: data.picks ? (Array.isArray(data.picks) ? data.picks as DraftPick[] : []) : draft.picks,
      updatedAt: new Date(),
    };
    this.drafts.set(id, updatedDraft);
    return updatedDraft;
  }

  async deleteDraft(id: number): Promise<boolean> {
    return this.drafts.delete(id);
  }

  async createDraftRoom(room: InsertDraftRoom): Promise<DraftRoom> {
    const newRoom: DraftRoom = {
      ...room,
      id: this.currentRoomId++,
      status: room.status || "waiting",
      currentRound: room.currentRound || 1,
      currentPick: room.currentPick || 1,
      currentTeam: room.currentTeam || 1,
      timeRemaining: room.timeRemaining || 30,
      picks: room.picks || [],
      teams: room.teams || [],
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.draftRooms.set(newRoom.id, newRoom);
    return newRoom;
  }

  async getDraftRoomByCode(roomCode: string): Promise<DraftRoom | undefined> {
    return Array.from(this.draftRooms.values()).find(room => room.roomCode === roomCode);
  }

  async getDraftRoomById(id: number): Promise<DraftRoom | undefined> {
    return this.draftRooms.get(id);
  }

  async updateDraftRoom(id: number, data: Partial<InsertDraftRoom>): Promise<DraftRoom | undefined> {
    const room = this.draftRooms.get(id);
    if (!room) return undefined;

    const updatedRoom: DraftRoom = {
      ...room,
      ...data,
      updatedAt: new Date(),
    };
    this.draftRooms.set(id, updatedRoom);
    return updatedRoom;
  }
}

export const storage = new MemStorage();
