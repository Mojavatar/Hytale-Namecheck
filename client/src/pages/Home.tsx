import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useCheckNames } from "@/hooks/use-checks";
import { Navbar } from "@/components/Navbar";
import { ResultCard } from "@/components/ResultCard";
import { BatchImportDialog } from "@/components/BatchImportDialog";
import { ShareButton } from "@/components/ShareButton";
import { useToast } from "@/hooks/use-toast";
import { useDebounce } from "use-debounce";
import { Check, X, Loader2, Search, ArrowRight, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import type { CheckResponse } from "@shared/routes";

// Background assets
// Using CSS gradients defined in index.css for the main bg, plus this overlay
const HERO_BG = "https://images.unsplash.com/photo-1518066000714-58c45f1a2c0a?q=80&w=2070&auto=format&fit=crop"; 
// ^ Dark forest texture

export default function Home() {
  const [inputValue, setInputValue] = useState("");
  const [debouncedValue] = useDebounce(inputValue, 500); // Wait 500ms after typing
  const [lastCheckId, setLastCheckId] = useState<number | null>(null);
  const [results, setResults] = useState<CheckResponse["results"]>([]);
  
  const checkMutation = useCheckNames();
  const { toast } = useToast();
  const inputRef = useRef<HTMLInputElement>(null);

  // Single name auto-check logic
  useEffect(() => {
    const checkSingleName = async () => {
      const name = debouncedValue.trim();
      if (!name || name.includes(",")) return; // Don't auto-check batch lists

      try {
        const data = await checkMutation.mutateAsync({ names: [name] });
        setResults(data.results);
        setLastCheckId(data.id);
      } catch (error) {
        // Silent error for auto-check
        console.error(error);
      }
    };

    if (debouncedValue) {
      checkSingleName();
    } else {
      setResults([]);
    }
  }, [debouncedValue]);

  // Batch or Manual submit
  const handleManualSearch = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!inputValue.trim()) return;

    const names = inputValue.split(",").map(n => n.trim()).filter(Boolean);
    if (names.length === 0) return;

    try {
      const data = await checkMutation.mutateAsync({ names });
      setResults(data.results);
      setLastCheckId(data.id);
    } catch (error) {
      toast({
        title: "Check failed",
        description: error instanceof Error ? error.message : "Something went wrong",
        variant: "destructive",
      });
    }
  };

  const handleBatchImport = async (names: string[]) => {
    try {
      const data = await checkMutation.mutateAsync({ names });
      setResults(data.results);
      setLastCheckId(data.id);
    } catch (error) {
      toast({
        title: "Batch check failed",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      });
    }
  };

  // Determine Input State Color
  const getInputState = () => {
    if (checkMutation.isPending) return "loading";
    if (results.length === 1 && inputValue.trim() === results[0].name) {
      return results[0].status; // available, taken, reserved
    }
    return "idle";
  };
  
  const inputState = getInputState();

  return (
    <div className="min-h-screen flex flex-col font-body overflow-x-hidden">
      <Navbar />

      {/* Hero Background with Parallax-like fixity */}
      <div className="fixed inset-0 z-[-1]">
        <div className="absolute inset-0 bg-black/60 z-10" />
        <div 
          className="absolute inset-0 bg-cover bg-center opacity-40 scale-105"
          style={{ backgroundImage: `url(${HERO_BG})` }} 
        />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-transparent z-20" />
      </div>

      <main className="flex-1 container mx-auto px-4 pt-32 pb-20 flex flex-col items-center gap-12 relative z-10">
        
        {/* Header */}
        <div className="text-center space-y-6 max-w-3xl animate-in fade-in slide-in-from-bottom-4 duration-700">
          <h1 className="text-6xl md:text-8xl font-display font-black tracking-tighter text-transparent bg-clip-text bg-gradient-to-b from-white to-white/60 drop-shadow-2xl">
            HYTL.TOOLS
          </h1>
          <p className="text-lg md:text-xl text-slate-300 max-w-lg mx-auto leading-relaxed font-light">
            Secure your <span className="text-emerald-400 font-medium">legacy</span>. Check username availability and OG status for Hytale instantly.
          </p>
        </div>

        {/* Interactive Search Field */}
        <div className="w-full max-w-2xl relative group perspective-1000">
          <form onSubmit={handleManualSearch} className="relative z-20">
            <div className={cn(
              "relative flex items-center transition-all duration-500 rounded-2xl overflow-hidden",
              "bg-black/40 backdrop-blur-xl border-2 shadow-2xl",
              inputState === "idle" && "border-white/10 group-hover:border-white/20",
              inputState === "loading" && "border-blue-500/50 shadow-[0_0_30px_-5px_rgba(59,130,246,0.3)]",
              inputState === "available" && "border-emerald-500/50 shadow-[0_0_40px_-5px_rgba(16,185,129,0.3)]",
              (inputState === "taken" || inputState === "reserved") && "border-red-500/50 shadow-[0_0_40px_-5px_rgba(239,68,68,0.2)]"
            )}>
              
              {/* Status Icon/Spinner */}
              <div className="pl-6 pr-4 flex items-center justify-center min-w-[60px]">
                <AnimatePresence mode="wait">
                  {inputState === "loading" ? (
                    <motion.div key="loading" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}>
                      <Loader2 className="w-6 h-6 text-blue-400 animate-spin" />
                    </motion.div>
                  ) : inputState === "available" ? (
                    <motion.div key="available" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}>
                      <Check className="w-6 h-6 text-emerald-400" />
                    </motion.div>
                  ) : inputState === "taken" ? (
                    <motion.div key="taken" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}>
                      <X className="w-6 h-6 text-red-400" />
                    </motion.div>
                  ) : (
                    <motion.div key="search" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}>
                      <Search className="w-6 h-6 text-slate-400" />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <input
                ref={inputRef}
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="Enter username..."
                className="w-full bg-transparent border-none py-6 text-2xl font-display font-bold text-white placeholder:text-slate-600 focus:ring-0 focus:outline-none tracking-wide"
                autoComplete="off"
                spellCheck={false}
              />

              {/* Enter Hint / Action Button */}
              <div className="pr-4">
                 {inputValue && inputState === "idle" && (
                   <button type="submit" className="bg-white/10 hover:bg-white/20 p-2 rounded-lg transition-colors">
                     <ArrowRight className="w-5 h-5 text-white" />
                   </button>
                 )}
              </div>
            </div>
            
            {/* Contextual Status Message */}
            <div className="absolute top-full left-0 right-0 mt-3 flex justify-center text-sm font-medium">
              <AnimatePresence mode="wait">
                {inputState === "available" && (
                  <motion.div 
                    initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                    className="flex items-center gap-2 text-emerald-400"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>Username is available!</span>
                  </motion.div>
                )}
                {inputState === "taken" && (
                  <motion.div 
                    initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                    className="text-red-400"
                  >
                    Username is taken or unavailable
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </form>

          {/* Action Bar */}
          <div className="flex justify-between items-center mt-12 px-2">
            <BatchImportDialog onImport={handleBatchImport} isPending={checkMutation.isPending} />
            {lastCheckId && <ShareButton checkId={lastCheckId} />}
          </div>
        </div>

        {/* Results Grid */}
        <AnimatePresence>
          {results.length > 0 && (
            <motion.section 
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="w-full max-w-7xl mt-8"
            >
              <div className="flex items-center gap-4 mb-6">
                <div className="h-px bg-white/10 flex-1" />
                <span className="text-xs font-mono uppercase text-slate-500 tracking-widest">Results</span>
                <div className="h-px bg-white/10 flex-1" />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {results.map((result, idx) => (
                  <ResultCard key={`${result.name}-${idx}`} result={result} index={idx} />
                ))}
              </div>
            </motion.section>
          )}
        </AnimatePresence>
      </main>

      <footer className="py-6 text-center text-slate-600 text-xs font-mono relative z-10 border-t border-white/5 bg-black/40 backdrop-blur-md">
        <p>Valuter &copy; 2025. Not affiliated with Hypixel Studios.</p>
      </footer>
    </div>
  );
}
