import { useState, useEffect, useRef } from "react";
import { io } from "socket.io-client";
import { Wifi, Send } from "lucide-react";
import "./App.css";

const socket = io("http://localhost:3001");

export default function App() {
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState("");
  const [otherUserStatus, setOtherUserStatus] = useState("online");
  const [isTyping, setIsTyping] = useState(false);

  const typingTimeoutRef = useRef(null);
  const lastTypingRef = useRef(0);

  useEffect(() => {
    // Receive messages
    socket.on("receive_message", (msg) => {
      setMessages((prev) => [...prev, { ...msg, sender: "other" }]);
      setOtherUserStatus("online");
      setIsTyping(false);
    });

    // Other user typing
    socket.on("user_typing", () => {
      setOtherUserStatus("typing...");
      setIsTyping(true);
    });

    // Other user stopped typing
    socket.on("user_stopped_typing", () => {
      setOtherUserStatus("online");
      setIsTyping(false);
    });

    return () => {
      socket.off("receive_message");
      socket.off("user_typing");
      socket.off("user_stopped_typing");
    };
  }, []);

  const handleTyping = (e) => {
    const value = e.target.value;
    setInputValue(value);

    const now = Date.now();

    if (value.length > 0) {
      // Throttle typing emit to 300ms
      if (now - lastTypingRef.current > 300) {
        socket.emit("typing");
        lastTypingRef.current = now;
      }

      // Debounce "stop typing" event
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);

      typingTimeoutRef.current = setTimeout(() => {
        socket.emit("stop_typing");
      }, 1500);
    } else {
      // If input cleared
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      socket.emit("stop_typing");
    }
  };

  const handleSendMessage = () => {
    if (inputValue.trim()) {
      const msg = {
        id: Date.now(),
        text: inputValue,
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, { ...msg, sender: "me" }]);
      socket.emit("send_message", msg);
      socket.emit("stop_typing");

      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);

      setInputValue("");
    }
  };

  const formatTime = (date) =>
    new Date(date).toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    });

  return (
    <div className="flex flex-col h-screen bg-gray-100">
      {/* Header */}
      <div className="bg-teal-600 text-white p-4 shadow-md flex items-center gap-3">
        <div className="w-10 h-10 bg-teal-700 rounded-full flex items-center justify-center font-semibold">
          J
        </div>
        <div className="flex-1">
          <div className="font-semibold">John Doe</div>
          <div className="text-xs flex items-center gap-1">
            <Wifi size={12} />
            {otherUserStatus}
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${
              msg.sender === "me" ? "justify-end" : "justify-start"
            }`}
          >
            <div
              className={`max-w-xs px-4 py-2 rounded-lg ${
                msg.sender === "me"
                  ? "bg-teal-500 text-white"
                  : "bg-white text-gray-800"
              } shadow`}
            >
              <div>{msg.text}</div>
              <div
                className={`text-xs mt-1 ${
                  msg.sender === "me" ? "text-teal-100" : "text-gray-500"
                }`}
              >
                {formatTime(msg.timestamp)}
              </div>
            </div>
          </div>
        ))}

        {/* Typing Indicator */}
        {isTyping && (
          <div className="flex justify-start">
            <div className="bg-white px-4 py-3 rounded-lg shadow">
              <div className="flex gap-1">
                <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></span>
                <span
                  className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
                  style={{ animationDelay: "150ms" }}
                ></span>
                <span
                  className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
                  style={{ animationDelay: "300ms" }}
                ></span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Input */}
      <div className="bg-white p-4 border-t border-gray-200">
        <div className="flex gap-2">
          <input
            type="text"
            value={inputValue}
            onChange={handleTyping}
            onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
            placeholder="Type a message..."
            className="flex-1 px-4 py-2 border border-gray-300 rounded-full focus:outline-none focus:border-teal-500"
          />

          <button
            onClick={handleSendMessage}
            disabled={!inputValue.trim()}
            className="bg-teal-500 text-white p-3 rounded-full hover:bg-teal-600 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
          >
            <Send size={20} />
          </button>
        </div>
      </div>
    </div>
  );
}
