import { motion } from "framer-motion";
import { type NameResult } from "@shared/schema";
import { Check, X, Shield, Star, Gem, Lock } from "lucide-react";
import { cn } from "@/lib/utils";
import confetti from "canvas-confetti";
import { useEffect, useRef } from "react";

interface ResultCardProps {
  result: NameResult;
  index: number;
}

export function ResultCard({ result, index }: ResultCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  
  useEffect(() => {
    if (result.ogType === "OG" && result.status === "available") {
      const rect = cardRef.current?.getBoundingClientRect();
      if (rect) {
        confetti({
          particleCount: 50,
          spread: 60,
          origin: {
            x: (rect.left + rect.width / 2) / window.innerWidth,
            y: (rect.top + rect.height / 2) / window.innerHeight,
          },
          colors: ['#fbbf24', '#f59e0b', '#d97706'],
          disableForReducedMotion: true,
          zIndex: 100,
        });
      }
    }
  }, [result]);

  const getStatusConfig = () => {
    switch (result.status) {
      case "available":
        return { 
          icon: Check, 
          color: "text-emerald-400", 
          bg: "bg-emerald-500/10",
          border: "border-emerald-500/20",
          glow: "shadow-[0_0_30px_-10px_rgba(16,185,129,0.3)]",
          label: "Available"
        };
      case "taken":
        return { 
          icon: X, 
          color: "text-red-400", 
          bg: "bg-red-500/10",
          border: "border-red-500/20",
          glow: "",
          label: "Taken"
        };
      case "reserved":
        return { 
          icon: Lock, 
          color: "text-amber-400", 
          bg: "bg-amber-500/10",
          border: "border-amber-500/20",
          glow: "",
          label: "Reserved"
        };
      default:
        return { 
          icon: X, 
          color: "text-slate-400", 
          bg: "bg-slate-500/10",
          border: "border-slate-500/20",
          glow: "",
          label: "Error"
        };
    }
  };

  const getRarityConfig = () => {
    switch (result.ogType) {
      case "OG":
        return {
          icon: Star,
          bg: "bg-gradient-to-br from-amber-500/20 to-yellow-600/20",
          text: "text-amber-300",
          border: "border-amber-500/40",
          badge: "OG Name",
          glow: "shadow-[0_0_40px_-10px_rgba(245,158,11,0.4)]"
        };
      case "Semi OG":
        return {
          icon: Gem,
          bg: "bg-gradient-to-br from-cyan-500/15 to-blue-600/15",
          text: "text-cyan-300",
          border: "border-cyan-500/30",
          badge: "Semi OG",
          glow: "shadow-[0_0_30px_-10px_rgba(6,182,212,0.3)]"
        };
      case "Uncommon":
        return {
          icon: Shield,
          bg: "bg-gradient-to-br from-emerald-500/10 to-green-600/10",
          text: "text-emerald-300",
          border: "border-emerald-500/20",
          badge: "Uncommon",
          glow: ""
        };
      default:
        return {
          icon: null,
          bg: "bg-white/5",
          text: "text-slate-400",
          border: "border-white/5",
          badge: "Common",
          glow: ""
        };
    }
  };

  const status = getStatusConfig();
  const rarity = getRarityConfig();
  const StatusIcon = status.icon;
  const RarityIcon = rarity.icon;

  return (
    <motion.div
      ref={cardRef}
      initial={{ opacity: 0, y: 20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ delay: index * 0.05, type: "spring", damping: 20 }}
      className={cn(
        "relative group overflow-hidden rounded-xl border p-5 backdrop-blur-xl transition-all duration-300 hover:-translate-y-1",
        status.bg,
        status.border,
        status.glow,
        rarity.glow
      )}
    >
      {/* Background Gradient Mesh */}
      <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />

      {/* Rarity Badge & Points */}
      <div className="flex justify-between items-start mb-4">
        <div className={cn(
          "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider border backdrop-blur-md",
          rarity.bg, rarity.text, rarity.border
        )}>
          {RarityIcon && <RarityIcon className="w-3 h-3" />}
          {rarity.badge}
        </div>

        <div className={cn(
          "flex items-center justify-center min-w-[32px] h-8 rounded-lg font-mono font-bold text-sm bg-black/40 border border-white/10",
          result.points > 0 ? "text-white" : "text-slate-500"
        )}>
          {result.points}
        </div>
      </div>

      {/* Name */}
      <h3 className={cn(
        "text-2xl font-display font-bold tracking-tight truncate mb-1",
        result.status === "available" ? "text-white" : "text-white/60",
        result.ogType === "OG" && "text-glow-gold text-amber-100"
      )}>
        {result.name}
      </h3>

      {/* Reason */}
      <p className="text-xs text-muted-foreground/80 mb-4 h-4 truncate">
        {result.ogReason || "Standard username"}
      </p>

      {/* Footer Status */}
      <div className="flex items-center justify-between pt-4 border-t border-white/5">
        <div className={cn("flex items-center gap-2 text-sm font-medium", status.color)}>
          <StatusIcon className="w-4 h-4" />
          {status.label}
        </div>
        <span className="text-[10px] font-mono text-slate-500">
          {new Date(result.checkedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </span>
      </div>
    </motion.div>
  );
}
