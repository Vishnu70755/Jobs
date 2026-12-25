import React, { useState, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { UserButton, useUser } from "@clerk/react";
import { useTheme } from "@/components/theme-provider";
import { customFetch } from "@workspace/api-client-react";
import {
  LayoutDashboard,
  Briefcase,
  KanbanSquare,
  FileText,
  CheckCircle,
  BarChart3,
  MessageSquare,
  Bell,
  ShieldAlert,
  Sun,
  Moon,
  FilePlus,
  X,
  Shield,
  User,
  Users,
  Activity,
  Settings,
} from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/dashboard",     label: "Dashboard",     icon: LayoutDashboard },
  { href: "/jobs",          label: "Find Jobs",     icon: Briefcase },
  { href: "/tracker",       label: "Tracker",       icon: KanbanSquare },
  { href: "/resumes",       label: "Resumes",       icon: FileText },
  { href: "/ats",           label: "ATS Analyzer",  icon: CheckCircle },
  { href: "/ats-builder",   label: "ATS Builder",   icon: FilePlus },
  { href: "/analytics",     label: "Analytics",     icon: BarChart3 },
  { href: "/ai",            label: "AI Assistant",  icon: MessageSquare },
  { href: "/notifications", label: "Notifications", icon: Bell },
  { href: "/profile", label: "Profile", icon: User },
];

const adminNavItems = [
  { href: "/admin",                label: "Admin Dashboard",    icon: Shield },
  { href: "/admin/users",          label: "User Management",    icon: Users },
  { href: "/admin/activity",       label: "Activity",           icon: Activity },
  { href: "/admin/admins",         label: "Temporary Admins",   icon: ShieldAlert },
  { href: "/admin/audit-logs",     label: "Audit Logs",         icon: FileText },
  { href: "/admin/security",       label: "Security Center",    icon: ShieldAlert },
  { href: "/admin/reports",        label: "Reports",            icon: BarChart3 },
  { href: "/admin/system-health",  label: "System Health",      icon: Shield },
  { href: "/admin/settings",       label: "Settings",           icon: Settings },
];

interface SidebarProps {
  onClose?: () => void;
}

export function Sidebar({ onClose }: SidebarProps) {
  const [location] = useLocation();
  const { user } = useUser();
  const { theme, setTheme } = useTheme();
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);

  useEffect(() => {
    let cancelled = false;
    customFetch<{ permissions: string[] }>("/api/admin/permissions")
      .then(() => { if (!cancelled) setIsAdmin(true); })
      .catch(() => { if (!cancelled) setIsAdmin(false); });
    return () => { cancelled = true; };
  }, []);

  function handleNavClick() {
    onClose?.();
  }

  function toggleTheme() {
    setTheme(theme === "dark" ? "light" : "dark");
  }

  const adminSection = isAdmin ? (
    <>
      <h2 className="px-3 pt-4 pb-1 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Admin</h2>
      <nav className="px-3 space-y-0.5">
        {adminNavItems.map((item) => {
          const Icon = item.icon;
          const isActive = location === item.href || location.startsWith(`${item.href}/`);
          return (
            <Link key={item.href} href={item.href} onClick={handleNavClick}>
              <div className={cn(
                "flex items-center gap-3 px-3 py-2 rounded-md transition-colors cursor-pointer text-sm font-medium",
                isActive
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
              )}>
                <Icon className="w-4 h-4 flex-shrink-0" />
                {item.label}
              </div>
            </Link>
          );
        })}
      </nav>
    </>
  ) : null;

  return (
    <aside className="w-64 border-r border-border bg-card flex flex-col h-screen overflow-hidden">
      {/* Logo + close (mobile) */}
      <div className="px-6 py-5 flex items-center justify-between">
        <h1 className="text-xl font-bold text-primary tracking-tight">JobQuest</h1>
        <div className="flex items-center gap-1">
          <button
            onClick={toggleTheme}
            className="w-8 h-8 rounded-md flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          >
            {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          {onClose && (
            <button
              onClick={onClose}
              className="md:hidden w-8 h-8 rounded-md flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
              aria-label="Close menu"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 space-y-0.5 overflow-y-auto py-1" aria-label="Main navigation">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = location === item.href || location.startsWith(`${item.href}/`);
          return (
            <Link key={item.href} href={item.href} onClick={handleNavClick}>
              <div className={cn(
                "flex items-center gap-3 px-3 py-2 rounded-md transition-colors cursor-pointer text-sm font-medium",
                isActive
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
              )}>
                <Icon className="w-4 h-4 flex-shrink-0" />
                {item.label}
              </div>
            </Link>
          );
        })}
        {adminSection}
      </nav>

      <p className="text-xs text-center text-muted-foreground/50 mt-auto">
        All rights reserved © Vishnu
      </p>
    </aside>
  );
}