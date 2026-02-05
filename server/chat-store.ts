interface Chat {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
}

interface Message {
  id: string;
  chatId: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
}

class ChatStore {
  private chats: Map<string, Chat> = new Map();
  private messages: Map<string, Message[]> = new Map();

  createChat(title?: string): Chat {
    const id = globalThis.crypto.randomUUID();
    const now = new Date().toISOString();
    const chat: Chat = {
      id,
      title: title || `Job Search ${new Date().toLocaleDateString()}`,
      createdAt: now,
      updatedAt: now,
    };
    this.chats.set(id, chat);
    this.messages.set(id, []);
    return chat;
  }

  getAllChats(): Chat[] {
    return Array.from(this.chats.values()).sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
  }

  getChat(id: string): Chat | undefined {
    return this.chats.get(id);
  }

  deleteChat(id: string): boolean {
    const deleted = this.chats.delete(id);
    this.messages.delete(id);
    return deleted;
  }

  addMessage(chatId: string, role: "user" | "assistant", content: string): Message {
    const message: Message = {
      id: globalThis.crypto.randomUUID(),
      chatId,
      role,
      content,
      createdAt: new Date().toISOString(),
    };

    const messages = this.messages.get(chatId) || [];
    messages.push(message);
    this.messages.set(chatId, messages);

    // Update chat timestamp
    const chat = this.chats.get(chatId);
    if (chat) {
      chat.updatedAt = new Date().toISOString();
    }

    return message;
  }

  getMessages(chatId: string): Message[] {
    return this.messages.get(chatId) || [];
  }
}

export const chatStore = new ChatStore();
