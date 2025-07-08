import { Express, Request, Response } from "express";
import { checkForADPUpdates } from "../lib/adpUpdater";

export function registerADPRoutes(app: Express) {
  // Manual ADP update check endpoint
  app.post("/api/adp/check-updates", async (req: Request, res: Response) => {
    try {
      console.log('📊 Manual ADP update check requested');
      
      const updated = await checkForADPUpdates();
      
      if (updated) {
        res.json({ 
          success: true, 
          message: "ADP data updated successfully",
          timestamp: new Date().toISOString()
        });
      } else {
        res.json({ 
          success: true, 
          message: "ADP data is already up to date",
          timestamp: new Date().toISOString()
        });
      }
    } catch (error) {
      console.error('Error checking ADP updates:', error);
      res.status(500).json({ 
        success: false, 
        error: 'Failed to check for ADP updates' 
      });
    }
  });

  // Get last update timestamp
  app.get("/api/adp/last-update", async (req: Request, res: Response) => {
    try {
      // In a real implementation, you'd store this in the database
      res.json({
        lastUpdate: new Date().toISOString(),
        nextCheck: new Date(Date.now() + 3600000).toISOString() // 1 hour from now
      });
    } catch (error) {
      res.status(500).json({ error: 'Failed to get update status' });
    }
  });
}