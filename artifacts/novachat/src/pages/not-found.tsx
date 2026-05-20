import { motion } from "framer-motion";
import { useLocation } from "wouter";
import { MessageSquare, ArrowLeft } from "lucide-react";

export default function NotFound() {
  const [, setLocation] = useLocation();
  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4" data-testid="not-found-page">
      <div className="absolute inset-0 bg-[linear-gradient(rgba(59,130,246,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(59,130,246,0.03)_1px,transparent_1px)] bg-[size:44px_44px]" />
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="text-center relative z-10"
      >
        <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-primary/10 border border-primary/20 mb-6 mx-auto">
          <span className="text-3xl font-black text-primary" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>404</span>
        </div>
        <h1 className="text-2xl font-bold text-foreground mb-2" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>Page Not Found</h1>
        <p className="text-muted-foreground text-sm mb-8 max-w-xs mx-auto">
          This page doesn't exist. You might have followed a broken link.
        </p>
        <button
          onClick={() => setLocation("/")}
          data-testid="button-home"
          className="flex items-center gap-2 mx-auto px-6 py-2.5 bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl text-sm font-semibold transition-all glow-blue"
        >
          <ArrowLeft className="w-4 h-4" /> Go Home
        </button>
        <p className="mt-10 text-xs text-muted-foreground/50">
          Prince Verma (25/SWE/24) | DTU Delhi, SWE | Capstone Project 2026
        </p>
      </motion.div>
    </div>
  );
}
