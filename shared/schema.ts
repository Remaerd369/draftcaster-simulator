import { pgTable, text, serial, integer, boolean, timestamp, jsonb, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const players = pgTable("players", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  position: text("position").notNull(),
  team: text("team").notNull(),
  adp: text("adp").notNull(), // Can be numeric value or "ND" for Not Drafted
  tier: integer("tier").notNull().default(1),
  lastUpdated: timestamp("last_updated").notNull().defaultNow(),
});

export const drafts = pgTable("drafts", {
  id: serial("id").primaryKey(),
  sessionId: text("session_id").notNull(),
  userId: text("user_id").notNull(),
  draftPosition: integer("draft_position").notNull(),
  strategies: jsonb("strategies").$type<string[]>().notNull().default([]),
  matchupStacks: jsonb("matchup_stacks").$type<string[]>().notNull().default([]),
  teamStacks: jsonb("team_stacks").$type<string[]>().notNull().default([]),
  picks: jsonb("picks").$type<DraftPick[]>().notNull().default([]),
  teams: jsonb("teams").$type<DraftTeam[]>().notNull().default([]),
  grade: text("grade"),
  status: text("status").notNull().default("active"), // active, completed, paused
  isGuided: boolean("is_guided").notNull().default(false), // Track if draft used DraftCaster guidance
  draftcasterToken: text("draftcaster_token"), // Store token if used
  currentRound: integer("current_round").notNull().default(1),
  currentPick: integer("current_pick").notNull().default(1),
  currentTeam: integer("current_team").notNull().default(1),
  timeRemaining: integer("time_remaining").notNull().default(30),
  completedAt: timestamp("completed_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const draftRooms = pgTable("draft_rooms", {
  id: serial("id").primaryKey(),
  roomCode: text("room_code").notNull().unique(),
  userId: text("user_id"), // Track which user created this draft
  draftPosition: integer("draft_position").notNull().default(1),
  status: text("status").notNull().default("waiting"), // waiting, active, completed
  currentRound: integer("current_round").notNull().default(1),
  currentPick: integer("current_pick").notNull().default(1),
  currentTeam: integer("current_team").notNull().default(1),
  timeRemaining: integer("time_remaining").notNull().default(30),
  totalPicks: integer("total_picks").notNull().default(0), // Track actual picks made
  picks: jsonb("picks").$type<DraftPick[]>().notNull().default([]),
  teams: jsonb("teams").$type<DraftTeam[]>().notNull().default([]),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export type DraftPick = {
  round: number;
  pick: number;
  team: number;
  playerId: number;
  playerName: string;
  position: string;
  playerTeam: string;
  timestamp: string;
};

export type DraftTeam = {
  id: number;
  name: string;
  isUser: boolean;
  userId?: string;
  picks: DraftPick[];
  strategy?: string;
  draftPosition?: number;
};

export type StrategyFilter = {
  type: 'strategy' | 'matchup' | 'teamStack';
  value: string;
  label: string;
};

export type Player = typeof players.$inferSelect;
export type Draft = typeof drafts.$inferSelect;
export type DraftRoom = typeof draftRooms.$inferSelect;

export const insertPlayerSchema = createInsertSchema(players).omit({
  id: true,
  lastUpdated: true,
});

export const insertDraftSchema = createInsertSchema(drafts).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertDraftRoomSchema = createInsertSchema(draftRooms).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertPlayer = z.infer<typeof insertPlayerSchema>;
export type InsertDraft = z.infer<typeof insertDraftSchema>;
export type InsertDraftRoom = z.infer<typeof insertDraftRoomSchema>;
