import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Settings, Bell, Shield, Lock, AlertTriangle } from "lucide-react";

const SETTINGS = [
  { name: "General", desc: "Platform name, base URL, timezone.", icon: Settings },
  { name: "Notifications", desc: "Admin notification preferences.", icon: Bell },
  { name: "Security", desc: "Session policy, password rules.", icon: Shield },
  { name: "Authentication", desc: "Clerk configuration, MFA.", icon: Lock },
];

export default function AdminSettings() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/settings")
      .then((r) => {
        if (r.status === 403) throw new Error("forbidden");
        if (!r.ok) throw new Error("Failed to load settings");
        return r.json();
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err.message === "forbidden" ? "You do not have permission to manage settings." : err.message);
      })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  if (loading) {
    return (
      <div className="p-6 max-w-7xl mx-auto w-full">
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
        <div className="mt-4 space-y-4">
          {SETTINGS.map(() => (
            <Card key={Math.random()}>
              <CardContent className="p-4">
                <div className="h-10 w-48"><div className="animate-pulse rounded-md bg-muted" /></div>
                <div className="h-4 w-64 mt-2"><div className="animate-pulse rounded-md bg-muted" /></div>
              </CardContent>
            </Card>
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

  return (
    <div className="p-6 max-w-7xl mx-auto w-full">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground mt-1">Configure platform settings (settings.manage permission required).</p>
      </div>

      <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
        {SETTINGS.map((s) => {
          const Icon = s.icon;
          return (
            <Card key={s.name}>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <div className="flex items-center gap-3">
                  <Icon className="w-5 h-5 text-muted-foreground" />
                  <CardTitle className="text-base">{s.name}</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">{s.desc}</p>
                <Button variant="outline" className="mt-4">Configure</Button>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="mt-8 p-4 rounded-lg border border-border bg-muted/50 text-sm text-muted-foreground">
        <p>Most settings are managed server-side. Use the backend Admin API to read and update configuration values.</p>
      </div>
    </div>
  );
}
