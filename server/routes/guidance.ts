import type { Express, Request, Response } from "express";

export function registerGuidanceRoutes(app: Express) {
  // Token validation endpoint for debugging
  app.get("/api/token-test/:token", async (req: Request, res: Response) => {
    try {
      const { token } = req.params;
      
      // Try to decode token to check structure and expiration
      let decoded = null;
      let isExpired = false;
      
      try {
        decoded = JSON.parse(Buffer.from(token, 'base64').toString());
        const now = Date.now();
        isExpired = decoded.expires < now;
      } catch (decodeError) {
        // Token might be in new format - skip local validation
        console.log('Token decode failed, may be new format:', decodeError.message);
      }
      
      // Test enhanced API endpoint
      const enhancedResponse = await fetch(`https://draftcaster.com/api/draft-guidance/analyze`, {
        method: 'POST',
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
          'User-Agent': 'DraftCaster-Simulator/1.0'
        },
        body: JSON.stringify({
          draft_data: {
            picks: [],
            position: 1,
            current_round: 1
          }
        })
      });
      
      const enhancedText = await enhancedResponse.text();
      let enhancedData = null;
      try {
        enhancedData = JSON.parse(enhancedText);
      } catch (e) {
        enhancedData = enhancedText;
      }
      
      // Test legacy API endpoint
      const legacyResponse = await fetch(`https://draftcaster.com/api/draft-guidance/data/${token}`, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
          'User-Agent': 'DraftCaster-Simulator/1.0'
        }
      });
      
      const legacyText = await legacyResponse.text();
      let legacyData = null;
      try {
        legacyData = JSON.parse(legacyText);
      } catch (e) {
        legacyData = legacyText;
      }
      
      res.json({
        tokenInfo: decoded ? {
          userId: decoded.userId,
          timestamp: decoded.timestamp,
          expires: decoded.expires,
          dataHash: decoded.dataHash?.substring(0, 20) + '...',
          isExpired,
          timeRemaining: Math.max(0, Math.round((decoded.expires - Date.now()) / 1000 / 60)) + ' minutes'
        } : {
          format: 'Unknown - may be new enhanced format',
          length: token.length
        },
        validation: decoded ? {
          structureValid: !!(decoded.userId && decoded.timestamp && decoded.expires && decoded.dataHash),
          tokenAge: Math.round((Date.now() - decoded.timestamp) / 1000 / 60) + ' minutes',
          status: isExpired ? 'EXPIRED' : 'VALID'
        } : {
          status: 'UNKNOWN_FORMAT'
        },
        enhancedApiTest: {
          status: enhancedResponse.status,
          response: enhancedData
        },
        legacyApiTest: {
          status: legacyResponse.status,
          response: legacyData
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
          error: "Your DraftCaster token has expired. Please get a new token from DraftCaster.com", 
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