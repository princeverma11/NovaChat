import { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { useLocation } from "wouter";
import {
  Users, MessageSquare, TrendingUp, UserPlus, Group,
  Ban, Trash2, RefreshCw, ArrowLeft, BarChart3, Search,
  Shield, AlertTriangle, CheckCircle
} from "lucide-react";
import {
  LineChart, Line, BarChart, Bar, ResponsiveContainer, XAxis, YAxis, Tooltip,
  PieChart, Pie, Cell, BarChart as BarChartHoriz
} from "recharts";
import {
  useGetAdminStats, useGetAdminUsers, useGetAdminGroups,
  useGetUserGrowthData, useGetMessagesPerDay, useGetTopActiveUsers,
  useBanUser, useUnbanUser, useAdminDeleteUser, useAdminDeleteGroup,
  getGetAdminStatsQueryKey, getGetAdminUsersQueryKey, getGetAdminGroupsQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Footer } from "@/components/layout/footer";

// ─── Animated Counter ───────────────────────────────────────────────────────
function AnimatedCounter({ target, duration = 1500 }: { target: number; duration?: number }) {
  const [count, setCount] = useState(0);
  const raf = useRef<number>(0);
  useEffect(() => {
    const start = performance.now();
    const animate = (now: number) => {
      const p = Math.min((now - start) / duration, 1);
      setCount(Math.floor(p * target));
      if (p < 1) raf.current = requestAnimationFrame(animate);
    };
    raf.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(raf.current);
  }, [target, duration]);
  return <span>{count.toLocaleString()}</span>;
}

// ─── KPI Card ───────────────────────────────────────────────────────────────
function KpiCard({ title, value, icon: Icon, color }: { title: string; value: number; icon: any; color: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-card rounded-2xl p-5 hover:border-white/10 transition-colors"
      data-testid={`kpi-${title.toLowerCase().replace(/\s+/g, "-")}`}
    >
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">{title}</span>
        <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: `${color}18`, border: `1px solid ${color}30` }}>
          <Icon className="w-4 h-4" style={{ color }} />
        </div>
      </div>
      <div className="text-3xl font-bold text-foreground" style={{ fontFamily: "'Space Grotesk', sans-serif", color }}>
        <AnimatedCounter target={value} />
      </div>
    </motion.div>
  );
}

const CHART_COLORS = ["#3b82f6", "#06b6d4", "#10b981", "#8b5cf6", "#f59e0b"];

const CustomTooltip = ({ active, payload, label }: any) =>
  active && payload?.length ? (
    <div className="glass-card rounded-xl px-3 py-2 text-xs">
      <p className="text-muted-foreground">{label}</p>
      <p className="text-foreground font-semibold">{payload[0]?.value?.toLocaleString()}</p>
    </div>
  ) : null;

