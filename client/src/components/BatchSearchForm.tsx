import { useState } from "react";
import { Loader2, Copy, Trash2, Play } from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

interface BatchSearchFormProps {
  onSearch: (names: string[]) => void;
  isLoading: boolean;
}

export function BatchSearchForm({ onSearch, isLoading }: BatchSearchFormProps) {
  const [input, setInput] = useState("");
  const [token, setToken] = useState("");

  const names = input
    .split(/[\n,]+/)
    .map(s => s.trim())
    .filter(Boolean);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (names.length === 0) return;
    onSearch(names);
  };

  const handleClear = () => {
    setInput("");
  };

  return (
    <motion.form 
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="w-full max-w-2xl mx-auto flex flex-col gap-4"
      onSubmit={handleSubmit}
    >
      <div className="glass-panel rounded-xl p-1 overflow-hidden">
        {/* Header / Tabs look */}
        <div className="flex items-center justify-between px-4 py-2 bg-white/5 border-b border-white/5">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-foreground">Batch Checker</span>
            <span className={cn(
              "px-2 py-0.5 rounded text-[10px] font-bold border",
              names.length > 100 ? "bg-red-500/10 text-red-400 border-red-500/20" : "bg-primary/10 text-primary border-primary/20"
            )}>
              {names.length} / 100
            </span>
          </div>
          
          <button 
            type="button" 
            onClick={handleClear}
            className="text-xs text-muted-foreground hover:text-destructive transition-colors flex items-center gap-1"
          >
            <Trash2 className="w-3 h-3" />
            Clear
          </button>
        </div>

        {/* Textarea Area */}
        <div className="relative">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Paste usernames here (one per line or comma separated)..."
            className="w-full h-48 bg-transparent border-none p-4 text-sm font-mono text-foreground/90 placeholder:text-muted-foreground/40 resize-none focus:ring-0 focus:outline-none"
            spellCheck={false}
          />
          
          <div className="absolute bottom-4 right-4">
            <button
              type="submit"
              disabled={isLoading || names.length === 0}
              className="flex items-center gap-2 px-4 py-2 bg-primary hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed text-primary-foreground font-semibold rounded-lg shadow-lg shadow-primary/20 transition-all active:scale-95"
            >
              {isLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <Play className="w-4 h-4 fill-current" />
                  Check Names
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Optional Token Input */}
      <div className="flex items-center gap-2 opacity-60 hover:opacity-100 transition-opacity">
        <div className="flex-1 relative">
          <input
            type="password"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder="Optional API Token (for higher limits)"
            className="w-full bg-secondary/30 border border-white/10 rounded-lg px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-primary/40"
          />
        </div>
      </div>
    </motion.form>
  );
}
