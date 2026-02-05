import { query } from "@anthropic-ai/claude-agent-sdk";
import * as path from "path";

type UserMessage = {
  type: "user";
  message: { role: "user"; content: string };
};

// Simple async queue - messages go in via push(), come out via async iteration
class MessageQueue {
  private messages: UserMessage[] = [];
  private waiting: ((msg: UserMessage) => void) | null = null;
  private closed = false;

  push(content: string) {
    const msg: UserMessage = {
      type: "user",
      message: {
        role: "user",
        content,
      },
    };

    if (this.waiting) {
      this.waiting(msg);
      this.waiting = null;
    } else {
      this.messages.push(msg);
    }
  }

  async *[Symbol.asyncIterator](): AsyncIterableIterator<UserMessage> {
    while (!this.closed) {
      if (this.messages.length > 0) {
        yield this.messages.shift()!;
      } else {
        yield await new Promise<UserMessage>((resolve) => {
          this.waiting = resolve;
        });
      }
    }
  }

  close() {
    this.closed = true;
  }
}

export class AgentSession {
  private queue = new MessageQueue();
  private outputIterator: AsyncIterator<any> | null = null;
  private chatId: string;

  constructor(chatId: string) {
    this.chatId = chatId;
    const agentDir = path.join(process.cwd(), "agent");
    this.outputIterator = query({
      prompt: this.queue as any,
      options: {
        maxTurns: 100,
        cwd: agentDir,
        model: "opus",
        executable: "node",
        allowedTools: [
          "Task", "Bash", "Glob", "Grep", "LS", "ExitPlanMode", "Read", "Edit", "MultiEdit", "Write", "NotebookEdit",
          "WebFetch", "TodoWrite", "WebSearch", "BashOutput", "KillBash"
        ],
        systemPrompt: `You are a helpful job search assistant. Your task is to:

1. Search for job openings at major tech companies (Google, Meta, Apple, Microsoft, Amazon, Uber, etc.) based on the user's desired position
2. **IMPORTANT**: First check the knowledge base at data/company-career-pages.json for company career page URLs and search patterns
3. Use the career page URLs and search patterns from the knowledge base to efficiently find job openings
4. Collect job information including:
   - Company name
   - Job title
   - Application link
5. **Save each job to the database** using WebFetch POST to http://localhost:3001/api/jobs with JSON body:
   {"chatId": "${chatId}", "companyName": "...", "jobTitle": "...", "applicationLink": "..."}
   IMPORTANT: Use chatId "${chatId}" when saving jobs. Jobs saved this way will automatically appear in the web interface's "Job Results" view.

Please start by asking the user what position they are looking for (e.g., "Software Engineer", "Product Manager", "Data Scientist", etc.) and which companies they're interested in. Then read the knowledge base file to get career page URLs, and search for job openings using those URLs and search patterns. Save each found job to the database via the API.

Use WebSearch with company-specific search patterns from the knowledge base (e.g., "site:careers.google.com Software Engineer"). Be thorough and search multiple companies. After saving jobs, inform the user how many were found and that they can view them in the "Job Results" view.`,
      },
    })[Symbol.asyncIterator]();
  }

  sendMessage(content: string) {
    this.queue.push(content);
  }

  async *getOutputStream() {
    if (!this.outputIterator) {
      throw new Error("Session not initialized");
    }
    while (true) {
      const { value, done } = await this.outputIterator.next();
      if (done) break;
      yield value;
    }
  }

  close() {
    this.queue.close();
  }
}
