import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { ListPlus, Loader2, Play } from "lucide-react";

interface BatchImportDialogProps {
  onImport: (names: string[]) => void;
  isPending?: boolean;
}

export function BatchImportDialog({ onImport, isPending }: BatchImportDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [text, setText] = useState("");
  const [token, setToken] = useState(""); // Cosmetic for now, or future Hytale API usage

  const nameCount = text.split("\n").filter(line => line.trim()).length;
  const maxNames = 250;

  const handleSubmit = () => {
    const names = text.split("\n").map(n => n.trim()).filter(Boolean).slice(0, maxNames);
    if (names.length > 0) {
      onImport(names);
      setIsOpen(false);
      setText("");
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" className="gap-2 text-slate-400 hover:text-white">
          <ListPlus className="w-4 h-4" />
          Batch Check
        </Button>
      </DialogTrigger>
      <DialogContent className="glass-panel text-white max-w-md border-white/10">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl tracking-wide">Batch Check</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 pt-4">
          <div className="relative">
            <Textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Paste usernames here (one per line)..."
              className="min-h-[200px] bg-black/40 border-white/10 focus:border-emerald-500/50 text-white font-mono text-sm resize-none custom-scrollbar p-4 rounded-xl"
            />
            <div className="absolute bottom-3 right-3 text-xs font-mono text-slate-500 bg-black/80 px-2 py-0.5 rounded-md">
              {nameCount}/{maxNames}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-medium text-slate-400 ml-1">Hytale API Token (Optional)</label>
            <Input 
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="ey..."
              className="bg-black/40 border-white/10 text-xs font-mono h-9"
            />
          </div>

          <div className="flex gap-3 pt-2">
            <Button variant="outline" className="flex-1 bg-transparent border-white/10 hover:bg-white/5" onClick={() => setIsOpen(false)}>
              Cancel
            </Button>
            <Button 
              className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold shadow-lg shadow-emerald-500/20"
              onClick={handleSubmit}
              disabled={isPending || nameCount === 0}
            >
              {isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Play className="w-4 h-4 mr-2" />}
              Start Check
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
