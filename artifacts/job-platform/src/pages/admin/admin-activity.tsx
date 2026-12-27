import React, { useState, useEffect } from "react";
import { customFetch } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Activity, FileText, Clock } from "lucide-react";
import { AlertTriangle } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export default function AdminActivity() {
  const [activities, setActivities] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [userId, setUserId] = useState("");
  const [eventType, setEventType] = useState("");
  const [feature, setFeature] = useState("");

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams();
    if (userId) params.set("userId", userId);
    if (eventType) params.set("eventType", eventType);
    if (feature) params.set("feature", feature);

    customFetch<{ activities: any[] }>(`/api/admin/activity?${params.toString()}`)
      .then((data) => { if (!cancelled) setActivities(data.activities ?? []); })
      .catch((err) => {
        if (cancelled) return;
        if ((err as any)?.status === 403) {
          setError("You do not have permission to view activity.");
        } else {
          setError(err instanceof Error ? err.message : "Failed to load activity");
        }
      })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [userId, eventType, feature]);

  const handleExport = async () => {
    try {
      const blob = await customFetch<Blob>("/api/admin/activity/export", { responseType: "blob" });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "activity-export.csv";
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      if ((err as any)?.status === 403) {
        setError("You do not have permission to export activity.");
      } else {
        setError("Failed to export activity");
      }
    }
  };

  if (loading) {
    return (
      <div className="p-6 max-w-7xl mx-auto w-full">
        <h1 className="text-3xl font-bold tracking-tight">User Activity</h1>
        <div className="mt-4 flex gap-4">
          <div className="h-32 w-full"><div className="animate-pulse rounded-md bg-muted" /></div>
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
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">User Activity</h1>
          <p className="text-muted-foreground mt-1">View and export user activity logs.</p>
        </div>
        <div className="flex gap-2">
          <Button onClick={handleExport}><FileText className="w-4 h-4 mr-2" /> Export CSV</Button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div className="flex gap-2">
          <Input placeholder="Filter by user ID" value={userId} onChange={(e) => setUserId(e.target.value)} className="w-64" />
        </div>
        <div className="flex gap-2">
          <Input placeholder="Filter by event type" value={eventType} onChange={(e) => setEventType(e.target.value)} className="w-64" />
        </div>
        <div className="flex gap-2">
          <Input placeholder="Filter by feature" value={feature} onChange={(e) => setFeature(e.target.value)} className="w-64" />
        </div>
        <div className="flex items-end">
          <Button variant="outline" onClick={() => { setUserId(""); setEventType(""); setFeature(""); }}>Clear</Button>
        </div>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>User ID</TableHead>
            <TableHead className="text-center">Event</TableHead>
            <TableHead className="text-center">Feature</TableHead>
            <TableHead className="text-center">Resource</TableHead>
            <TableHead className="text-center">Session</TableHead>
            <TableHead className="text-right">Time</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {activities.map((a: any) => (
            <TableRow key={a.id}>
              <TableCell>{a.userId}</TableCell>
              <TableCell className="text-center"><Badge variant="outline">{a.eventType}</Badge></TableCell>
              <TableCell className="text-center">{a.feature}</TableCell>
              <TableCell className="text-center">{a.resourceId ?? "-"}</TableCell>
              <TableCell className="text-center">{a.sessionId ?? "-"}</TableCell>
              <TableCell className="text-right text-xs text-muted-foreground">{new Date(a.createdAt).toLocaleString()}</TableCell>
            </TableRow>
          ))}
          {activities.length === 0 && (
            <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground">No activity logs found</TableCell></TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
}
