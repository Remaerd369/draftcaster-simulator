import type { Express, Request, Response } from "express";
import { storage } from "../storage";
import { insertDraftSchema, insertPlayerSchema, type DraftPick, type DraftTeam } from "@shared/schema";
import { makeStrategicPick, assignTeamStrategy } from "../lib/aiDraftStrategies";
import { z } from "zod";

const NUM_TEAMS = 12;
const NUM_ROUNDS = 20;
const TOTAL_PICKS = NUM_TEAMS * NUM_ROUNDS;

// Core utility functions
export function getSnakeTeamIndex(pickNumber: number, teams = 12): number {
  const round = Math.floor((pickNumber - 1) / teams);
  const posInRound = (pickNumber - 1) % teams;
  return round % 2 === 0
    ? posInRound + 1        // left to right
    : teams - posInRound;   // right to left
}

export function registerCoreRoutes(app: Express) {
  // Get all players
  app.get("/api/players", async (req: Request, res: Response) => {
    try {
      const players = await storage.getAllPlayers();
      console.log(`📊 Retrieved ${players.length} unique players (from ${players.length} total), top 5: [
  "${players[0]?.name} (ADP: ${players[0]?.adp})",
  '${players[1]?.name} (ADP: ${players[1]?.adp})',
  '${players[2]?.name} (ADP: ${players[2]?.adp})',
  '${players[3]?.name} (ADP: ${players[3]?.adp})',
  '${players[4]?.name} (ADP: ${players[4]?.adp})'
]`);
      res.json(players);
    } catch (error) {
      console.error("Error fetching players:", error);
      res.status(500).json({ error: "Failed to fetch players" });
    }
  });

  // Get single player
  app.get("/api/players/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const player = await storage.getPlayerById(id);
      if (!player) {
        return res.status(404).json({ error: "Player not found" });
      }
      res.json(player);
    } catch (error) {
      console.error("Error fetching player:", error);
      res.status(500).json({ error: "Failed to fetch player" });
    }
  });

  // Update player
  app.put("/api/players/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const validatedData = insertPlayerSchema.parse(req.body);
      const player = await storage.updatePlayer(id, validatedData);
      if (!player) {
        return res.status(404).json({ error: "Player not found" });
      }
      res.json(player);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: "Invalid player data", details: error.errors });
      }
      console.error("Error updating player:", error);
      res.status(500).json({ error: "Failed to update player" });
    }
  });
}