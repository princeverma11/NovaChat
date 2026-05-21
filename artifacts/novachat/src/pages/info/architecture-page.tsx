import { useState } from "react";
import { motion } from "framer-motion";
import { useLocation } from "wouter";
import { ArrowLeft } from "lucide-react";
import { Footer } from "@/components/layout/footer";

const nodes = [
  { id: "react",   x: 40,  y: 186, label: "React",      sublabel: "Frontend",   color: "#3b82f6", desc: "User interface, state management, real-time UI updates via Socket.io-client" },
  { id: "socket",  x: 240, y: 186, label: "Socket.io",  sublabel: "Real-time",  color: "#06b6d4", desc: "Bi-directional WebSocket events — typing indicators, message delivery, online presence" },
  { id: "express", x: 440, y: 186, label: "Express",    sublabel: "REST API",   color: "#8b5cf6", desc: "JWT auth middleware, RESTful routes for chat, users, messages, and admin endpoints" },
  { id: "mongo",   x: 640, y: 186, label: "MongoDB",    sublabel: "Database",   color: "#10b981", desc: "Document store for users, messages, chats, and friend requests with Mongoose ODM" },
];

const edges = [
  { from: "react",   to: "socket",  label: "emit / on" },
  { from: "socket",  to: "express", label: "events" },
  { from: "express", to: "mongo",   label: "queries" },
];

const nodeMap = Object.fromEntries(nodes.map((n) => [n.id, n]));

const steps = [
  "User types a message in React UI",
  "Socket.io client emits 'message:send' event",
  "Express server receives the event",
  "Message saved to MongoDB via Mongoose",
  "Server broadcasts to recipient's room",
  "Recipient's UI updates in real-time",
];

export default function ArchitecturePage() {
  const [, setLocation] = useLocation();
  const [tooltip, setTooltip] = useState<string | null>(null);

  return (
    <div className="min-h-screen bg-background flex flex-col text-foreground" data-testid="architecture-page">
      <div className="absolute inset-0 bg-[linear-gradient(rgba(59,130,246,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(59,130,246,0.03)_1px,transparent_1px)] bg-[size:44px_44px]" />

      <div className="relative z-10 flex-1 max-w-5xl mx-auto w-full px-6 py-12">
        <button onClick={() => setLocation("/")} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-8 transition-colors" data-testid="button-back">
          <ArrowLeft className="w-4 h-4" /> Back to Chat
        </button>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
          <h1 className="text-4xl font-bold mb-2" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
            System <span className="text-primary">Architecture</span>
          </h1>
          <p className="text-muted-foreground mb-12">End-to-end data flow of NovaChat — from keystroke to delivery.</p>

          {/* SVG Diagram */}
          <div className="glass-card rounded-2xl p-8 mb-8 overflow-x-auto">
            <svg viewBox="0 0 860 420" className="w-full min-w-[760px]" style={{ height: 300 }}>
              {/* Animated connection lines */}
              {edges.map((edge) => {
                const from = nodeMap[edge.from];
                const to = nodeMap[edge.to];
                const x1 = from.x + 170, y1 = from.y + 52;
                const x2 = to.x - 10, y2 = to.y + 52;
                return (
                  <g key={`${edge.from}-${edge.to}`}>
                    <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="rgba(15,23,42,0.15)" strokeWidth="2" />
                    <line
                      x1={x1} y1={y1} x2={x2} y2={y2}
                      stroke={nodeMap[edge.from].color}
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      className="flow-line"
                      style={{ strokeDasharray: 200, animationDelay: `${edges.indexOf(edge) * 0.8}s` }}
                    />
                    {/* Arrow */}
                    <polygon
                      points={`${x2},${y2} ${x2 - 8},${y2 - 5} ${x2 - 8},${y2 + 5}`}
                      fill={nodeMap[edge.from].color}
                      opacity={0.7}
                    />
                    <text x={(x1 + x2) / 2} y={y1 - 8} textAnchor="middle" fill="rgba(15,23,42,0.72)" fontSize="11" fontWeight="600">
                      {edge.label}
                    </text>
                  </g>
                );
              })}

              {/* Nodes */}
              {nodes.map((node) => (
                  <g
                  key={node.id}
                  transform={`translate(${node.x}, ${node.y - 30})`}
                  className="cursor-pointer node-pulse"
                  onMouseEnter={() => setTooltip(node.id)}
                  onMouseLeave={() => setTooltip(null)}
                  data-testid={`node-${node.id}`}
                >
                  <rect x={0} y={0} width={170} height={104} rx={18} fill={`${node.color}28`} stroke={node.color} strokeWidth={2.5} />
                    <text x={85} y={42} textAnchor="middle" fill="#0f172a" fontSize="24" fontWeight="800" fontFamily="Space Grotesk, sans-serif">
                    {node.label}
                  </text>
                    <text x={85} y={68} textAnchor="middle" fill="#334155" fontSize="14" fontWeight="700">
                    {node.sublabel}
                  </text>
                </g>
              ))}
            </svg>
            <div className="mt-4">
              <div className="text-sm font-semibold text-foreground mb-2">Block details</div>
              {tooltip ? (
                <motion.div
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="p-4 rounded-xl bg-muted/70 border border-border text-sm text-foreground"
                >
                  <span className="font-semibold text-foreground">{nodeMap[tooltip].label}: </span>
                  {nodeMap[tooltip].desc}
                </motion.div>
              ) : (
                <div className="p-4 rounded-xl bg-muted/40 border border-border text-sm text-muted-foreground">
                  Hover a block to read what each part does.
                </div>
              )}
            </div>
          </div>

          {/* Data Flow Steps */}
          <div className="glass-card rounded-2xl p-8 mb-8">
              <h2 className="text-lg font-semibold mb-6 text-foreground">Message Data Flow</h2>
            <div className="space-y-3">
              {steps.map((step, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.1 }}
                  className="flex items-start gap-4"
                >
                  <div className="flex-shrink-0 w-7 h-7 rounded-full bg-primary/20 border border-primary/30 flex items-center justify-center text-xs font-bold text-primary">
                    {i + 1}
                  </div>
                  <p className="text-sm text-foreground/85 pt-1">{step}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </motion.div>
      </div>

      <div className="relative z-10 text-center py-4 border-t border-white/5 text-xs text-muted-foreground/60">
        Built by Prince Verma | 25/SWE/24 | DTU Delhi
      </div>
      <Footer />
    </div>
  );
}
