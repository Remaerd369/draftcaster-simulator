import type { Express, Request, Response } from "express";

export function registerGuidanceRoutes(app: Express) {
  // Token validation endpoint for debugging
  app.get("/api/token-test/:token", async (req: Request, res: Response) => {
    try {
      const { token } = req.params;
      
      // Decode token to check structure and expiration
      const decoded = JSON.parse(Buffer.from(token, 'base64').toString());
      const now = Date.now();
      const isExpired = decoded.expires < now;
      
      // Test direct API call
      const apiResponse = await fetch(`https://draftcaster.com/api/draft-guidance/data/${token}`, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
          'User-Agent': 'DraftCaster-Simulator/1.0'
        }
      });
      
      const apiText = await apiResponse.text();
      let apiData = null;
      try {
        apiData = JSON.parse(apiText);
      } catch (e) {
        apiData = apiText;
      }
      
      res.json({
        tokenInfo: {
          userId: decoded.userId,
          timestamp: decoded.timestamp,
          expires: decoded.expires,
          dataHash: decoded.dataHash?.substring(0, 20) + '...',
          isExpired,
          timeRemaining: Math.max(0, Math.round((decoded.expires - now) / 1000 / 60)) + ' minutes'
        },
        validation: {
          structureValid: !!(decoded.userId && decoded.timestamp && decoded.expires && decoded.dataHash),
          tokenAge: Math.round((now - decoded.timestamp) / 1000 / 60) + ' minutes',
          status: isExpired ? 'EXPIRED' : 'VALID'
        },
        apiTest: {
          status: apiResponse.status,
          response: apiData
        }
      });
    } catch (error) {
      res.status(400).json({ error: 'Test failed', details: error.message });
    }
  });

  // Proxy endpoint for DraftCaster guidance API to bypass CORS
  app.get("/api/draft-guidance/data/:token", async (req: Request, res: Response) => {
    try {
      const { token } = req.params;
      console.log('🔗 Proxying guidance request for token:', token.substring(0, 20) + '...');
      
      const response = await fetch(`https://draftcaster.com/api/draft-guidance/data/${token}`, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
          'User-Agent': 'DraftCaster-Simulator/1.0'
        }
      });
      
      const responseText = await response.text();
      console.log('📡 DraftCaster API response status:', response.status);
      
      if (response.ok) {
        try {
          const data = JSON.parse(responseText);
          res.setHeader('Access-Control-Allow-Origin', '*');
          res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
          res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
          res.json(data);
        } catch (parseError) {
          res.status(500).json({ error: 'Invalid JSON response from DraftCaster API' });
        }
      } else {
        console.log('❌ DraftCaster API error:', response.status, responseText);
        res.status(response.status).json({ 
          error: "Token expired or not found", 
          details: "Please generate a new token from DraftCaster.com dashboard"
        });
      }
    } catch (error) {
      console.error('❌ Proxy error:', error);
      res.status(500).json({ error: 'Failed to connect to DraftCaster API', details: error.message });
    }
  });

  // Token storage endpoint
  app.post("/api/draft-guidance/token", async (req: Request, res: Response) => {
    try {
      const { token } = req.body;
      if (!token) {
        return res.status(400).json({ error: "Token is required" });
      }
      
      // Store token in session or handle as needed
      // For now, just acknowledge receipt
      res.json({ success: true, message: "Token stored successfully" });
    } catch (error) {
      console.error('❌ Token storage error:', error);
      res.status(500).json({ error: "Failed to save token" });
    }
  });
}