import { Link } from "wouter";
import { AlertOctagon } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center bg-background text-foreground">
      <div className="relative mb-6">
        <div className="absolute inset-0 bg-red-500/20 blur-xl rounded-full" />
        <AlertOctagon className="w-24 h-24 text-destructive relative z-10" />
      </div>
      
      <h1 className="text-4xl font-display font-bold text-foreground mb-2">404 Page Not Found</h1>
      <p className="text-muted-foreground mb-8 text-lg text-center max-w-md">
        The realm you are looking for has been corrupted or does not exist.
      </p>

      <Link href="/" className="px-6 py-3 rounded-xl bg-primary text-primary-foreground font-bold hover:bg-primary/90 transition-colors">
        Return to Safety
      </Link>
    </div>
  );
}
