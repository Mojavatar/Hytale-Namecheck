import { useRoute } from "wouter";
import { useCheckResult } from "@/hooks/use-checks";
import { Navbar } from "@/components/Navbar";
import { ResultCard } from "@/components/ResultCard";
import { Loader2, AlertCircle, CalendarClock, ArrowLeft } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { formatDistanceToNow } from "date-fns";

export default function ResultPage() {
  const [, params] = useRoute("/results/:id");
  const id = params ? parseInt(params.id) : 0;
  
  const { data, isLoading, error } = useCheckResult(id);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <Navbar />
        <div className="flex-1 flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <Navbar />
        <div className="flex-1 flex flex-col items-center justify-center text-center p-4">
          <div className="w-16 h-16 bg-destructive/10 rounded-full flex items-center justify-center mb-4">
            <AlertCircle className="w-8 h-8 text-destructive" />
          </div>
          <h1 className="text-2xl font-display font-bold text-foreground">Result Unavailable</h1>
          <p className="text-muted-foreground mt-2 max-w-md">
            {error instanceof Error ? error.message : "This search result may have expired or does not exist."}
          </p>
          <Link href="/">
            <Button className="mt-8" variant="outline">Back to Checker</Button>
          </Link>
        </div>
      </div>
    );
  }

  // Cast results to ensure type safety if needed, though useCheckResult returns proper type
  const results = data.results || [];
  const checkDate = new Date(data.createdAt || Date.now());

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col font-body">
      <Navbar />

      <main className="flex-1 container mx-auto px-4 py-8 lg:py-12">
        <div className="mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <Link href="/" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors mb-2">
              <ArrowLeft className="w-4 h-4" />
              Back to Checker
            </Link>
            <h1 className="text-3xl font-display font-bold text-foreground">
              Shared Results
            </h1>
            <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1">
              <CalendarClock className="w-4 h-4" />
              Checked {formatDistanceToNow(checkDate)} ago
            </div>
          </div>

          <div className="bg-white/5 border border-white/5 px-4 py-2 rounded-lg text-sm">
            <span className="text-muted-foreground">Total Names: </span>
            <span className="font-bold text-foreground">{results.length}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {results.map((result: any, idx: number) => (
            <ResultCard key={`${result.name}-${idx}`} result={result} index={idx} />
          ))}
        </div>
      </main>
    </div>
  );
}
