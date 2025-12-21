import { useState } from "react";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Copy, Layers, X, AlertCircle } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import clsx from "clsx";

interface BatchSearchModalProps {
  onSearch: (names: string[]) => void;
  isLoading: boolean;
}

export function BatchSearchModal({ onSearch, isLoading }: BatchSearchModalProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [text, setText] = useState("");
  const [token, setToken] = useState("");

  const names = text.split(/[\n,]+/).map(s => s.trim()).filter(Boolean);
  const count = names.length;
  const isOverLimit = count > 250;

  const handleSearch = () => {
    if (count > 0 && !isOverLimit) {
      onSearch(names);
      setIsOpen(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <button className="h-14 px-6 rounded-xl bg-secondary/80 backdrop-blur-md border border-white/10 hover:border-primary/50 hover:bg-secondary transition-all text-sm font-medium text-muted-foreground hover:text-primary flex items-center gap-2 group">
          <Layers className="w-4 h-4 group-hover:scale-110 transition-transform" />
          Batch Check
        </button>
      </DialogTrigger>
      
      <DialogContent className="max-w-2xl bg-[#0a1018]/95 backdrop-blur-xl border border-white/10 p-0 overflow-hidden sm:rounded-2xl shadow-2xl">
        <div className="p-6 border-b border-white/5 bg-gradient-to-r from-primary/5 to-transparent">
          <h2 className="text-xl font-display font-bold text-foreground flex items-center gap-2">
            <Layers className="w-5 h-5 text-primary" />
            Batch Checker
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            Check multiple usernames at once to find rare gems.
          </p>
        </div>

        <div className="p-6 space-y-6">
          <div className="space-y-2">
            <div className="flex justify-between text-xs uppercase tracking-wider font-semibold text-muted-foreground">
              <label>Usernames list</label>
              <span className={clsx(isOverLimit ? "text-destructive" : "text-primary")}>
                {count}/250
              </span>
            </div>
            
            <div className="relative group">
              <div className="absolute inset-0 bg-primary/20 blur opacity-0 group-focus-within:opacity-20 transition-opacity rounded-xl" />
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Enter usernames separated by commas or new lines..."
                className="w-full h-48 bg-black/40 border border-white/10 rounded-xl p-4 text-sm font-mono leading-relaxed focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/20 resize-none relative z-10 placeholder:text-muted-foreground/30"
                spellCheck={false}
              />
            </div>
            
            {isOverLimit && (
              <div className="flex items-center gap-2 text-xs text-destructive mt-2 bg-destructive/10 p-2 rounded-lg">
                <AlertCircle className="w-3 h-3" />
                Please reduce the number of names to 250 or fewer.
              </div>
            )}
          </div>

          <div className="space-y-2">
            <label className="text-xs uppercase tracking-wider font-semibold text-muted-foreground">
              Access Token (Optional)
            </label>
            <input
              type="password"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="Paste your API token if you have one..."
              className="w-full h-10 bg-black/40 border border-white/10 rounded-lg px-3 text-sm focus:outline-none focus:border-primary/50 transition-colors"
            />
          </div>
        </div>

        <div className="p-4 bg-black/20 border-t border-white/5 flex justify-end gap-3">
          <Button 
            variant="ghost" 
            onClick={() => setIsOpen(false)}
            className="hover:bg-white/5 text-muted-foreground"
          >
            Cancel
          </Button>
          <Button 
            onClick={handleSearch}
            disabled={count === 0 || isOverLimit || isLoading}
            className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold px-8"
          >
            {isLoading ? "Checking..." : `Check ${count > 0 ? count : ''} Names`}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
