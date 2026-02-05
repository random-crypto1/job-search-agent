import { useState, useEffect, useRef } from "react";
import useWebSocket from "react-use-websocket";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
}

interface ChatWindowProps {
  chatId: string;
}

export default function ChatWindow({ chatId }: ChatWindowProps) {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Get WebSocket URL - use current hostname for network access
  const getWebSocketUrl = () => {
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const hostname = window.location.hostname;
    const port = window.location.port || (window.location.protocol === "https:" ? "443" : "3001");
    // In development, Vite proxy handles it, but for direct access use the port
    if (hostname === "localhost" || hostname === "127.0.0.1") {
      return `ws://localhost:3001/ws`;
    }
    return `${protocol}//${hostname}:${port}/ws`;
  };

  const { sendMessage: sendWSMessage, lastMessage, readyState } = useWebSocket(
    getWebSocketUrl(),
    {
      onOpen: () => {
        sendWSMessage(
          JSON.stringify({
            type: "subscribe",
            chatId,
          })
        );
      },
    }
  );

  useEffect(() => {
    if (lastMessage) {
      try {
        const data = JSON.parse(lastMessage.data);
        if (data.type === "history") {
          setMessages(data.messages || []);
        } else if (data.type === "assistant_message") {
          setMessages((prev) => {
            // Avoid duplicates
            const exists = prev.some((m) => m.content === data.content && m.role === "assistant");
            if (exists) return prev;
            return [
              ...prev,
              {
                id: Date.now().toString() + Math.random(),
                role: "assistant",
                content: data.content || "",
                createdAt: new Date().toISOString(),
              },
            ];
          });
        }
      } catch (error) {
        console.error("Error parsing WebSocket message:", error);
      }
    }
  }, [lastMessage]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = () => {
    if (!input.trim() || readyState !== 1) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: "user",
      content: input.trim(),
      createdAt: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMessage]);
    sendWSMessage(
      JSON.stringify({
        type: "chat",
        chatId,
        content: input.trim(),
      })
    );
    setInput("");
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 p-4">
        <h2 className="text-lg font-semibold text-gray-800">Job Search Chat</h2>
        <p className="text-sm text-gray-500">
          Ask me to search for job openings at your favorite companies
        </p>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 && (
          <div className="text-center text-gray-500 mt-8">
            <p className="text-lg mb-2">👋 Welcome!</p>
            <p>Start by telling me what position you're looking for.</p>
            <p className="text-sm mt-2">
              Example: "I'm looking for Software Engineer positions at Google and Meta"
            </p>
          </div>
        )}
        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex ${
              message.role === "user" ? "justify-end" : "justify-start"
            }`}
          >
            <div
              className={`max-w-3xl rounded-lg p-4 ${
                message.role === "user"
                  ? "bg-blue-600 text-white"
                  : "bg-white border border-gray-200 text-gray-800"
              }`}
            >
              <div className="whitespace-pre-wrap">{message.content}</div>
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="bg-white border-t border-gray-200 p-4">
        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={(e) => e.key === "Enter" && handleSend()}
            placeholder="Type your message..."
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            disabled={readyState !== 1}
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || readyState !== 1}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            Send
          </button>
        </div>
        {readyState !== 1 && (
          <p className="text-sm text-gray-500 mt-2">Connecting...</p>
        )}
      </div>
    </div>
  );
}
