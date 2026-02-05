import { useState, useEffect } from "react";
import ChatWindow from "./components/ChatWindow";
import ChatList from "./components/ChatList";
import JobResults from "./components/JobResults";

interface Chat {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
}

function App() {
  const [chats, setChats] = useState<Chat[]>([]);
  const [currentChatId, setCurrentChatId] = useState<string | null>(null);
  const [showJobResults, setShowJobResults] = useState(false);

  useEffect(() => {
    fetchChats();
  }, []);

  const fetchChats = async () => {
    try {
      const response = await fetch("/api/chats");
      const data = await response.json();
      setChats(data);
      if (data.length > 0 && !currentChatId) {
        setCurrentChatId(data[0].id);
      }
    } catch (error) {
      console.error("Error fetching chats:", error);
    }
  };

  const createNewChat = async () => {
    try {
      const response = await fetch("/api/chats", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      const newChat = await response.json();
      setChats([newChat, ...chats]);
      setCurrentChatId(newChat.id);
      setShowJobResults(false);
    } catch (error) {
      console.error("Error creating chat:", error);
    }
  };

  const deleteChat = async (chatId: string) => {
    try {
      await fetch(`/api/chats/${chatId}`, { method: "DELETE" });
      setChats(chats.filter((c) => c.id !== chatId));
      if (currentChatId === chatId) {
        const remaining = chats.filter((c) => c.id !== chatId);
        setCurrentChatId(remaining.length > 0 ? remaining[0].id : null);
      }
    } catch (error) {
      console.error("Error deleting chat:", error);
    }
  };

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Sidebar */}
      <div className="w-64 bg-white border-r border-gray-200 flex flex-col">
        <div className="p-4 border-b border-gray-200">
          <h1 className="text-xl font-bold text-gray-800">Job Search Agent</h1>
          <p className="text-sm text-gray-500 mt-1">AI-Powered Job Search</p>
        </div>
        <div className="p-4">
          <button
            onClick={createNewChat}
            className="w-full bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
          >
            + New Search
          </button>
        </div>
        <ChatList
          chats={chats}
          currentChatId={currentChatId}
          onSelectChat={setCurrentChatId}
          onDeleteChat={deleteChat}
        />
        <div className="mt-auto p-4 border-t border-gray-200">
          <button
            onClick={() => setShowJobResults(!showJobResults)}
            className="w-full bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors"
          >
            {showJobResults ? "Hide" : "Show"} Job Results
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {currentChatId ? (
          <>
            {showJobResults ? (
              <JobResults chatId={currentChatId} />
            ) : (
              <ChatWindow chatId={currentChatId} />
            )}
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <h2 className="text-2xl font-bold text-gray-700 mb-2">
                No chat selected
              </h2>
              <p className="text-gray-500">
                Create a new search to get started
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
