"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard, Map, ShieldAlert, BarChart3,
  MessageSquare, Settings, Brain, CalendarClock, Cpu
} from "lucide-react";
import { useEffect, useState } from "react";
import { subscribeToIssues } from "../lib/dataService";

const links = [
  { name: "Dashboard",    href: "/",            icon: LayoutDashboard, group: "Monitor" },
  { name: "Command Map",  href: "/map",          icon: Map,             group: "Monitor" },
  { name: "IoT Telemetry",href: "/telemetry",   icon: Cpu,             group: "Monitor" },
  { name: "Incidents",    href: "/issues",       icon: ShieldAlert,     group: "Response" },
  { name: "AI Predictor", href: "/ai",          icon: Brain,           group: "Response" },
  { name: "Maintenance",  href: "/maintenance",  icon: CalendarClock,   group: "Response" },
  { name: "Analytics",    href: "/analytics",    icon: BarChart3,       group: "Reports" },
  { name: "Complaints",   href: "/complaints",   icon: MessageSquare,   group: "Reports" },
  { name: "Admin Panel",  href: "/admin",        icon: Settings,        group: "Reports" },
];

const groups = ["Monitor", "Response", "Reports"];

export default function Sidebar() {
  const pathname = usePathname();
  const [criticalCount, setCriticalCount] = useState(0);

  useEffect(() => {
    return subscribeToIssues(issues => {
      setCriticalCount(issues.filter(i => i.priority === "high" && i.status !== "resolved").length);
    });
  }, []);

  return (
    <aside className="w-64 m-3 glass-panel flex flex-col shrink-0 overflow-hidden relative">
      {/* Scan line overlay */}
      <div className="scan-overlay absolute inset-0 pointer-events-none z-0 opacity-30" />

      {/* Logo */}
      <div className="px-6 pt-6 pb-4 relative z-10">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-400 flex items-center justify-center shadow-lg shadow-blue-500/40 animate-glow">
            <Cpu size={18} className="text-white" />
          </div>
          <div>
            <h1 className="text-base font-black tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-cyan-300">
              NEXUS AI
            </h1>
            <p className="text-[9px] text-slate-500 uppercase tracking-[0.2em] font-medium">Infra Monitor v2.0</p>
          </div>
        </div>

        {/* Live status pill */}
        <div className="mt-4 flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
          </span>
          <span className="text-[10px] text-emerald-400 font-bold uppercase tracking-wider">All Systems Live</span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 pb-4 overflow-y-auto relative z-10 space-y-4">
        {groups.map(grp => (
          <div key={grp}>
            <p className="text-[9px] font-black uppercase tracking-[0.25em] text-slate-600 px-3 mb-1">{grp}</p>
            <div className="space-y-0.5">
              {links.filter(l => l.group === grp).map(link => {
                const isActive = pathname === link.href;
                const Icon = link.icon;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 relative group ${
                      isActive
                        ? "bg-blue-500/20 text-blue-300 border border-blue-500/30 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]"
                        : "text-slate-500 hover:text-slate-200 hover:bg-white/5"
                    }`}
                  >
                    {isActive && <span className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-4 bg-blue-400 rounded-full" />}
                    <Icon size={16} className={isActive ? "text-blue-400" : "group-hover:text-slate-300"} />
                    <span>{link.name}</span>
                    {link.href === "/issues" && criticalCount > 0 && (
                      <span className="ml-auto text-[9px] font-black bg-red-500/20 text-red-400 border border-red-500/30 px-1.5 py-0.5 rounded-full">
                        {criticalCount}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Bottom status */}
      <div className="px-4 py-3 border-t border-white/5 relative z-10">
        <div className="text-[10px] text-slate-600 font-mono">
          <p>Node: <span className="text-blue-500">NYC-CENTRAL-01</span></p>
          <p>Uptime: <span className="text-emerald-500">99.97%</span></p>
        </div>
      </div>
    </aside>
  );
}
