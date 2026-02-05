import { WebSocket } from "ws";

export interface WSClient extends WebSocket {
  isAlive?: boolean;
  chatId?: string;
}

export interface IncomingWSMessage {
  type: "subscribe" | "chat";
  chatId: string;
  content?: string;
}

export interface OutgoingWSMessage {
  type: "connected" | "assistant_message" | "tool_use" | "result" | "history" | "error";
  content?: string;
  toolName?: string;
  toolId?: string;
  toolInput?: Record<string, any>;
  chatId?: string;
  messages?: any[];
  success?: boolean;
  error?: string;
}
