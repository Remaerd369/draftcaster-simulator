import { Express, Request, Response } from "express";
import { storage } from "../storage";

export function registerPlayerRoutes(app: Express) {
  app.get("/api/players", async (req: Request, res: Response) => {
    try { 
      res.json(await storage.getAllPlayers()); 
    } catch (e) { 
      res.status(500).json({ message: "Failed to fetch players" }); 
    }
  });

  app.get("/api/players/:id", async (req: Request, res: Response) => {
    try {
      const player = await storage.getPlayerById(parseInt(req.params.id));
      if (player) {
        res.json(player);
      } else {
        res.status(404).json({ message: "Player not found" });
      }
    } catch (e) {
      res.status(500).json({ message: "Failed to fetch player" });
    }
  });

  app.put("/api/players/:id", async (req: Request, res: Response) => {
    try {
      const player = await storage.updatePlayer(parseInt(req.params.id), req.body);
      if (player) {
        res.json(player);
      } else {
        res.status(404).json({ message: "Player not found" });
      }
    } catch (e) {
      res.status(500).json({ message: "Failed to update player" });
    }
  });
}