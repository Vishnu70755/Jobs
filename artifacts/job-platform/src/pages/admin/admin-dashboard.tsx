import React, { useState, useEffect } from "react";
import {
  Card, CardContent, CardHeader, CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  Users, Activity, ShieldAlert, BarChart3, LayoutDashboard, AlertTriangle,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

type Stat = { label: string; value: number; icon: React.ElementType; color: string };

const STATS: Stat[] = [
  { label: "Total Users", value: 0, icon: Users, color: "text-blue-500" },
  { label: "Active Users", value: 0, icon: Activity, color: "text-emerald-500" },
  { label: "Suspended Users", value: 0, icon: ShieldAlert, color: "text-destructive" },
  { label: "Applications", value: 0, icon: BarChart3, color: "text-purple-500" },
];

export default function AdminDashboard() {
  const [stats, setStats] = useState<{ users: any; applications: any } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/dashboard/stats")
      .then((r) => {
        if (r.status === 403) throw new Error("forbidden");
        if (!r.ok) throw new Error("Failed to load stats");
        return r.json();
      })
      .then((data) => { if (!cancelled) setStats(data); })
      .catch((err) => {
        if (cancelled) return;
        if (err.message === "forbidden") {
          setError("You do not have permission to view the admin dashboard.");
        } else {
          setError(err.message);
        }
      })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  if (loading) {
    return (
      <div className="p-6 space-y-6 max-w-7xl mx-auto w-full">
        <h1 className="text-3xl font-bold tracking-tight">Admin Dashboard</h1>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {STATS.map((s) => (
            <Card key={s.label}><CardContent className="p-4"><Skeleton className="h-8 w-32" /><Skeleton className="h-4 w-24 mt-2" /></CardContent></Card>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 max-w-xl mx-auto">
        <div className="border border-destructive bg-destructive/10 text-destructive rounded-lg p-4 flex items-center gap-3">
          <AlertTriangle className="w-5 h-5" />
          <div>{error}</div>
        </div>
      </div>
    );
  }

  const users = stats?.users ?? {};
  const apps = stats?.applications ?? {};

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto w-full">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Admin Dashboard</h1>
        <p className="text-muted-foreground mt-1">Platform overview and key metrics.</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { ...STATS[0], value: users.total ?? 0 },
          { ...STATS[1], value: users.active ?? 0 },
          { ...STATS[2], value: users.suspended ?? 0 },
          { ...STATS[3], value: apps.total ?? 0 },
        ].map((stat, i) => {
          const Icon = stat.icon;
          return (
            <Card key={i}>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">{stat.label}</CardTitle>
                <Icon className="w-4 h-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className={`text-2xl font-bold ${stat.color}`}>{stat.value}</div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle className="text-base">User Activity</CardTitle></CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Unique logins: <span className="text-foreground font-medium">{users.uniqueLogins ?? 0}</span><br />
              Total login sessions: <span className="text-foreground font-medium">{users.totalLoginSessions ?? 0}</span><br />
              New today: <span className="text-foreground font-medium">{users.newToday ?? 0}</span><br />
              New this week: <span className="text-foreground font-medium">{users.newThisWeek ?? 0}</span><br />
              New this month: <span className="text-foreground font-medium">{users.newThisMonth ?? 0}</span>
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-base">Quick Actions</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            <p className="text-sm text-muted-foreground">Manage users, review activity, and configure temporary admins from the sidebar.</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
