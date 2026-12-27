import React, { useState, useEffect } from "react";
import { customFetch } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FileText, BarChart3, ClipboardList, AlertTriangle } from "lucide-react";
import { Badge } from "@/components/ui/badge";

const REPORTS = [
  { name: "User Activity Report", desc: "CSV export of all user activity logs.", endpoint: "/api/admin/activity/export", icon: FileText },
  { name: "Applications Report", desc: "Export of all job applications.", endpoint: "/api/admin/reports/export", icon: BarChart3 },
  { name: "Audit Log Report", desc: "Export of administrative audit trail.", endpoint: "/api/admin/audit-logs/export", icon: ClipboardList },
];

export default function AdminReports() {
  const [loading, setLoading] = useState<Record<string, boolean>>({});

  const handleExport = async (endpoint: string, name: string) => {
    setLoading((prev) => ({ ...prev, [endpoint]: true }));
    try {
      const blob = await customFetch<Blob>(endpoint, { responseType: "blob" });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${name.replace(/\s+/g, "-").toLowerCase()}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      if ((err as any)?.status === 403) {
        alert("You do not have permission to export this report.");
      } else {
        alert("Failed to export report");
      }
    } finally {
      setLoading((prev) => ({ ...prev, [endpoint]: false }));
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto w-full">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Reports</h1>
        <p className="text-muted-foreground mt-1">Export platform data as CSV reports.</p>
      </div>

      <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-6">
        {REPORTS.map((r) => (
          <Card key={r.name}>
            <CardHeader>
              <CardTitle className="text-base">{r.name}</CardTitle>
              <p className="text-xs text-muted-foreground mt-1">{r.desc}</p>
            </CardHeader>
            <CardContent>
              <Button
                onClick={() => handleExport(r.endpoint, r.name)}
                disabled={loading[r.endpoint]}
                className="w-full"
              >
                {loading[r.endpoint] ? "Exporting..." : <span><FileText className="w-4 h-4 mr-2" /> Export CSV</span>}
              </Button>
              <Badge variant="outline" className="ml-2 text-xs">CSV</Badge>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="mt-8 p-4 rounded-lg border border-border bg-muted/50 text-sm text-muted-foreground">
        <AlertTriangle className="w-4 h-4 mr-2 inline" />
        Reports requiring dedicated endpoints are generated on demand. Admin activity export is available via the Activity page.
      </div>
    </div>
  );
}
