import React, { useState, useEffect } from "react";
import { customFetch } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ShieldAlert, FileText, Clock } from "lucide-react";
import { AlertTriangle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default function AdminAudit() {
  const [logs, setLogs] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit] = useState(50);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams();
    params.set("page", String(page));
    params.set("limit", String(limit));

    customFetch<{ logs: any[]; total: number }>(`/api/admin/audit-logs?${params.toString()}`)
      .then((data) => { if (!cancelled) { setLogs(data.logs ?? []); setTotal(data.total ?? 0); } })
      .catch((err) => {
        if (cancelled) return;
        if ((err as any)?.status === 403) {
          setError("You do not have permission to view audit logs.");
        } else {
          setError(err instanceof Error ? err.message : "Failed to load audit logs");
        }
      })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [page]);

  if (loading) {
    return (
      <div className="p-6 max-w-7xl mx-auto w-full">
        <h1 className="text-3xl font-bold tracking-tight">Audit Logs</h1>
        <div className="mt-4 h-32"><div className="h-full w-full animate-pulse rounded-md bg-muted" /></div>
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
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Audit Logs</h1>
          <p className="text-muted-foreground mt-1">Administrative audit trail of all admin actions.</p>
        </div>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Actor</TableHead>
            <TableHead className="text-center">Role</TableHead>
            <TableHead className="text-center">Action</TableHead>
            <TableHead className="text-center">Target</TableHead>
            <TableHead className="text-center">Success</TableHead>
            <TableHead className="text-right">Time</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {logs.map((l: any) => (
            <TableRow key={l.id}>
              <TableCell>{l.actorId}</TableCell>
              <TableCell className="text-center"><Badge variant="outline">{l.actorRole}</Badge></TableCell>
              <TableCell className="text-center">{l.action}</TableCell>
              <TableCell className="text-center">{l.targetResource ?? "-"}</TableCell>
              <TableCell className="text-center"><Badge variant={l.success ? "default" : "destructive"}>{l.success ? "Yes" : "No"}</Badge></TableCell>
              <TableCell className="text-right text-xs text-muted-foreground">{new Date(l.createdAt).toLocaleString()}</TableCell>
            </TableRow>
          ))}
          {logs.length === 0 && (
            <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground">No audit logs found</TableCell></TableRow>
          )}
        </TableBody>
      </Table>

      <div className="mt-6 flex items-center justify-between">
        <span className="text-sm text-muted-foreground">{logs.length} of {total} entries</span>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" disabled={page === 1} onClick={() => setPage(page - 1)}>Prev</Button>
          <Button variant="outline" size="sm" disabled={page * limit >= total} onClick={() => setPage(page + 1)}>Next</Button>
        </div>
      </div>
    </div>
  );
}
