"use client";

import { Bell, Search, Download, RefreshCw } from "lucide-react";
import { useEffect, useState, useRef } from "react";
import { subscribeToIssues, subscribeToInfrastructure, exportToCSV } from "../lib/dataService";
import { motion, AnimatePresence } from "framer-motion";

export default function TopNavbar() {
  const [alerts, setAlerts] = useState([]);
  const [infra, setInfra] = useState([]);
  const [showAlerts, setShowAlerts] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [time, setTime] = useState(new Date());
  const [refreshed, setRefreshed] = useState(false);
  const panelRef = useRef(null);

  useEffect(() => {
    const u1 = subscribeToIssues(issues => setAlerts(issues.filter(i => i.status !== "resolved")));
    const u2 = subscribeToInfrastructure(setInfra);
    return () => { u1(); u2(); };
  }, []);

  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const handleClick = (e) => { if (panelRef.current && !panelRef.current.contains(e.target)) setShowAlerts(false); };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const criticalCount = alerts.filter(a => a.priority === "high").length;

  // Scrolling ticker of infrastructure names
  const criticalInfra = infra.filter(i => i.status !== "good");

  return (
    <header className="h-16 px-5 flex items-center gap-4 border-b border-white/5 relative shrink-0">
      {/* Scrolling ticker */}
      {criticalInfra.length > 0 && (
        <div className="absolute bottom-0 left-64 right-0 h-[2px] overflow-hidden">
          <div className="h-full bg-gradient-to-r from-red-500/0 via-red-500/60 to-red-500/0 animate-pulse" />
        </div>
      )}

      {/* Search */}
      <div className="flex-1 max-w-sm">
        <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-sm focus-within:border-blue-500/50 transition-colors">
          <Search size={14} className="text-slate-500 shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search assets, incidents..."
            className="bg-transparent border-none outline-none text-slate-300 placeholder-slate-600 w-full text-sm"
          />
        </div>
      </div>

      {/* Live ticker */}
      {criticalInfra.length > 0 && (
        <div className="hidden lg:flex items-center gap-2 text-[10px] font-mono text-amber-400/70 border border-amber-500/20 bg-amber-500/5 px-3 py-1.5 rounded-lg overflow-hidden max-w-xs">
          <span className="text-amber-500 font-black uppercase tracking-wide shrink-0">⚠ ALERT</span>
          <div className="overflow-hidden">
            <span className="whitespace-nowrap animate-ticker inline-block">
              {criticalInfra.map(i => `${i.name} (${i.status})`).join("  ·  ")}
            </span>
          </div>
        </div>
      )}

      <div className="ml-auto flex items-center gap-3">
        {/* Clock */}
        <div className="text-right hidden md:block">
          <p className="text-xs font-mono text-blue-400">{time.toLocaleTimeString()}</p>
          <p className="text-[10px] text-slate-600">{time.toLocaleDateString()}</p>
        </div>

        {/* Export */}
        <button
          onClick={() => exportToCSV(infra.map(i => ({ id: i.id, name: i.name, type: i.type, status: i.status, health: i.healthScore })), "nexus_infra_export")}
          className="p-2 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 text-slate-400 hover:text-white transition-all"
          title="Export All Data"
        >
          <Download size={16} />
        </button>

        {/* Refresh indicator */}
        <button
          onClick={() => { setRefreshed(true); setTimeout(() => setRefreshed(false), 1000); }}
          className="p-2 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 text-slate-400 hover:text-white transition-all"
          title="Data refreshed automatically"
        >
          <RefreshCw size={16} className={refreshed ? "animate-spin text-blue-400" : ""} />
        </button>

        {/* Alert bell */}
        <div className="relative" ref={panelRef}>
          <button
            onClick={() => setShowAlerts(!showAlerts)}
            className={`relative p-2 rounded-lg border transition-all ${
              criticalCount > 0
                ? "bg-red-500/10 border-red-500/30 text-red-400 animate-glow"
                : "bg-white/5 border-white/10 text-slate-400"
            }`}
          >
            <Bell size={16} />
            {criticalCount > 0 && (
              <span className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-red-500 text-[9px] font-black text-white flex items-center justify-center">
                {criticalCount}
              </span>
            )}
          </button>

          <AnimatePresence>
            {showAlerts && (
              <motion.div
                initial={{ opacity: 0, y: -10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -10, scale: 0.95 }}
                className="absolute right-0 top-12 w-80 glass-panel p-4 z-50"
              >
                <h3 className="text-sm font-bold mb-3 flex justify-between">
                  Active Alerts
                  <span className="text-[10px] text-slate-500 font-normal">{alerts.length} total</span>
                </h3>
                <div className="space-y-2 max-h-72 overflow-y-auto">
                  {alerts.slice(0, 8).map(alert => (
                    <div key={alert.id} className={`p-3 rounded-lg text-xs border ${
                      alert.priority === "high" ? "bg-red-500/10 border-red-500/20" : "bg-amber-500/10 border-amber-500/20"
                    }`}>
                      <p className="font-bold text-white">{alert.title}</p>
                      <p className="text-slate-400 mt-0.5">Asset: {alert.infraId} · {alert.status}</p>
                    </div>
                  ))}
                  {alerts.length === 0 && <p className="text-slate-500 text-xs text-center py-4">No active alerts</p>}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* User pill */}
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/5 border border-white/10">
          <div className="w-6 h-6 rounded-full bg-gradient-to-br from-blue-500 to-cyan-400 flex items-center justify-center text-[10px] font-black text-white">N</div>
          <div className="hidden md:block">
            <p className="text-xs font-semibold text-white leading-none">Nexus Admin</p>
            <p className="text-[9px] text-slate-500 leading-none mt-0.5">System Operator</p>
          </div>
        </div>
      </div>
    </header>
  );
}
