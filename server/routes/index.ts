import type { Express } from "express";
import { createServer, type Server } from "http";
import { registerCoreRoutes } from "./core";
import { registerDraftRoutes } from "./draft";
import { registerGuidanceRoutes } from "./guidance";
import { registerADPRoutes } from "./adp";
import { setupWebSocket } from "./websocket";

export async function registerAllRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);
  
  // Setup WebSocket server
  const wss = setupWebSocket(httpServer);
  
  // Register all route modules
  registerCoreRoutes(app);
  registerDraftRoutes(app);
  registerGuidanceRoutes(app);
  registerADPRoutes(app);
  
  console.log('✅ All routes registered successfully');
  
  return httpServer;
}