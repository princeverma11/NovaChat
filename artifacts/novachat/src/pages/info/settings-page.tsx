import { useState } from "react";
import { motion } from "framer-motion";
import { useLocation } from "wouter";
import { ArrowLeft, Sun, Moon, Bell, BellOff, User, Save } from "lucide-react";
import { useTheme } from "@/contexts/theme-context";
import { useAuth } from "@/contexts/auth-context";
import { useUpdateProfile, getGetMeQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Footer } from "@/components/layout/footer";

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const qc = useQueryClient();
  const updateProfile = useUpdateProfile();

  const [name, setName] = useState(user?.name ?? "");
  const [bio, setBio] = useState(user?.bio ?? "");

  const handleSave = () => {
    if (!user) return;
    updateProfile.mutate(
      { userId: user.id, data: { name, bio } },
      {
        onSuccess: () => {
          qc.invalidateQueries({ queryKey: getGetMeQueryKey() });
          toast({ title: "Profile updated" });
        },
        onError: () => toast({ title: "Update failed", variant: "destructive" }),
      }
    );
  };

  return (
    <div className="min-h-screen bg-background flex flex-col" data-testid="settings-page">
      <div className="relative z-10 flex-1 max-w-2xl mx-auto w-full px-6 py-12">
        <button onClick={() => setLocation("/")} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-8 transition-colors" data-testid="button-back">
          <ArrowLeft className="w-4 h-4" /> Back to Chat
        </button>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
          <div>
            <h1 className="text-3xl font-bold text-foreground" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>Settings</h1>
            <p className="text-muted-foreground mt-1 text-sm">Manage your profile and preferences</p>
          </div>

          {/* Profile section */}
          <div className="glass-card rounded-2xl p-6 space-y-4">
            <h2 className="text-sm font-semibold text-foreground uppercase tracking-wider flex items-center gap-2">
              <User className="w-4 h-4 text-primary" /> Profile
            </h2>
            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">Display Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                data-testid="input-name"
                className="w-full px-4 py-2.5 bg-muted/50 border border-border rounded-xl text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">Bio</label>
              <textarea
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                rows={3}
                data-testid="input-bio"
                placeholder="Tell people about yourself…"
                className="w-full px-4 py-2.5 bg-muted/50 border border-border rounded-xl text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all resize-none"
              />
            </div>
            <button
              onClick={handleSave}
              disabled={updateProfile.isPending}
              data-testid="button-save-profile"
              className="flex items-center gap-2 px-5 py-2 bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl text-sm font-semibold transition-all disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              {updateProfile.isPending ? "Saving…" : "Save Changes"}
            </button>
          </div>

          {/* Theme section */}
          <div className="glass-card rounded-2xl p-6">
            <h2 className="text-sm font-semibold text-foreground uppercase tracking-wider flex items-center gap-2 mb-4">
              <Sun className="w-4 h-4 text-primary" /> Appearance
            </h2>
            <div className="flex rounded-xl bg-muted/50 p-1 max-w-xs">
              {(["dark", "light"] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setTheme(t)}
                  data-testid={`theme-${t}`}
                  className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                    theme === t ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {t === "dark" ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
                  {t === "dark" ? "Dark" : "Light"}
                </button>
              ))}
            </div>
          </div>

          {/* Notifications section */}
          <div className="glass-card rounded-2xl p-6">
            <h2 className="text-sm font-semibold text-foreground uppercase tracking-wider flex items-center gap-2 mb-4">
              <Bell className="w-4 h-4 text-primary" /> Notifications
            </h2>
            <div className="space-y-3">
              {[
                { label: "Message notifications", desc: "Get notified for new messages" },
                { label: "Friend requests", desc: "Get notified for new friend requests" },
                { label: "Group mentions", desc: "Get notified when mentioned in groups" },
              ].map((item, i) => (
                <div key={i} className="flex items-center justify-between py-2">
                  <div>
                    <p className="text-sm font-medium text-foreground">{item.label}</p>
                    <p className="text-xs text-muted-foreground">{item.desc}</p>
                  </div>
                  <button
                    data-testid={`toggle-notification-${i}`}
                    className="w-10 h-6 rounded-full bg-primary flex items-center px-1 transition-all"
                  >
                    <div className="w-4 h-4 rounded-full bg-white shadow-sm translate-x-4 transition-transform" />
                  </button>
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
