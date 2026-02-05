import { query } from '@anthropic-ai/claude-agent-sdk';
import * as path from "path";
import * as readline from "readline";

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
      // Someone is waiting for a message - give it to them
      this.waiting(msg);
      this.waiting = null;
    } else {
      // No one waiting - queue it
      this.messages.push(msg);
    }
  }

  async *[Symbol.asyncIterator](): AsyncIterableIterator<UserMessage> {
    while (!this.closed) {
      if (this.messages.length > 0) {
        yield this.messages.shift()!;
      } else {
        // Wait for next message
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

async function main() {
  console.log('🚀 Starting Job Search Agent...\n');
  console.log('This agent will help you search for job openings at companies like Google, Meta, etc.');
  console.log('Results will be saved to an Excel file with columns: Company Name, Job Title, Application Link\n');
  console.log('Type "exit" or "quit" to end the conversation.\n');

  const queue = new MessageQueue();
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  // Start the query with the queue as input
  const q = query({
    prompt: queue as any,
    options: {
      maxTurns: 100,
      cwd: path.join(process.cwd(), 'agent'),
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
5. Store all found job openings in an Excel file named "job_openings.xlsx" with columns:
   - Company Name
   - Job Title
   - Application Link

Please start by asking the user what position they are looking for (e.g., "Software Engineer", "Product Manager", "Data Scientist", etc.) and which companies they're interested in. Then read the knowledge base file to get career page URLs, and search for job openings using those URLs and search patterns. Compile results into the Excel file.

Use WebSearch with company-specific search patterns from the knowledge base (e.g., "site:careers.google.com Software Engineer"). Be thorough and search multiple companies.`,
    },
  });

  let waitingForUserInput = false;
  let agentFinishedTurn = false;
  let firstMessage = true;

  // Process agent messages
  const messageProcessor = (async () => {
    for await (const message of q) {
      if (message.type === 'assistant' && message.message) {
        const content = message.message.content;
        if (Array.isArray(content)) {
          for (const block of content) {
            if (block.type === 'text') {
              console.log(block.text);
            } else if (block.type === 'tool_use') {
              console.log(`\n[Tool: ${block.name}]`);
            }
          }
        } else if (typeof content === 'string') {
          console.log(content);
        }
      } else if (message.type === 'result') {
        // Conversation turn completed, ready for next user input
        agentFinishedTurn = true;
        if (!waitingForUserInput) {
          promptUser();
        }
      }
    }
  })();

  // Prompt user for input
  function promptUser() {
    if (waitingForUserInput) return;
    waitingForUserInput = true;
    agentFinishedTurn = false;

    rl.question('\nYou: ', (answer) => {
      waitingForUserInput = false;
      const trimmed = answer.trim();
      
      if (!trimmed || trimmed.toLowerCase() === 'exit' || trimmed.toLowerCase() === 'quit') {
        console.log('\n👋 Goodbye!');
        queue.close();
        rl.close();
        return;
      }

      // Send user message to agent
      queue.push(trimmed);
    });
  }

  // Send initial message to start the conversation
  // This triggers the agent to respond with its greeting/question
  // The agent will then ask about job preferences based on the system prompt
  queue.push("Hi, I need help finding job openings.");

  // Wait for message processing to complete
  await messageProcessor;
}

main().catch(console.error);
