import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useLocation } from "wouter";
import {
  MessageSquare, Search, Plus, Settings, LogOut, Users, LayoutGrid,
  Send, Smile, Paperclip, MoreVertical, Phone, Video, ArrowLeft,
  Check, CheckCheck, Moon, Sun, Info, UserCircle, Shield
} from "lucide-react";
import {
  useGetChats, useGetMessages, useSendMessage, useMarkChatRead, useGetUsers,
  useCreateChat, useLogout, getGetChatsQueryKey, getGetMessagesQueryKey,
} from "@workspace/api-client-react";
import type { Chat, Message, User } from "@workspace/api-client-react";
import { useAuth } from "@/contexts/auth-context";
import { useTheme } from "@/contexts/theme-context";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Footer } from "@/components/layout/footer";

// ─── helpers ────────────────────────────────────────────────────────────────

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function formatDate(iso: string) {
  const d = new Date(iso);
  const now = new Date();
  if (d.toDateString() === now.toDateString()) return "Today";
  const y = new Date(now); y.setDate(now.getDate() - 1);
  if (d.toDateString() === y.toDateString()) return "Yesterday";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function getInitials(name: string) {
  return name.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2);
}

function getOtherParticipant(chat: Chat, myId: string) {
  return chat.participants.find((p) => p.id !== myId) ?? chat.participants[0];
}

// ─── Avatar ─────────────────────────────────────────────────────────────────

function Avatar({ user, size = "md", showStatus = false }: { user: User; size?: "sm" | "md" | "lg"; showStatus?: boolean }) {
  const sz = size === "sm" ? "w-8 h-8 text-xs" : size === "lg" ? "w-12 h-12 text-base" : "w-10 h-10 text-sm";
  const statusColor = user.status === "online" ? "#10b981" : user.status === "away" ? "#f59e0b" : "#6b7280";
  return (
    <div className="relative flex-shrink-0">
      {user.avatar ? (
        <img src={user.avatar} alt={user.name} className={`${sz} rounded-full object-cover`} />
      ) : (
        <div className={`${sz} rounded-full bg-primary/15 border border-primary/25 flex items-center justify-center font-semibold text-primary`}>
          {getInitials(user.name)}
        </div>
      )}
      {showStatus && (
        <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-background online-dot" style={{ backgroundColor: statusColor }} />
      )}
    </div>
  );
}

// ─── StatusIcon ─────────────────────────────────────────────────────────────

function StatusIcon({ status }: { status: string }) {
  if (status === "read") return <CheckCheck className="w-3.5 h-3.5 text-primary" />;
  if (status === "delivered") return <CheckCheck className="w-3.5 h-3.5 text-muted-foreground" />;
  return <Check className="w-3.5 h-3.5 text-muted-foreground" />;
}

// ─── ChatPage ───────────────────────────────────────────────────────────────

