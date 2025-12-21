import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Share2, Check, Copy, Link as LinkIcon } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useToast } from "@/hooks/use-toast";

interface ShareButtonProps {
  checkId: number;
}

export function ShareButton({ checkId }: ShareButtonProps) {
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();
  const shareUrl = `${window.location.origin}/results/${checkId}`;

  const handleCopy = () => {
    navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    toast({
      description: "Link copied to clipboard! Valid for 24 hours.",
      className: "bg-emerald-950 border-emerald-800 text-emerald-100",
    });
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" className="gap-2 text-emerald-400 hover:text-emerald-300 hover:bg-emerald-950/30">
          <Share2 className="w-4 h-4" />
          Share Results
        </Button>
      </PopoverTrigger>
      <PopoverContent className="glass-panel w-80 p-4" align="end">
        <div className="space-y-3">
          <div className="flex items-center gap-2 border-b border-white/10 pb-2">
            <LinkIcon className="w-4 h-4 text-emerald-400" />
            <h4 className="font-medium text-sm text-white">Share Results</h4>
          </div>
          <p className="text-xs text-slate-400">
            Anyone with this link can view these results for the next 24 hours.
          </p>
          <div className="flex items-center gap-2">
            <code className="flex-1 bg-black/40 rounded px-2 py-1.5 text-xs font-mono text-slate-300 truncate border border-white/10">
              {shareUrl}
            </code>
            <Button size="icon" variant="secondary" className="h-8 w-8 shrink-0" onClick={handleCopy}>
              {copied ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
            </Button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
