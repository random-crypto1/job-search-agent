import { useState } from "react";

interface Chat {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
}

interface ChatListProps {
  chats: Chat[];
  currentChatId: string | null;
  onSelectChat: (chatId: string) => void;
  onDeleteChat: (chatId: string) => void;
}

export default function ChatList({
  chats,
  currentChatId,
  onSelectChat,
  onDeleteChat,
}: ChatListProps) {
  const [hoveredChat, setHoveredChat] = useState<string | null>(null);

  return (
    <div className="flex-1 overflow-y-auto">
      {chats.length === 0 ? (
        <div className="p-4 text-center text-gray-500 text-sm">
          No searches yet
        </div>
      ) : (
        <div className="space-y-1 p-2">
          {chats.map((chat) => (
            <div
              key={chat.id}
              className={`p-3 rounded-lg cursor-pointer transition-colors relative group ${
                currentChatId === chat.id
                  ? "bg-blue-50 border border-blue-200"
                  : "hover:bg-gray-50"
              }`}
              onMouseEnter={() => setHoveredChat(chat.id)}
              onMouseLeave={() => setHoveredChat(null)}
              onClick={() => onSelectChat(chat.id)}
            >
              <div className="font-medium text-sm text-gray-800 truncate">
                {chat.title}
              </div>
              <div className="text-xs text-gray-500 mt-1">
                {new Date(chat.updatedAt).toLocaleDateString()}
              </div>
              {hoveredChat === chat.id && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    if (confirm("Delete this search?")) {
                      onDeleteChat(chat.id);
                    }
                  }}
                  className="absolute top-2 right-2 text-red-500 hover:text-red-700 opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  ×
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
