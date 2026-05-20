import { motion } from "framer-motion";
import { useLocation } from "wouter";
import { ArrowLeft, Github, Globe, Mail, Zap, Shield, MessageCircle, Users, Video, Bot, Lock } from "lucide-react";
import { Footer } from "@/components/layout/footer";

const features = [
  { icon: MessageCircle, title: "Real-Time Chat", desc: "Instant messaging with Socket.io — delivered in milliseconds." },
  { icon: Users, title: "Group Chats", desc: "Create groups, manage members, and collaborate seamlessly." },
  { icon: Shield, title: "JWT Authentication", desc: "Secure role-based access with refresh token support." },
  { icon: Zap, title: "Read Receipts", desc: "Sent, delivered, and read status with blue tick indicators." },
];

const stack = [
  { name: "React 18", color: "#61dafb" },
  { name: "Node.js", color: "#68a063" },
  { name: "MongoDB", color: "#10b981" },
  { name: "Express", color: "#8b5cf6" },
  { name: "Socket.io", color: "#06b6d4" },
  { name: "JWT", color: "#f59e0b" },
  { name: "Tailwind CSS", color: "#38bdf8" },
  { name: "Framer Motion", color: "#ef4444" },
];

const roadmap = [
  { icon: Video, title: "Video Calls", desc: "WebRTC peer-to-peer video and voice calls" },
  { icon: Bot, title: "AI Bot", desc: "GPT-powered smart reply and summarisation assistant" },
  { icon: Lock, title: "End-to-End Encryption", desc: "Signal protocol for zero-knowledge private messages" },
];

export default function AboutPage() {
  const [, setLocation] = useLocation();

  return (
    <div className="min-h-screen bg-background flex flex-col" data-testid="about-page">
      <div className="absolute inset-0 bg-[linear-gradient(rgba(59,130,246,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(59,130,246,0.03)_1px,transparent_1px)] bg-[size:44px_44px]" />

      <div className="relative z-10 flex-1 max-w-5xl mx-auto w-full px-6 py-12">
        <button onClick={() => setLocation("/")} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-8 transition-colors" data-testid="button-back">
          <ArrowLeft className="w-4 h-4" /> Back to Chat
        </button>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
          <h1 className="text-4xl font-bold mb-2" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
            About <span className="text-primary">NovaChat</span>
          </h1>
          <p className="text-muted-foreground mb-12 max-w-2xl">
            A premium MERN stack real-time chat application built as a capstone project at DTU Delhi.
          </p>

          {/* Features */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-12">
            {features.map((f, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }} className="glass-card rounded-2xl p-6 hover:border-primary/30 transition-colors">
                <f.icon className="w-8 h-8 text-primary mb-3" />
                <h3 className="font-semibold text-foreground mb-1">{f.title}</h3>
                <p className="text-sm text-muted-foreground">{f.desc}</p>
              </motion.div>
            ))}
          </div>

          {/* Developer card */}
          <div className="glass-card rounded-2xl p-8 mb-12">
            <h2 className="text-lg font-semibold mb-6 text-foreground">Meet the Developer</h2>
            <div className="flex flex-col sm:flex-row gap-6 items-start">
              <div className="w-20 h-20 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-2xl font-bold text-primary flex-shrink-0" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
                PV
              </div>
              <div className="flex-1">
                <h3 className="text-xl font-bold text-foreground mb-1" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>Prince Verma</h3>
                <p className="text-primary text-sm font-medium mb-1">25/SWE/24</p>
                <p className="text-muted-foreground text-sm mb-4">Software Engineering Branch · DTU Delhi · Capstone Project 2026</p>
                <div className="flex gap-3">
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground bg-muted/60 px-3 py-1.5 rounded-full border border-border">
                    <Globe className="w-3 h-3" /> DTU Delhi
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground bg-muted/60 px-3 py-1.5 rounded-full border border-border">
                    <Mail className="w-3 h-3" /> SWE Branch
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground bg-muted/60 px-3 py-1.5 rounded-full border border-border">
                    <Github className="w-3 h-3" /> 2026 Batch
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Tech stack */}
          <div className="glass-card rounded-2xl p-8 mb-12">
            <h2 className="text-lg font-semibold mb-6 text-foreground">Tech Stack</h2>
            <div className="flex flex-wrap gap-3">
              {stack.map((s) => (
                <div key={s.name} className="px-4 py-2 rounded-full border text-sm font-medium" style={{ borderColor: `${s.color}40`, color: s.color, background: `${s.color}10` }}>
                  {s.name}
                </div>
              ))}
            </div>
          </div>

          {/* Future roadmap */}
          <div className="glass-card rounded-2xl p-8">
            <h2 className="text-lg font-semibold mb-6 text-foreground">Future Roadmap</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {roadmap.map((r, i) => (
                <div key={i} className="p-4 rounded-xl bg-muted/40 border border-border hover:border-primary/30 transition-colors">
                  <r.icon className="w-6 h-6 text-primary mb-2" />
                  <h3 className="font-medium text-foreground text-sm mb-1">{r.title}</h3>
                  <p className="text-xs text-muted-foreground">{r.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      </div>

      <Footer />
    </div>
  );
}
