import { useEffect, useRef, useState } from "react";
import { useToast } from "@/hooks/use-toast";

interface WebSocketMessage {
  type: string;
  [key: string]: any;
}

export function useWebSocket() {
  const [isConnected, setIsConnected] = useState(false);
  const ws = useRef<WebSocket | null>(null);
  const { toast } = useToast();
  const messageHandlers = useRef<Map<string, (data: any) => void>>(new Map());

  useEffect(() => {
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `${protocol}//${window.location.host}/ws`;
    
    ws.current = new WebSocket(wsUrl);
    
    ws.current.onopen = () => {
      setIsConnected(true);
      console.log("WebSocket connected");
    };
    
    ws.current.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data);
        const handler = messageHandlers.current.get(message.type);
        if (handler) {
          handler(message.data);
        }
      } catch (error) {
        console.error("Failed to parse WebSocket message:", error);
      }
    };
    
    ws.current.onclose = () => {
      setIsConnected(false);
      console.log("WebSocket disconnected");
      
      // Attempt to reconnect after 3 seconds
      setTimeout(() => {
        if (ws.current?.readyState === WebSocket.CLOSED) {
          // Recreate connection
          const newWs = new WebSocket(wsUrl);
          ws.current = newWs;
        }
      }, 3000);
    };
    
    ws.current.onerror = (error) => {
      console.error("WebSocket error:", error);
      toast({
        title: "Connection Error",
        description: "Lost connection to draft server. Attempting to reconnect...",
        variant: "destructive",
      });
    };
    
    return () => {
      if (ws.current) {
        ws.current.close();
      }
    };
  }, [toast]);

  const sendMessage = (message: WebSocketMessage) => {
    if (ws.current && ws.current.readyState === WebSocket.OPEN) {
      ws.current.send(JSON.stringify(message));
    } else {
      toast({
        title: "Connection Lost",
        description: "Unable to send message. Please check your connection.",
        variant: "destructive",
      });
    }
  };

  const addMessageHandler = (type: string, handler: (data: any) => void) => {
    messageHandlers.current.set(type, handler);
  };

  const removeMessageHandler = (type: string) => {
    messageHandlers.current.delete(type);
  };

  return {
    isConnected,
    sendMessage,
    addMessageHandler,
    removeMessageHandler,
  };
}
