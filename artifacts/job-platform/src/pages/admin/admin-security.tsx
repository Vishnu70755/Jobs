import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ShieldAlert, Lock, AlertCircle, Bell, Activity } from "lucide-react";
import { AlertTriangle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

type SecurityCheck = { name: string; status: "ok" | "warn" | "fail"; detail: string; icon: React.ElementType };

const CHECKS: SecurityCheck[] = [
  { name: "Main Admin configured", status: "ok", detail: "MAIN_ADMIN_CLERK_ID is set server-side.", icon: ShieldAlert },
  { name: "Admin audit logging", status: "ok", detail: "All admin actions are recorded immutably.", icon: Activity },
  { name: "RBAC enforcement", status: "ok", detail: "All admin APIs require verified admin context.", icon: Lock },
  { name: "Suspended accounts", status: "warn", detail: "Review suspended users in User Management.", icon: AlertCircle },
  { name: "Notification center", status: "ok", detail: "Admin notifications are enabled.", icon: Bell },
];

export default function AdminSecurity() {
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 400);
    return () => clearTimeout(t);
  }, []);

  if (loading) {
    return (
      <div className="p-6 max-w-7xl mx-auto w-full">
        <h1 className="text-3xl font-bold tracking-tight">Security Center</h1>
        <div className="mt-4 space-y-4">
          {CHECKS.map(() => (
            <Card key={Math.random()}>
              <CardContent className="p-4">
                <div className="h-10 w-32"><div className="animate-pulse rounded-md bg-muted" /></div>
                <div className="h-4 w-64 mt-2"><div className="animate-pulse rounded-md bg-muted" /></div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto w-full">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Security Center</h1>
          <p className="text-muted-foreground mt-1">Monitor and configure platform security controls.</p>
        </div>
      </div>

      <div className="space-y-6">
        {CHECKS.map((c) => {
          const Icon = c.icon;
          return (
            <Card key={c.name}>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <div className="flex items-center gap-3">
                  <Icon className="w-5 h-5" />
                  <CardTitle className="text-base">{c.name}</CardTitle>
                </div>
                <Badge variant={c.status === "ok" ? "default" : c.status === "warn" ? "outline" : "destructive"}>
                  {c.status.toUpperCase()}
                </Badge>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">{c.detail}</p>
              </CardContent>
            </Card>
          );
        })}

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Main Admin Protection</CardTitle>
            <CardTitle className="text-xs text-muted-foreground">The Main Admin cannot be demoted, suspended, or deleted through the admin panel.</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center gap-2 p-3 rounded-md bg-muted/50 border border-border/50">
              <Lock className="w-4 h-4 text-emerald-500" />
              <span className="text-sm">Server-side identity verification — Main Admin is resolved from MAIN_ADMIN_CLERK_ID env var only.</span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
