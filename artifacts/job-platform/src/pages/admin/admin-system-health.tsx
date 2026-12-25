import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Monitor, Database, Server, ShieldCheck } from "lucide-react";
import { AlertTriangle } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export default function AdminSystemHealth() {
  const [health, setHealth] = useState<any>({ database: "checking", server: "checking", mainAdminConfigured: false, timestamp: "" });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/system/health")
      .then((r) => {
        if (r.status === 403) throw new Error("forbidden");
        if (!r.ok) throw new Error("Failed to load health");
        return r.json();
      })
      .then((data) => { if (!cancelled) setHealth(data); })
      .catch((err) => {
        if (cancelled) return;
        setError(err.message === "forbidden" ? "Main Admin access required to view system health." : err.message);
      })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  if (loading) {
    return (
      <div className="p-6 max-w-7xl mx-auto w-full">
        <h1 className="text-3xl font-bold tracking-tight">System Health</h1>
        <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i}>
              <CardContent className="p-4">
                <div className="h-8 w-32"><div className="animate-pulse rounded-md bg-muted" /></div>
                <div className="h-4 w-24 mt-2"><div className="animate-pulse rounded-md bg-muted" /></div>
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
        <h1 className="text-3xl font-bold tracking-tight">System Health</h1>
        <p className="text-muted-foreground mt-1">Backend service health and configuration status.</p>
      </div>

      <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader><CardTitle className="text-base">Database</CardTitle></CardHeader>
          <CardContent>
            <Badge variant={health.database === "healthy" ? "default" : "destructive"}>
              {health.database}
            </Badge>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-base">Server</CardTitle></CardHeader>
          <CardContent>
            <Badge variant="default">{health.server}</Badge>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-base">Main Admin</CardTitle></CardHeader>
          <CardContent>
            <Badge variant={health.mainAdminConfigured ? "default" : "destructive"}>
              {health.mainAdminConfigured ? "Configured" : "Not Configured"}
            </Badge>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-base">Checked At</CardTitle></CardHeader>
          <CardContent>
            <div className="text-sm text-muted-foreground">{health.timestamp ? new Date(health.timestamp).toLocaleString() : "—"}</div>
          </CardContent>
        </Card>
      </div>

      <div className="mt-6 p-4 rounded-lg border border-border bg-muted/50 text-sm text-muted-foreground">
        <ShieldCheck className="w-4 h-4 mr-2 inline" />
        All health checks run server-side and require Main Admin authentication.
      </div>
    </div>
  );
}
