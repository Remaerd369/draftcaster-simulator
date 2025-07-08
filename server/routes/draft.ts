import { Express, Request, Response } from "express";
import { storage } from "../storage";
import { generateRoomCode } from "../lib/utils";
import { assignTeamStrategy } from "../lib/aiDraftStrategies";
import { nanoid } from "nanoid";

export function registerDraftRoutes(app: Express) {
  // Get completed drafts
  app.get("/api/drafts/completed", async (req: Request, res: Response) => {
    try {
      const userId = req.query.userId as string || "user";
      const drafts = await storage.getDraftsByUserId(userId);
      
      const completedDrafts = drafts
        .filter(draft => draft.status === 'completed' && draft.userPicks && draft.userPicks.length >= 10)
        .sort((a, b) => new Date(b.completedAt || 0).getTime() - new Date(a.completedAt || 0).getTime())
        .map(draft => ({
          id: draft.id,
          sessionId: draft.sessionId,
          grade: draft.grade || "N/A",
          completedAt: draft.completedAt,
          draftPosition: draft.draftPosition,
          totalPicks: draft.userPicks?.length || 0,
          userPicks: draft.userPicks || []
        }));
      
      res.json(completedDrafts);
    } catch (error) {
      console.error('Error fetching completed drafts:', error);
      res.status(500).json({ error: 'Failed to fetch completed drafts' });
    }
  });

  // Start a new draft
  app.post("/api/draft/start", async (req: Request, res: Response) => {
    try {
      const { username = "DraftMaster", draftPosition = 1, setupOptions = {} } = req.body;
      const roomCode = generateRoomCode();
      const userId = req.query.userId as string || nanoid(8);
      
      // Create teams with strategic AI
      const teams = Array.from({ length: 12 }, (_, i) => {
        const teamNumber = i + 1;
        const isUserTeam = i === draftPosition - 1;
        
        return {
          id: teamNumber,
          name: isUserTeam ? username : `Team ${teamNumber}`,
          isUser: isUserTeam,
          userId: isUserTeam ? userId : undefined,
          picks: [],
          draftPosition: teamNumber,
          strategy: isUserTeam ? undefined : assignTeamStrategy(teamNumber, teamNumber)
        };
      });

      // Create draft room
      const room = await storage.createDraftRoom({
        roomCode,
        userId,
        username,
        draftPosition,
        teams,
        currentPick: 1,
        currentTeam: 1,
        status: 'active',
        picks: [],
        timeRemaining: 30,
        setupOptions
      });

      const players = await storage.getAllPlayers();

      res.json({
        sessionId: room.roomCode,
        teams,
        playerPool: players,
        currentPick: 1,
        userTeamIndex: draftPosition - 1,
        status: 'active',
        currentTeam: 1,
        timeRemaining: 30
      });
    } catch (error) {
      console.error('Start draft error:', error);
      res.status(500).json({ error: 'Failed to start draft' });
    }
  });

  // Get draft room
  app.get("/api/draft/rooms/:roomCode", async (req: Request, res: Response) => {
    try {
      const room = await storage.getDraftRoomByCode(req.params.roomCode);
      if (!room) {
        return res.status(404).json({ error: 'Draft room not found' });
      }
      res.json(room);
    } catch (error) {
      console.error('Get room error:', error);
      res.status(500).json({ error: 'Failed to get draft room' });
    }
  });

  // Exit draft
  app.post("/api/draft/exit", async (req: Request, res: Response) => {
    try {
      const { sessionId } = req.body;
      
      if (!sessionId) {
        return res.status(400).json({ error: 'Session ID required' });
      }

      const room = await storage.getDraftRoomByCode(sessionId);
      if (!room) {
        return res.status(404).json({ error: 'Draft room not found' });
      }

      const deleted = await storage.deleteDraftRoom(room.id);
      
      if (deleted) {
        res.json({ success: true, message: 'Draft deleted successfully' });
      } else {
        res.status(500).json({ error: 'Failed to delete draft' });
      }
    } catch (error) {
      console.error('Exit draft error:', error);
      res.status(500).json({ error: 'Failed to exit draft' });
    }
  });
}

function generateRoomCode(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = '';
  for (let i = 0; i < 8; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}