export default function ChatPage() {
  const { user: me, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const qc = useQueryClient();

  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [messageText, setMessageText] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [showSearch, setShowSearch] = useState(false);
  const [showNewChat, setShowNewChat] = useState(false);
  const [mobileView, setMobileView] = useState<"list" | "chat">("list");
  const [reactions, setReactions] = useState<Record<string, boolean>>({});

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { data: chats = [], isLoading: chatsLoading } = useGetChats();
  const { data: msgData, isLoading: msgsLoading } = useGetMessages(activeChatId ?? "", {
    query: { enabled: !!activeChatId, queryKey: getGetMessagesQueryKey(activeChatId ?? "") },
  });
  const { data: searchResults } = useGetUsers(
    { q: searchQuery },
    { query: { enabled: showNewChat && searchQuery.length > 1 } }
  );

  const sendMsg = useSendMessage();
  const markRead = useMarkChatRead();
  const createChat = useCreateChat();
  const logoutMutation = useLogout();

  const messages: Message[] = msgData?.messages ?? [];
  const activeChat = chats.find((c) => c.id === activeChatId);

  // Auto-scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  // Mark as read when opening chat
  useEffect(() => {
    if (activeChatId) {
      markRead.mutate({ chatId: activeChatId }, {
        onSuccess: () => qc.invalidateQueries({ queryKey: getGetChatsQueryKey() }),
      });
    }
  }, [activeChatId]);

  const handleSend = () => {
    if (!messageText.trim() || !activeChatId) return;
    sendMsg.mutate(
      { chatId: activeChatId, data: { content: messageText.trim() } },
      {
        onSuccess: () => {
          qc.invalidateQueries({ queryKey: getGetMessagesQueryKey(activeChatId) });
          qc.invalidateQueries({ queryKey: getGetChatsQueryKey() });
          setMessageText("");
        },
        onError: () => toast({ title: "Failed to send", variant: "destructive" }),
      }
    );
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); }
  };

  const handleSelectChat = (id: string) => {
    setActiveChatId(id);
    setMobileView("chat");
  };

  const handleStartChat = (userId: string) => {
    createChat.mutate(
      { data: { participantIds: [userId] } },
      {
        onSuccess: (chat) => {
          qc.invalidateQueries({ queryKey: getGetChatsQueryKey() });
          setActiveChatId(chat.id);
          setShowNewChat(false);
          setSearchQuery("");
          setMobileView("chat");
        },
      }
    );
  };

  const handleLogout = () => {
    logoutMutation.mutate(undefined, { onSuccess: () => { logout(); setLocation("/login"); } });
  };

  // Group messages by date
  const grouped: { date: string; msgs: Message[] }[] = [];
  messages.forEach((m) => {
    const d = formatDate(m.createdAt);
    const last = grouped[grouped.length - 1];
    if (last?.date === d) last.msgs.push(m);
    else grouped.push({ date: d, msgs: [m] });
  });

  return (
    <div className="h-screen bg-background flex flex-col overflow-hidden" data-testid="chat-page">
      <div className="flex flex-1 overflow-hidden">

        {/* ── Sidebar ─────────────────────────────────────────── */}
        <aside className={`w-80 flex-shrink-0 border-r border-border flex flex-col ${mobileView === "chat" ? "hidden md:flex" : "flex"} md:flex`}>
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-4 border-b border-border">
            <div className="flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-primary" />
              <span className="font-bold text-foreground" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>NovaChat</span>
            </div>
            <div className="flex items-center gap-1">
              <button onClick={() => setTheme(theme === "dark" ? "light" : "dark")} className="p-2 rounded-lg hover:bg-muted transition-colors text-muted-foreground hover:text-foreground" data-testid="button-theme-toggle">
                {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
              <button onClick={() => setShowSearch(!showSearch)} className="p-2 rounded-lg hover:bg-muted transition-colors text-muted-foreground hover:text-foreground" data-testid="button-search">
                <Search className="w-4 h-4" />
              </button>
              <button onClick={() => setShowNewChat(!showNewChat)} className="p-2 rounded-lg hover:bg-muted transition-colors text-muted-foreground hover:text-foreground" data-testid="button-new-chat">
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Search bar */}
          <AnimatePresence>
            {(showSearch || showNewChat) && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden border-b border-border">
                <div className="px-4 py-3">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                    <input
                      autoFocus
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={showNewChat ? "Search users to message…" : "Search chats…"}
                      data-testid="input-search"
                      className="w-full pl-9 pr-4 py-2 bg-muted/50 border border-border rounded-xl text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all"
                    />
                  </div>
                  {/* New chat search results */}
                  {showNewChat && searchResults?.users.length ? (
                    <div className="mt-2 space-y-1">
                      {searchResults.users.slice(0, 5).map((u) => (
                        <button key={u.id} onClick={() => handleStartChat(u.id)} data-testid={`user-result-${u.id}`} className="w-full flex items-center gap-3 p-2 rounded-xl hover:bg-muted transition-colors text-left">
                          <Avatar user={u} size="sm" showStatus />
                          <div>
                            <p className="text-sm font-medium text-foreground">{u.name}</p>
                            <p className="text-xs text-muted-foreground">{u.email}</p>
                          </div>
                        </button>
                      ))}
                    </div>
                  ) : null}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Chat list */}
          <div className="flex-1 overflow-y-auto py-2">
            {chatsLoading ? (
              <div className="space-y-2 px-3">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="flex items-center gap-3 p-3 rounded-xl">
                    <div className="w-10 h-10 rounded-full bg-muted animate-pulse" />
                    <div className="flex-1 space-y-2">
                      <div className="h-3 bg-muted rounded animate-pulse w-3/4" />
                      <div className="h-2.5 bg-muted rounded animate-pulse w-1/2" />
                    </div>
                  </div>
                ))}
              </div>
            ) : chats.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center px-6 py-12">
                <MessageSquare className="w-12 h-12 text-muted-foreground/30 mb-3" />
                <p className="text-sm text-muted-foreground">No conversations yet</p>
                <p className="text-xs text-muted-foreground/60 mt-1">Click + to start chatting</p>
              </div>
            ) : (
              chats.map((chat) => {
                const other = chat.isGroup ? null : getOtherParticipant(chat, me?.id ?? "");
                const name = chat.isGroup ? (chat.groupName ?? "Group Chat") : (other?.name ?? "Unknown");
                const isActive = chat.id === activeChatId;
                const lastMsg = chat.lastMessage;

                return (
                  <button
                    key={chat.id}
                    onClick={() => handleSelectChat(chat.id)}
                    data-testid={`chat-item-${chat.id}`}
                    className={`w-full flex items-center gap-3 px-3 py-3 mx-2 rounded-xl transition-all duration-150 ${
                      isActive ? "bg-primary/10 border border-primary/15" : "hover:bg-muted/60"
                    }`}
                    style={{ width: "calc(100% - 16px)" }}
                  >
                    {chat.isGroup ? (
                      <div className="w-10 h-10 rounded-full bg-accent/15 border border-accent/25 flex items-center justify-center flex-shrink-0">
                        <Users className="w-4 h-4 text-accent" />
                      </div>
                    ) : other ? (
                      <Avatar user={other} showStatus />
                    ) : null}

                    <div className="flex-1 min-w-0 text-left">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-semibold text-foreground truncate">{name}</p>
                        <div className="flex items-center gap-1 flex-shrink-0 ml-1">
                          {lastMsg && <span className="text-xs text-muted-foreground">{formatTime(lastMsg.createdAt)}</span>}
                          {chat.unreadCount > 0 && (
                            <span className="ml-1 min-w-[18px] h-[18px] rounded-full bg-primary text-primary-foreground text-[10px] font-bold flex items-center justify-center px-1" data-testid={`badge-unread-${chat.id}`}>
                              {chat.unreadCount}
                            </span>
                          )}
                        </div>
                      </div>
                      {lastMsg && (
                        <p className="text-xs text-muted-foreground truncate mt-0.5">
                          {lastMsg.senderId === me?.id ? "You: " : ""}{lastMsg.content}
                        </p>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Me / nav footer */}
          <div className="border-t border-border p-3">
            <div className="flex items-center gap-3">
              {me && <Avatar user={me} showStatus />}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">{me?.name}</p>
                <p className="text-xs text-muted-foreground capitalize">{me?.status}</p>
              </div>
              <div className="flex items-center gap-1">
                {me?.role === "admin" && (
                  <button onClick={() => setLocation("/admin")} className="p-1.5 rounded-lg hover:bg-muted transition-colors text-muted-foreground hover:text-foreground" data-testid="button-admin">
                    <Shield className="w-4 h-4" />
                  </button>
                )}
                <button onClick={() => setLocation("/settings")} className="p-1.5 rounded-lg hover:bg-muted transition-colors text-muted-foreground hover:text-foreground" data-testid="button-settings">
                  <Settings className="w-4 h-4" />
                </button>
                <button onClick={() => setLocation("/about")} className="p-1.5 rounded-lg hover:bg-muted transition-colors text-muted-foreground hover:text-foreground" data-testid="button-about">
                  <Info className="w-4 h-4" />
                </button>
                <button onClick={handleLogout} className="p-1.5 rounded-lg hover:bg-muted transition-colors text-muted-foreground hover:text-destructive" data-testid="button-logout">
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </aside>

        {/* ── Main chat area ──────────────────────────────────── */}
        <main className={`flex-1 flex flex-col min-w-0 ${mobileView === "list" ? "hidden md:flex" : "flex"} md:flex`}>
          {!activeChatId ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
              <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.4 }}>
                <div className="w-20 h-20 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center mb-6 mx-auto glow-blue">
                  <MessageSquare className="w-10 h-10 text-primary" />
                </div>
                <h2 className="text-2xl font-bold text-foreground mb-2" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>Select a conversation</h2>
                <p className="text-muted-foreground text-sm max-w-sm">
                  Choose a chat from the sidebar or click <strong>+</strong> to start a new conversation.
                </p>
                <div className="mt-6 grid grid-cols-3 gap-3 max-w-xs mx-auto">
                  <a href="/about" className="flex flex-col items-center gap-1 p-3 rounded-xl bg-muted/40 hover:bg-muted transition-colors text-xs text-muted-foreground hover:text-foreground">
                    <Info className="w-5 h-5" /> About
                  </a>
                  <a href="/architecture" className="flex flex-col items-center gap-1 p-3 rounded-xl bg-muted/40 hover:bg-muted transition-colors text-xs text-muted-foreground hover:text-foreground">
                    <LayoutGrid className="w-5 h-5" /> Arch
                  </a>
                  <a href="/settings" className="flex flex-col items-center gap-1 p-3 rounded-xl bg-muted/40 hover:bg-muted transition-colors text-xs text-muted-foreground hover:text-foreground">
                    <Settings className="w-5 h-5" /> Settings
                  </a>
                </div>
              </motion.div>
            </div>
          ) : (
            <>
              {/* Chat header */}
              <div className="flex items-center gap-3 px-4 py-3 border-b border-border flex-shrink-0">
                <button onClick={() => setMobileView("list")} className="md:hidden p-1.5 rounded-lg hover:bg-muted transition-colors text-muted-foreground" data-testid="button-back-mobile">
                  <ArrowLeft className="w-4 h-4" />
                </button>

                {activeChat && (() => {
                  const other = activeChat.isGroup ? null : getOtherParticipant(activeChat, me?.id ?? "");
                  return (
                    <>
                      {activeChat.isGroup ? (
                        <div className="w-9 h-9 rounded-full bg-accent/15 border border-accent/25 flex items-center justify-center">
                          <Users className="w-4 h-4 text-accent" />
                        </div>
                      ) : other ? <Avatar user={other} showStatus /> : null}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-foreground truncate">
                          {activeChat.isGroup ? (activeChat.groupName ?? "Group Chat") : other?.name}
                        </p>
                        {!activeChat.isGroup && other && (
                          <p className="text-xs text-muted-foreground capitalize">{other.status}</p>
                        )}
                        {activeChat.isGroup && (
                          <p className="text-xs text-muted-foreground">{activeChat.participants.length} members</p>
                        )}
                      </div>
                    </>
                  );
                })()}

                <div className="flex items-center gap-1 ml-auto">
                  <button className="p-2 rounded-lg hover:bg-muted transition-colors text-muted-foreground" data-testid="button-call">
                    <Phone className="w-4 h-4" />
                  </button>
                  <button className="p-2 rounded-lg hover:bg-muted transition-colors text-muted-foreground" data-testid="button-video">
                    <Video className="w-4 h-4" />
                  </button>
                  <button className="p-2 rounded-lg hover:bg-muted transition-colors text-muted-foreground" data-testid="button-more">
                    <MoreVertical className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
                {msgsLoading ? (
                  <div className="flex justify-center pt-8">
                    <div className="w-6 h-6 rounded-full border-2 border-primary border-t-transparent animate-spin" />
                  </div>
                ) : messages.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full text-muted-foreground/50 text-sm">
                    <MessageSquare className="w-10 h-10 mb-2 opacity-30" />
                    No messages yet. Say hello!
                  </div>
                ) : (
                  grouped.map(({ date, msgs }) => (
                    <div key={date}>
                      <div className="flex items-center gap-3 my-4">
                        <div className="flex-1 h-px bg-border" />
                        <span className="text-xs text-muted-foreground px-2">{date}</span>
                        <div className="flex-1 h-px bg-border" />
                      </div>
                      <div className="space-y-1">
                        {msgs.map((msg, idx) => {
                          const isMine = msg.senderId === me?.id;
                          const prevMsg = idx > 0 ? msgs[idx - 1] : null;
                          const showSender = !isMine && (!prevMsg || prevMsg.senderId !== msg.senderId);

                          return (
                            <motion.div
                              key={msg.id}
                              initial={{ opacity: 0, y: 8 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ duration: 0.2 }}
                              className={`flex ${isMine ? "justify-end" : "justify-start"} group`}
                              data-testid={`message-${msg.id}`}
                            >
                              <div className={`max-w-[70%] ${isMine ? "items-end" : "items-start"} flex flex-col`}>
                                {showSender && msg.sender && (
                                  <span className="text-xs text-muted-foreground ml-1 mb-1">{msg.sender.name}</span>
                                )}

                                {/* Reply-to preview */}
                                {msg.replyToMessage && (
                                  <div className={`mb-1 px-3 py-1.5 rounded-lg bg-muted/60 border-l-2 border-primary text-xs text-muted-foreground max-w-full ${isMine ? "self-end" : "self-start"}`}>
                                    <span className="font-medium text-foreground">{msg.replyToMessage.senderName}</span>
                                    <p className="truncate">{msg.replyToMessage.content}</p>
                                  </div>
                                )}

                                <div
                                  className={`relative px-3.5 py-2.5 rounded-2xl text-sm leading-relaxed ${
                                    isMine
                                      ? "bg-primary text-primary-foreground rounded-br-sm"
                                      : "bg-card border border-card-border text-foreground rounded-bl-sm"
                                  }`}
                                >
                                  {msg.content}

                                  {/* Reactions */}
                                  {msg.reactions.length > 0 && (
                                    <div className="flex gap-1 mt-1 flex-wrap">
                                      {msg.reactions.reduce((acc: { emoji: string; count: number }[], r) => {
                                        const ex = acc.find((a) => a.emoji === r.emoji);
                                        if (ex) ex.count++;
                                        else acc.push({ emoji: r.emoji, count: 1 });
                                        return acc;
                                      }, []).map((r) => (
                                        <span key={r.emoji} className="text-xs bg-muted/70 rounded-full px-2 py-0.5 border border-border">{r.emoji} {r.count}</span>
                                      ))}
                                    </div>
                                  )}
                                </div>

                                <div className={`flex items-center gap-1 mt-0.5 ${isMine ? "flex-row-reverse" : ""}`}>
                                  <span className="text-[10px] text-muted-foreground/60">{formatTime(msg.createdAt)}</span>
                                  {isMine && <StatusIcon status={msg.status} />}
                                </div>
                              </div>
                            </motion.div>
                          );
                        })}
                      </div>
                    </div>
                  ))
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Message input */}
              <div className="border-t border-border px-4 py-3 flex-shrink-0">
                <div className="flex items-end gap-2">
                  <button className="p-2 rounded-xl hover:bg-muted transition-colors text-muted-foreground flex-shrink-0" data-testid="button-attach">
                    <Paperclip className="w-4 h-4" />
                  </button>
                  <div className="flex-1 relative">
                    <textarea
                      value={messageText}
                      onChange={(e) => setMessageText(e.target.value)}
                      onKeyDown={handleKeyDown}
                      placeholder="Type a message…"
                      rows={1}
                      data-testid="input-message"
                      className="w-full px-4 py-2.5 bg-muted/50 border border-border rounded-xl text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all resize-none max-h-32"
                      style={{ minHeight: "42px" }}
                    />
                  </div>
                  <button className="p-2 rounded-xl hover:bg-muted transition-colors text-muted-foreground flex-shrink-0" data-testid="button-emoji">
                    <Smile className="w-4 h-4" />
                  </button>
                  <button
                    onClick={handleSend}
                    disabled={!messageText.trim() || sendMsg.isPending}
                    data-testid="button-send"
                    className="p-2.5 bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl transition-all disabled:opacity-40 disabled:cursor-not-allowed flex-shrink-0 glow-blue"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </>
          )}
        </main>
      </div>

      {/* Mobile bottom nav */}
      <div className="md:hidden border-t border-border bg-card/80 backdrop-blur-md flex items-center justify-around px-4 py-2 z-10">
        <button onClick={() => setMobileView("list")} className={`flex flex-col items-center gap-0.5 p-2 rounded-xl transition-colors ${mobileView === "list" ? "text-primary" : "text-muted-foreground"}`} data-testid="mobile-nav-chats">
          <MessageSquare className="w-5 h-5" /><span className="text-[10px]">Chats</span>
        </button>
        <button onClick={() => setLocation("/about")} className="flex flex-col items-center gap-0.5 p-2 rounded-xl transition-colors text-muted-foreground" data-testid="mobile-nav-about">
          <Info className="w-5 h-5" /><span className="text-[10px]">About</span>
        </button>
        <button onClick={() => setLocation("/settings")} className="flex flex-col items-center gap-0.5 p-2 rounded-xl transition-colors text-muted-foreground" data-testid="mobile-nav-settings">
          <Settings className="w-5 h-5" /><span className="text-[10px]">Settings</span>
        </button>
        <button onClick={() => { logout(); setLocation("/login"); }} className="flex flex-col items-center gap-0.5 p-2 rounded-xl transition-colors text-muted-foreground" data-testid="mobile-nav-logout">
          <LogOut className="w-5 h-5" /><span className="text-[10px]">Logout</span>
        </button>
      </div>

      <Footer />
    </div>
  );
}
