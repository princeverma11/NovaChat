import { motion } from "framer-motion";
import { useLocation } from "wouter";
import { ArrowLeft, MessageCircle, UserPlus } from "lucide-react";
import { useGetUserById, getGetUserByIdQueryKey, useCreateChat, useGetChats, getGetChatsQueryKey, useSendFriendRequest } from "@workspace/api-client-react";
import { useAuth } from "@/contexts/auth-context";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { Footer } from "@/components/layout/footer";

interface ProfilePageProps { userId: string; }

export default function ProfilePage({ userId }: ProfilePageProps) {
  const [, setLocation] = useLocation();
  const { user: me } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();

  const { data: profile, isLoading } = useGetUserById(userId, { query: { queryKey: getGetUserByIdQueryKey(userId) } });
  const createChat = useCreateChat();
  const sendFr = useSendFriendRequest();

  const handleMessage = () => {
    createChat.mutate(
      { data: { participantIds: [userId] } },
      {
        onSuccess: (chat) => {
          qc.invalidateQueries({ queryKey: getGetChatsQueryKey() });
          setLocation("/");
        },
        onError: () => toast({ title: "Could not open chat", variant: "destructive" }),
      }
    );
  };

  const handleAddFriend = () => {
    sendFr.mutate(
      { data: { receiverId: userId } },
      {
        onSuccess: () => toast({ title: "Friend request sent" }),
        onError: () => toast({ title: "Could not send request", variant: "destructive" }),
      }
    );
  };

  if (isLoading) return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="w-8 h-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
    </div>
  );

  if (!profile) return (
    <div className="min-h-screen bg-background flex items-center justify-center text-muted-foreground">User not found</div>
  );

  const initials = profile.name.split(" ").map((w: string) => w[0]).join("").toUpperCase().slice(0, 2);
  const statusColor = profile.status === "online" ? "#10b981" : profile.status === "away" ? "#f59e0b" : "#6b7280";

  return (
    <div className="min-h-screen bg-background flex flex-col" data-testid="profile-page">
      <div className="relative z-10 flex-1 max-w-2xl mx-auto w-full px-6 py-12">
        <button onClick={() => setLocation("/")} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-8 transition-colors" data-testid="button-back">
          <ArrowLeft className="w-4 h-4" /> Back
        </button>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <div className="glass-card rounded-2xl p-8">
            <div className="flex flex-col sm:flex-row gap-6 items-start sm:items-center mb-8">
              <div className="relative">
                {profile.avatar ? (
                  <img src={profile.avatar} alt={profile.name} className="w-20 h-20 rounded-2xl object-cover" />
                ) : (
                  <div className="w-20 h-20 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-2xl font-bold text-primary">
                    {initials}
                  </div>
                )}
                <div className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-background online-dot" style={{ backgroundColor: statusColor }} />
              </div>

              <div className="flex-1">
                <h1 className="text-2xl font-bold text-foreground mb-1" style={{ fontFamily: "'Space Grotesk', sans-serif" }} data-testid="text-username">
                  {profile.name}
                </h1>
                <p className="text-sm text-muted-foreground mb-1">{profile.email}</p>
                <div className="flex items-center gap-2">
                  <span className="text-xs px-2 py-0.5 rounded-full border" style={{ borderColor: `${statusColor}40`, color: statusColor, background: `${statusColor}15` }}>
                    {profile.status}
                  </span>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-muted border border-border text-muted-foreground capitalize">
                    {profile.role}
                  </span>
                </div>
              </div>

              {me?.id !== userId && (
                <div className="flex gap-3">
                  <button onClick={handleMessage} data-testid="button-message" className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-xl text-sm font-medium transition-all hover:bg-primary/90">
                    <MessageCircle className="w-4 h-4" /> Message
                  </button>
                  <button onClick={handleAddFriend} data-testid="button-add-friend" className="flex items-center gap-2 px-4 py-2 bg-muted border border-border text-foreground rounded-xl text-sm font-medium transition-all hover:bg-accent/10">
                    <UserPlus className="w-4 h-4" /> Add Friend
                  </button>
                </div>
              )}
            </div>

            {profile.bio && (
              <div className="mt-4 p-4 rounded-xl bg-muted/40 border border-border">
                <p className="text-sm font-medium text-foreground mb-1">Bio</p>
                <p className="text-sm text-muted-foreground" data-testid="text-bio">{profile.bio}</p>
              </div>
            )}

            <div className="mt-4 text-xs text-muted-foreground/60">
              Member since {new Date(profile.createdAt).toLocaleDateString("en-US", { month: "long", year: "numeric" })}
            </div>
          </div>
        </motion.div>
      </div>
      <Footer />
    </div>
  );
}
