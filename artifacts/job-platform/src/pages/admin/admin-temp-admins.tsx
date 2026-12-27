import React, { useState, useEffect } from "react";
import { customFetch } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ShieldAlert, UserPlus, UserX, Clock, Check } from "lucide-react";
import { AlertTriangle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, Description } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { z } from "zod/v4";

const ALL_PERMISSIONS = [
  "dashboard.view", "users.view", "users.edit", "users.suspend", "users.activate", "users.delete",
  "activity.view", "activity.export", "applications.view", "applications.manage",
  "analytics.view", "analytics.export", "resumes.view", "resumes.analytics",
  "reports.view", "reports.export", "admins.view", "admins.create", "admins.permissions", "admins.revoke",
  "audit_logs.view", "settings.view", "settings.manage", "security.view", "security.manage", "system.health",
];

type AdminRow = {
  clerkId: string;
  grantedBy: string;
  permissions: string[];
  expiresAt: string | null;
  isActive: boolean;
  createdAt: string;
};

export default function AdminTempAdmins() {
  const [admins, setAdmins] = useState<AdminRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [createClerkId, setCreateClerkId] = useState("");
  const [createExpiresAt, setCreateExpiresAt] = useState("");
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>([]);

  const [editOpen, setEditOpen] = useState(false);
  const [editClerkId, setEditClerkId] = useState("");
  const [editPermissions, setEditPermissions] = useState<string[]>([]);
  const [editExpiresAt, setEditExpiresAt] = useState("");
  const [editIsActive, setEditIsActive] = useState(true);

  useEffect(() => {
    let cancelled = false;
    customFetch<{ admins: any[] }>("/api/admin/admins")
      .then((data) => { if (!cancelled) setAdmins(data.admins ?? []); })
      .catch((err) => {
        if (cancelled) return;
        if ((err as any)?.status === 403) {
          setError("Main Admin access required to manage temporary admins.");
        } else {
          setError(err instanceof Error ? err.message : "Failed to load admins");
        }
      })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  const togglePerm = (list: string[], setList: (v: string[]) => void, p: string) => {
    setList(list.includes(p) ? list.filter((x) => x !== p) : [...list, p]);
  };

  const handleCreate = async () => {
    try {
      await customFetch("/api/admin/admins", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clerkId: createClerkId, permissions: selectedPermissions, expiresAt: createExpiresAt || null }),
      });
      setCreateOpen(false);
      setCreateClerkId(""); setCreateExpiresAt(""); setSelectedPermissions([]);
      loadAdmins();
    } catch (err) {
      if ((err as any)?.status === 403) {
        setError("Main Admin access required.");
      } else {
        setError("Failed to create admin assignment");
      }
    }
  };

  const handleUpdate = async () => {
    try {
      await customFetch(`/api/admin/admins/${encodeURIComponent(editClerkId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ permissions: editPermissions, isActive: editIsActive, expiresAt: editExpiresAt || null }),
      });
      setEditOpen(false);
      loadAdmins();
    } catch (err) {
      if ((err as any)?.status === 403) {
        setError("Main Admin access required.");
      } else {
        setError("Failed to update admin assignment");
      }
    }
  };

  const handleRevoke = async (clerkId: string) => {
    if (!window.confirm("Revoke this user's admin access?")) return;
    try {
      await customFetch(`/api/admin/admins/${encodeURIComponent(clerkId)}`, { method: "DELETE" });
      loadAdmins();
    } catch (err) {
      if ((err as any)?.status === 403) {
        setError("Main Admin access required.");
      } else {
        setError("Failed to revoke admin access");
      }
    }
  };

  const loadAdmins = () => {
    setLoading(true);
    customFetch<{ admins: any[] }>("/api/admin/admins")
      .then((data) => { setAdmins(data.admins ?? []); setLoading(false); })
      .catch(() => setLoading(false));
  };

  if (loading) {
    return (
      <div className="p-6 max-w-7xl mx-auto w-full">
        <h1 className="text-3xl font-bold tracking-tight">Temporary Admins</h1>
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
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Temporary Admins</h1>
          <p className="text-muted-foreground mt-1">Assign and manage temporary administrator roles (Main Admin only).</p>
        </div>
        <Button onClick={() => setCreateOpen(true)}><UserPlus className="w-4 h-4 mr-2" /> Assign Admin</Button>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Clerk ID</TableHead>
            <TableHead className="text-center">Granted By</TableHead>
            <TableHead className="text-center">Permissions</TableHead>
            <TableHead className="text-center">Expires</TableHead>
            <TableHead className="text-center">Status</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {admins.map((a) => {
            const expired = a.expiresAt && new Date(a.expiresAt) < new Date();
            return (
              <TableRow key={a.clerkId}>
                <TableCell>{a.clerkId}</TableCell>
                <TableCell className="text-center">{a.grantedBy}</TableCell>
                <TableCell className="text-center">{a.permissions.join(", ") || "—"}</TableCell>
                <TableCell className="text-center">{a.expiresAt ? new Date(a.expiresAt).toLocaleDateString() : "Never"}</TableCell>
                <TableCell className="text-center">
                  <Badge variant={expired || !a.isActive ? "secondary" : "default"}>
                    {expired ? "Expired" : a.isActive ? "Active" : "Inactive"}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex gap-1 justify-end">
                    <Button size="sm" variant="outline" onClick={() => {
                      setEditClerkId(a.clerkId);
                      setEditPermissions([...a.permissions]);
                      setEditExpiresAt(a.expiresAt ?? "");
                      setEditIsActive(a.isActive);
                      setEditOpen(true);
                    }}>
                      Edit
                    </Button>
                    <Button size="sm" variant="destructive" onClick={() => handleRevoke(a.clerkId)}>
                      Revoke
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
          {admins.length === 0 && (
            <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground">No temporary admin assignments</TableCell></TableRow>
          )}
        </TableBody>
      </Table>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Assign Temporary Admin</DialogTitle>
            <Description>Grant admin permissions to a user.</Description>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Clerk ID</Label>
                <Input value={createClerkId} onChange={(e) => setCreateClerkId(e.target.value)} placeholder="user_..." />
              </div>
              <div className="space-y-2">
                <Label>Expires At</Label>
                <Input type="datetime-local" value={createExpiresAt} onChange={(e) => setCreateExpiresAt(e.target.value)} />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Permissions</Label>
              <div className="grid grid-cols-3 gap-2">
                {ALL_PERMISSIONS.map((p) => (
                  <button key={p} type="button" onClick={() => togglePerm(selectedPermissions, setSelectedPermissions, p)} className={cn("border rounded-md px-2 py-1 text-xs text-center transition-colors", selectedPermissions.includes(p) ? "bg-primary text-primary-foreground border-primary" : "bg-background text-muted-foreground border-input hover:bg-muted")}>
                    {p}
                  </button>
                ))}
              </div>
            </div>
            <Separator className="my-4" />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
              <Button type="button" onClick={handleCreate}>Assign Admin</Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Admin Assignment</DialogTitle>
            <Description>Modify permissions for {editClerkId}</Description>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Permissions</Label>
              <div className="grid grid-cols-3 gap-2">
                {ALL_PERMISSIONS.map((p) => (
                  <button key={p} type="button" onClick={() => togglePerm(editPermissions, setEditPermissions, p)} className={cn("border rounded-md px-2 py-1 text-xs text-center transition-colors", editPermissions.includes(p) ? "bg-primary text-primary-foreground border-primary" : "bg-background text-muted-foreground border-input hover:bg-muted")}>
                    {p}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Expires At</Label>
                <Input type="datetime-local" value={editExpiresAt} onChange={(e) => setEditExpiresAt(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Active</Label>
                <div className="flex items-center gap-2"><label className="text-xs">Enabled</label><input type="checkbox" checked={editIsActive} onChange={(e) => setEditIsActive(e.target.checked)} /></div>
              </div>
            </div>
            <Separator className="my-4" />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditOpen(false)}>Cancel</Button>
              <Button type="button" onClick={handleUpdate}>Save Changes</Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function cn(...classes: (string | boolean | undefined | null)[]) {
  return classes.filter(Boolean).join(" ");
}
