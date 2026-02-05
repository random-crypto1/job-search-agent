import { AgentSession } from "./ai-client";
import { chatStore } from "./chat-store";
import type { WSClient, OutgoingWSMessage } from "./types";

export class Session {
  public readonly chatId: string;
  private agentSession: AgentSession;
  private subscribers: Set<WSClient> = new Set();
  private messageProcessor: Promise<void> | null = null;

  constructor(chatId: string) {
    this.chatId = chatId;
    this.agentSession = new AgentSession(chatId);
    this.startMessageProcessor();
  }

  private async startMessageProcessor() {
    this.messageProcessor = (async () => {
      for await (const message of this.agentSession.getOutputStream()) {
        this.handleSDKMessage(message);
      }
    })();
  }

  sendMessage(content: string) {
    const userMessage = chatStore.addMessage(this.chatId, "user", content);
    // Don't broadcast user message here - it will be sent via history
    this.agentSession.sendMessage(content);
  }

  private handleSDKMessage(message: any) {
    if (message.type === "assistant") {
      const content = message.message.content;

      if (typeof content === "string") {
        const msg = chatStore.addMessage(this.chatId, "assistant", content);
        this.broadcast({
          type: "assistant_message",
          content,
          chatId: this.chatId,
        });
      } else if (Array.isArray(content)) {
        for (const block of content) {
          if (block.type === "text") {
            const msg = chatStore.addMessage(this.chatId, "assistant", block.text);
            this.broadcast({
              type: "assistant_message",
              content: block.text,
              chatId: this.chatId,
            });
          } else if (block.type === "tool_use") {
            this.broadcast({
              type: "tool_use",
              toolName: block.name,
              toolId: block.id,
              toolInput: block.input,
              chatId: this.chatId,
            });
          }
        }
      }
    } else if (message.type === "result") {
      this.broadcast({
        type: "result",
        success: message.subtype === "success",
        chatId: this.chatId,
      });
    }
  }

  subscribe(client: WSClient) {
    this.subscribers.add(client);
    client.chatId = this.chatId;
  }

  unsubscribe(client: WSClient) {
    this.subscribers.delete(client);
  }

  private broadcast(message: OutgoingWSMessage) {
    const data = JSON.stringify(message);
    for (const client of this.subscribers) {
      if (client.readyState === 1) {
        // WebSocket.OPEN
        client.send(data);
      }
    }
  }

  close() {
    this.agentSession.close();
    this.subscribers.clear();
  }
}
