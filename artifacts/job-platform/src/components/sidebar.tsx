import React from "react";
import { Link, useLocation } from "wouter";
import { UserButton, useUser } from "@clerk/react";
import { useTheme } from "@/components/theme-provider";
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
];

interface SidebarProps {
  onClose?: () => void;
}

export function Sidebar({ onClose }: SidebarProps) {
  const [location] = useLocation();
  const { user } = useUser();
  const { theme, setTheme } = useTheme();
  function handleNavClick() {
    onClose?.();
  }

  function toggleTheme() {
    setTheme(theme === "dark" ? "light" : "dark");
  }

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
      </nav>

      <p className="text-xs text-center text-muted-foreground/50 mt-auto">
        All rights reserved © Vishnu
      </p>
    </aside>
  );
}