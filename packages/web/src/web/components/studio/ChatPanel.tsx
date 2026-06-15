import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Send, Bot, User } from "lucide-react";
import { useStudioStore } from "../../stores/studio";

interface Props {
  podcastId: string;
  isDemo?: boolean;
  demoId?: string;
}

export default function ChatPanel({ podcastId, isDemo, demoId }: Props) {
  const { chatHistory, addChatMessage } = useStudioStore();
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatHistory, loading]);

  const send = async () => {
    const q = input.trim();
    if (!q || loading) return;
    setInput("");
    addChatMessage("user", q);
    setLoading(true);

    try {
      let answer = "";
      if (isDemo) {
        // Demo: short delay, canned response
        await new Promise((r) => setTimeout(r, 900));
        answer = `Great question about this paper! In the context of "${q}", the research demonstrates key insights around the core methodology. For a full experience with your own documents, upload a PDF above.`;
      } else {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ podcastId, question: q }),
        });
        const json = await res.json();
        if (!json.success) throw new Error(json.error?.message ?? "Chat failed");
        answer = json.data.answer;
      }
      addChatMessage("assistant", answer);
    } catch {
      addChatMessage("assistant", "Sorry, couldn't get an answer. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleKey = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  return (
    <div className="flex flex-col h-full gap-3">
      {/* Message list */}
      <div className="flex-1 overflow-y-auto flex flex-col gap-3 min-h-0 max-h-72 pr-1 custom-scrollbar">
        {chatHistory.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full gap-2 py-6">
            <div className="w-10 h-10 rounded-full bg-indigo-500/10 flex items-center justify-center">
              <Bot className="w-5 h-5 text-indigo-400" />
            </div>
            <p className="text-zinc-500 text-sm text-center">
              Ask anything about this paper
            </p>
            <div className="flex flex-wrap gap-2 justify-center mt-2">
              {["What's the main contribution?", "Summarize the results", "What are the limitations?"].map((s) => (
                <button
                  key={s}
                  onClick={() => { setInput(s); }}
                  className="text-xs px-3 py-1.5 rounded-full border border-zinc-700 text-zinc-400 hover:border-indigo-500/40 hover:text-indigo-300 transition-colors"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        <AnimatePresence initial={false}>
          {chatHistory.map((msg, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex gap-2 ${msg.role === "user" ? "flex-row-reverse" : ""}`}
            >
              <div
                className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                  msg.role === "user"
                    ? "bg-zinc-700"
                    : "bg-indigo-500/20"
                }`}
              >
                {msg.role === "user" ? (
                  <User className="w-3 h-3 text-zinc-300" />
                ) : (
                  <Bot className="w-3 h-3 text-indigo-400" />
                )}
              </div>
              <div
                className={`max-w-[85%] text-sm px-3 py-2 rounded-xl leading-relaxed ${
                  msg.role === "user"
                    ? "bg-indigo-500/10 text-zinc-200 rounded-tr-sm"
                    : "bg-zinc-800/80 text-zinc-300 rounded-tl-sm"
                }`}
              >
                {msg.content}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        {loading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex gap-2 items-center"
          >
            <div className="w-6 h-6 rounded-full bg-indigo-500/20 flex items-center justify-center">
              <Bot className="w-3 h-3 text-indigo-400" />
            </div>
            <div className="flex gap-1 px-3 py-2 bg-zinc-800/80 rounded-xl rounded-tl-sm">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="w-1.5 h-1.5 rounded-full bg-zinc-500 animate-bounce"
                  style={{ animationDelay: `${i * 0.15}s` }}
                />
              ))}
            </div>
          </motion.div>
        )}
        <div ref={endRef} />
      </div>

      {/* Input */}
      <div className="flex gap-2 border-t border-zinc-800 pt-3">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKey}
          placeholder="Ask about this paper..."
          className="flex-1 bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-2.5 text-sm text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-indigo-500/50 transition-colors"
        />
        <motion.button
          onClick={send}
          disabled={!input.trim() || loading}
          className="w-10 h-10 rounded-xl bg-indigo-500 hover:bg-indigo-400 disabled:bg-zinc-800 disabled:text-zinc-600 flex items-center justify-center text-white transition-colors"
          whileTap={input.trim() ? { scale: 0.92 } : {}}
        >
          <Send className="w-4 h-4" />
        </motion.button>
      </div>
      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #3f3f46; border-radius: 2px; }
      `}</style>
    </div>
  );
}