// ─── AdminDashboard ─────────────────────────────────────────────────────────
export default function AdminDashboard() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const qc = useQueryClient();
  const [tab, setTab] = useState<"overview" | "users" | "groups">("overview");
  const [userSearch, setUserSearch] = useState("");
  const [userPage, setUserPage] = useState(1);

  const { data: stats } = useGetAdminStats();
  const { data: growthData } = useGetUserGrowthData();
  const { data: msgData } = useGetMessagesPerDay();
  const { data: topUsers } = useGetTopActiveUsers();
  const { data: usersData, isLoading: usersLoading } = useGetAdminUsers(
    { q: userSearch || undefined, page: userPage, limit: 10 },
    { query: { queryKey: getGetAdminUsersQueryKey({ q: userSearch || undefined, page: userPage, limit: 10 }) } }
  );
  const { data: groupsData, isLoading: groupsLoading } = useGetAdminGroups(
    { page: 1, limit: 20 },
    { query: { queryKey: getGetAdminGroupsQueryKey({ page: 1, limit: 20 }) } }
  );

  const banUser = useBanUser();
  const unbanUser = useUnbanUser();
  const deleteUser = useAdminDeleteUser();
  const deleteGroup = useAdminDeleteGroup();

  const handleBan = (id: string, isBanned: boolean) => {
    const mutation = isBanned ? unbanUser : banUser;
    mutation.mutate({ userId: id }, {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getGetAdminUsersQueryKey() });
        toast({ title: isBanned ? "User unbanned" : "User banned" });
      },
    });
  };

  const handleDeleteUser = (id: string) => {
    if (!confirm("Delete this user permanently?")) return;
    deleteUser.mutate({ userId: id }, {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getGetAdminUsersQueryKey() });
        toast({ title: "User deleted" });
      },
    });
  };

  const handleDeleteGroup = (id: string) => {
    if (!confirm("Delete this group permanently?")) return;
    deleteGroup.mutate({ chatId: id }, {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getGetAdminGroupsQueryKey() });
        toast({ title: "Group deleted" });
      },
    });
  };

  const maxMsg = Math.max(...(topUsers?.map((u) => u.messageCount) ?? [1]));

  return (
    <div className="min-h-screen bg-background flex flex-col" data-testid="admin-dashboard">
      <div className="absolute inset-0 bg-[linear-gradient(rgba(59,130,246,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(59,130,246,0.03)_1px,transparent_1px)] bg-[size:44px_44px]" />

      <div className="relative z-10 flex-1 max-w-7xl mx-auto w-full px-4 md:px-6 py-8">

        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <button onClick={() => setLocation("/")} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors" data-testid="button-back">
              <ArrowLeft className="w-4 h-4" /> Chat
            </button>
            <div>
              <h1 className="text-2xl font-bold text-foreground flex items-center gap-2" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
                <Shield className="w-6 h-6 text-primary" /> Admin Dashboard
              </h1>
              <p className="text-xs text-muted-foreground mt-0.5">NovaChat · Control Panel</p>
            </div>
          </div>
          <button
            onClick={() => { qc.invalidateQueries({ queryKey: getGetAdminStatsQueryKey() }); }}
            className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-muted border border-border text-sm text-muted-foreground hover:text-foreground transition-colors"
            data-testid="button-refresh"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 bg-muted/50 rounded-xl p-1 mb-8 w-fit">
          {(["overview", "users", "groups"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              data-testid={`tab-${t}`}
              className={`px-4 py-1.5 rounded-lg text-sm font-medium capitalize transition-all ${
                tab === t ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {/* ── Overview Tab ──────────────────────────────────── */}
        {tab === "overview" && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-8">
            {/* KPI Cards */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              <KpiCard title="Total Users" value={stats?.totalUsers ?? 0} icon={Users} color="#3b82f6" />
              <KpiCard title="Online Now" value={stats?.onlineNow ?? 0} icon={TrendingUp} color="#10b981" />
              <KpiCard title="Messages Today" value={stats?.messagesToday ?? 0} icon={MessageSquare} color="#06b6d4" />
              <KpiCard title="New Signups" value={stats?.newSignupsToday ?? 0} icon={UserPlus} color="#8b5cf6" />
              <KpiCard title="Total Groups" value={stats?.totalGroups ?? 0} icon={Users} color="#f59e0b" />
              <KpiCard title="Total Messages" value={stats?.totalMessages ?? 0} icon={BarChart3} color="#f43f5e" />
            </div>

            {/* Charts row */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* User Growth */}
              <div className="glass-card rounded-2xl p-5">
                <h3 className="text-sm font-semibold text-foreground mb-4">User Growth (30 days)</h3>
                <ResponsiveContainer width="100%" height={180}>
                  <LineChart data={growthData ?? []}>
                    <XAxis dataKey="date" tick={{ fontSize: 10, fill: "#64748b" }} tickFormatter={(v) => v.slice(5)} />
                    <YAxis tick={{ fontSize: 10, fill: "#64748b" }} />
                    <Tooltip content={<CustomTooltip />} />
                    <Line type="monotone" dataKey="count" stroke="#3b82f6" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              {/* Messages per day */}
              <div className="glass-card rounded-2xl p-5">
                <h3 className="text-sm font-semibold text-foreground mb-4">Messages Per Day (30 days)</h3>
                <ResponsiveContainer width="100%" height={180}>
                  <BarChart data={msgData ?? []}>
                    <XAxis dataKey="date" tick={{ fontSize: 10, fill: "#64748b" }} tickFormatter={(v) => v.slice(5)} />
                    <YAxis tick={{ fontSize: 10, fill: "#64748b" }} />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey="count" fill="#06b6d4" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Top Active Users */}
            <div className="glass-card rounded-2xl p-5">
              <h3 className="text-sm font-semibold text-foreground mb-4">Top Active Users</h3>
              {!topUsers?.length ? (
                <p className="text-sm text-muted-foreground text-center py-4">No data yet</p>
              ) : (
                <div className="space-y-3">
                  {topUsers.map((u, i) => (
                    <div key={u.id} className="flex items-center gap-4" data-testid={`top-user-${u.id}`}>
                      <span className="text-xs font-bold text-muted-foreground w-4">{i + 1}</span>
                      <div className="w-8 h-8 rounded-full bg-primary/15 border border-primary/25 flex items-center justify-center text-xs font-bold text-primary flex-shrink-0">
                        {u.name.slice(0, 2).toUpperCase()}
                      </div>
                      <span className="text-sm text-foreground w-36 truncate">{u.name}</span>
                      <div className="flex-1 bg-muted rounded-full h-2">
                        <div
                          className="h-2 rounded-full transition-all duration-700"
                          style={{ width: `${(u.messageCount / maxMsg) * 100}%`, background: CHART_COLORS[i % CHART_COLORS.length] }}
                        />
                      </div>
                      <span className="text-xs text-muted-foreground w-16 text-right">{u.messageCount} msgs</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}

        {/* ── Users Tab ─────────────────────────────────────── */}
        {tab === "users" && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <div className="flex items-center gap-3 mb-6">
              <div className="relative flex-1 max-w-sm">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                <input
                  value={userSearch}
                  onChange={(e) => { setUserSearch(e.target.value); setUserPage(1); }}
                  placeholder="Search users…"
                  data-testid="input-user-search"
                  className="w-full pl-9 pr-4 py-2 bg-muted/50 border border-border rounded-xl text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all"
                />
              </div>
              <span className="text-sm text-muted-foreground">{usersData?.total ?? 0} users</span>
            </div>

            <div className="glass-card rounded-2xl overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">User</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider hidden sm:table-cell">Role</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider hidden md:table-cell">Status</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider hidden lg:table-cell">Messages</th>
                    <th className="text-right px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {usersLoading ? (
                    [...Array(5)].map((_, i) => (
                      <tr key={i} className="border-b border-border/50">
                        <td colSpan={5} className="px-4 py-3">
                          <div className="h-8 bg-muted rounded animate-pulse" />
                        </td>
                      </tr>
                    ))
                  ) : usersData?.users.length === 0 ? (
                    <tr><td colSpan={5} className="px-4 py-8 text-center text-muted-foreground text-sm">No users found</td></tr>
                  ) : (
                    usersData?.users.map((u) => (
                      <tr key={u.id} className="border-b border-border/40 hover:bg-muted/30 transition-colors" data-testid={`user-row-${u.id}`}>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-primary/15 border border-primary/25 flex items-center justify-center text-xs font-bold text-primary flex-shrink-0">
                              {u.name.slice(0, 2).toUpperCase()}
                            </div>
                            <div>
                              <p className="font-medium text-foreground text-sm">{u.name}</p>
                              <p className="text-xs text-muted-foreground">{u.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 hidden sm:table-cell">
                          <span className={`text-xs px-2 py-0.5 rounded-full border capitalize ${u.role === "admin" ? "border-primary/30 text-primary bg-primary/10" : "border-border text-muted-foreground bg-muted/50"}`}>
                            {u.role}
                          </span>
                        </td>
                        <td className="px-4 py-3 hidden md:table-cell">
                          <div className="flex items-center gap-2">
                            {u.isBanned ? (
                              <span className="text-xs text-destructive flex items-center gap-1"><AlertTriangle className="w-3 h-3" /> Banned</span>
                            ) : (
                              <span className="text-xs text-emerald-400 flex items-center gap-1"><CheckCircle className="w-3 h-3" /> Active</span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3 hidden lg:table-cell text-sm text-muted-foreground">{u.messageCount}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1 justify-end">
                            <button
                              onClick={() => handleBan(u.id, u.isBanned)}
                              title={u.isBanned ? "Unban" : "Ban"}
                              data-testid={`button-ban-${u.id}`}
                              className={`p-1.5 rounded-lg transition-colors ${u.isBanned ? "text-emerald-400 hover:bg-emerald-400/10" : "text-amber-400 hover:bg-amber-400/10"}`}
                            >
                              <Ban className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteUser(u.id)}
                              title="Delete user"
                              data-testid={`button-delete-${u.id}`}
                              className="p-1.5 rounded-lg text-destructive hover:bg-destructive/10 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>

              {/* Pagination */}
              {(usersData?.pages ?? 0) > 1 && (
                <div className="flex items-center justify-between px-4 py-3 border-t border-border">
                  <button onClick={() => setUserPage((p) => Math.max(1, p - 1))} disabled={userPage === 1} className="px-3 py-1.5 rounded-lg bg-muted text-sm text-foreground disabled:opacity-40 transition-colors hover:bg-muted/80" data-testid="button-prev-page">
                    Previous
                  </button>
                  <span className="text-xs text-muted-foreground">Page {userPage} of {usersData?.pages}</span>
                  <button onClick={() => setUserPage((p) => Math.min(usersData?.pages ?? 1, p + 1))} disabled={userPage === (usersData?.pages ?? 1)} className="px-3 py-1.5 rounded-lg bg-muted text-sm text-foreground disabled:opacity-40 transition-colors hover:bg-muted/80" data-testid="button-next-page">
                    Next
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        )}

        {/* ── Groups Tab ────────────────────────────────────── */}
        {tab === "groups" && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <div className="flex items-center justify-between mb-6">
              <span className="text-sm text-muted-foreground">{groupsData?.total ?? 0} groups</span>
            </div>
            <div className="glass-card rounded-2xl overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Group</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider hidden sm:table-cell">Admin</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider hidden md:table-cell">Members</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider hidden md:table-cell">Messages</th>
                    <th className="text-right px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {groupsLoading ? (
                    [...Array(5)].map((_, i) => (
                      <tr key={i} className="border-b border-border/50">
                        <td colSpan={5} className="px-4 py-3"><div className="h-8 bg-muted rounded animate-pulse" /></td>
                      </tr>
                    ))
                  ) : !groupsData?.groups.length ? (
                    <tr><td colSpan={5} className="px-4 py-8 text-center text-muted-foreground text-sm">No groups found</td></tr>
                  ) : (
                    groupsData.groups.map((g) => (
                      <tr key={g.id} className="border-b border-border/40 hover:bg-muted/30 transition-colors" data-testid={`group-row-${g.id}`}>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-accent/15 border border-accent/25 flex items-center justify-center">
                              <Users className="w-4 h-4 text-accent" />
                            </div>
                            <div>
                              <p className="font-medium text-foreground text-sm">{g.groupName}</p>
                              <p className="text-xs text-muted-foreground">{new Date(g.createdAt).toLocaleDateString()}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 hidden sm:table-cell text-sm text-muted-foreground">{g.adminName}</td>
                        <td className="px-4 py-3 hidden md:table-cell text-sm text-muted-foreground">{g.memberCount}</td>
                        <td className="px-4 py-3 hidden md:table-cell text-sm text-muted-foreground">{g.messageCount}</td>
                        <td className="px-4 py-3">
                          <div className="flex justify-end">
                            <button onClick={() => handleDeleteGroup(g.id)} data-testid={`button-delete-group-${g.id}`} className="p-1.5 rounded-lg text-destructive hover:bg-destructive/10 transition-colors">
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </motion.div>
        )}
      </div>

      <Footer />
    </div>
  );
}
