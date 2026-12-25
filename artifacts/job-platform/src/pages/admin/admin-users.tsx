import React, { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { User, AlertTriangle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, Description } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { Form, FormControl, FormField, FormItem, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

const SuspendSchema = z.object({ reason: z.string().min(1, "Reason is required").max(200) });

type UserRow = {
  clerkId: string;
  email: string;
  name: string | null;
  isSuspended: boolean;
  suspensionReason: string | null;
  createdAt: string;
};

export default function AdminUsers() {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all" as "all" | "active" | "suspended");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [suspendOpen, setSuspendOpen] = useState(false);
  const [suspendTarget, setSuspendTarget] = useState<string | null>(null);
  const form = useForm<{ reason: string }>({
    resolver: zodResolver(SuspendSchema),
    defaultValues: { reason: "" },
  });

  const fetchUsers = useCallback(() => {
    setLoading(true);
    const url = new URL("/api/admin/users", window.location.origin);
    url.searchParams.set("page", String(page));
    url.searchParams.set("limit", String(limit));
    if (search) url.searchParams.set("search", search);
    if (status !== "all") url.searchParams.set("status", status);

    fetch(url.toString())
      .then((r) => {
        if (r.status === 403) throw new Error("forbidden");
        if (!r.ok) throw new Error("Failed to load users");
        return r.json();
      })
      .then((data) => {
        setUsers(data.users ?? []);
        setTotal(data.total ?? 0);
        setError(null);
      })
      .catch((err) => {
        setError(err.message === "forbidden" ? "You do not have permission to manage users." : err.message);
      })
      .finally(() => setLoading(false));
  }, [page, search, status, limit]);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  const handleSuspend = async (clerkId: string, reason: string) => {
    const r = await fetch(`/api/admin/users/${encodeURIComponent(clerkId)}/suspend`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason }),
    });
    if (r.status === 403) { setError("You do not have permission to suspend users."); return; }
    if (!r.ok) { setError("Failed to suspend user"); return; }
    setSuspendOpen(false);
    setSuspendTarget(null);
    form.reset();
    fetchUsers();
  };

  const handleActivate = async (clerkId: string) => {
    const r = await fetch(`/api/admin/users/${encodeURIComponent(clerkId)}/activate`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    if (r.status === 403) { setError("You do not have permission to activate users."); return; }
    if (!r.ok) { setError("Failed to activate user"); return; }
    fetchUsers();
  };

  const handleDelete = async (clerkId: string) => {
    if (!window.confirm("Are you sure you want to delete this user? This cannot be undone.")) return;
    const r = await fetch(`/api/admin/users/${encodeURIComponent(clerkId)}/delete`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ confirm: true }),
    });
    if (r.status === 403) { setError("You do not have permission to delete users."); return; }
    if (!r.ok) { setError("Failed to delete user"); return; }
    fetchUsers();
  };

  if (loading) {
    return (
      <div className="p-6 max-w-7xl mx-auto w-full">
        <h1 className="text-3xl font-bold tracking-tight">User Management</h1>
        <div className="mt-4 flex flex-col gap-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="p-4">
                <div className="flex gap-4">
                  <div className="h-10 w-32"><div className="animate-pulse rounded-md bg-muted" /></div>
                  <div className="h-10"><div className="animate-pulse rounded-md bg-muted" /></div>
                  <div className="h-10 w-24"><div className="animate-pulse rounded-md bg-muted" /></div>
                </div>
                <div className="h-4 w-48 mt-2"><div className="animate-pulse rounded-md bg-muted" /></div>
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
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">User Management</h1>
          <p className="text-muted-foreground mt-1">View, suspend, activate, or delete platform users.</p>
        </div>
        <div className="flex gap-2">
          <Input placeholder="Search users..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} className="w-64" />
          <select value={status} onChange={(e) => { setStatus(e.target.value as any); setPage(1); }} className="border border-input bg-background px-3 py-2 rounded-md text-sm">
            <option value="all">All status</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
          </select>
        </div>
      </div>

      <div className="mt-6">
        <div className="flex items-center justify-between mb-4">
          <span className="text-sm text-muted-foreground">{users.length} of {total} users</span>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={page === 1} onClick={() => setPage(page - 1)}>Prev</Button>
            <Button variant="outline" size="sm" disabled={page * limit >= total} onClick={() => setPage(page + 1)}>Next</Button>
          </div>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>User</TableHead>
              <TableHead className="text-center">Email</TableHead>
              <TableHead className="text-center">Status</TableHead>
              <TableHead className="text-center">Joined</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.map((u) => (
              <TableRow key={u.clerkId}>
                <TableCell className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center">
                    <User className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-medium">{u.name ?? u.clerkId}</div>
                    <div className="text-xs text-muted-foreground">{u.clerkId}</div>
                  </div>
                </TableCell>
                <TableCell className="text-center">{u.email}</TableCell>
                <TableCell className="text-center">
                  <Badge variant={u.isSuspended ? "destructive" : "default"}>
                    {u.isSuspended ? "Suspended" : "Active"}
                  </Badge>
                  {u.isSuspended && u.suspensionReason && <div className="text-xs text-muted-foreground mt-1">{u.suspensionReason}</div>}
                </TableCell>
                <TableCell className="text-center">{new Date(u.createdAt).toLocaleDateString()}</TableCell>
                <TableCell className="text-right">
                  <div className="flex gap-1 justify-end">
                    {u.isSuspended ? (
                      <Button size="sm" variant="outline" onClick={() => handleActivate(u.clerkId)}>
                        Activate
                      </Button>
                    ) : (
                      <>
                        <Button size="sm" variant="outline" onClick={() => { setSuspendTarget(u.clerkId); setSuspendOpen(true); }}>
                          Suspend
                        </Button>
                        <Button size="sm" variant="destructive" onClick={() => handleDelete(u.clerkId)}>
                          Delete
                        </Button>
                      </>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {users.length === 0 && (
              <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground">No users found</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog open={suspendOpen} onOpenChange={setSuspendOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Suspend User</DialogTitle>
            <Description>Enter a reason for suspending this account.</Description>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit((values) => { handleSuspend(suspendTarget!, values.reason); })}>
              <FormField
                control={form.control}
                name="reason"
                render={({ field }) => (
                  <FormItem>
                    <Label>Reason</Label>
                    <FormControl>
                      <Textarea {...field} rows={3} placeholder="e.g. Violation of terms of service" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Separator className="my-4" />
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => { setSuspendOpen(false); form.reset(); }}>Cancel</Button>
                <Button type="submit">Suspend User</Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
