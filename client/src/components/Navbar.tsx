import { Link } from "wouter";
import { motion } from "framer-motion";
import { Sparkles, History, Search } from "lucide-react";

export function Navbar() {
  return (
    <motion.nav 
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      className="fixed top-0 left-0 right-0 z-50 px-6 py-4 flex justify-center pointer-events-none"
    >
      <div className="glass-panel rounded-full px-6 py-3 flex items-center gap-8 pointer-events-auto">
        <Link href="/" className="flex items-center gap-2 group">
          <div className="relative">
            <Sparkles className="w-5 h-5 text-emerald-400 group-hover:text-emerald-300 transition-colors" />
            <div className="absolute inset-0 bg-emerald-400/50 blur-lg rounded-full opacity-50 group-hover:opacity-80 transition-opacity" />
          </div>
          <span className="font-display font-bold text-lg tracking-wider text-white">VALUTER</span>
        </Link>
      </div>
    </motion.nav>
  );
}
