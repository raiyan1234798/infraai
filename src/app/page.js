"use client";

import { useEffect, useState, useRef } from "react";
import { subscribeToInfrastructure, subscribeToIssues } from "../lib/dataService";
import dynamic from "next/dynamic";
import { motion, AnimatePresence } from "framer-motion";
import {
  Factory, AlertTriangle, CheckCircle2, Activity,
  TrendingDown, Wifi, Thermometer, Wind
} from "lucide-react";
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer,
  RadialBarChart, RadialBar, Legend
} from "recharts";

const CityModel3D = dynamic(() => import("../components/CityModel3D"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center glass-panel rounded-2xl">
      <div className="flex flex-col items-center gap-3">
        <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-blue-500 border-r-transparent" />
        <p className="text-slate-500 text-xs font-mono tracking-wider">LOADING 3D DIGITAL TWIN...</p>
      </div>
    </div>
  ),
});

// Animated counter
function AnimatedNumber({ value }) {
  const [display, setDisplay] = useState(0);
  const prevRef = useRef(0);
  useEffect(() => {
    const from = prevRef.current;
    const to = typeof value === "number" ? value : 0;
    prevRef.current = to;
    let start = null;
    const duration = 800;
    const step = (ts) => {
      if (!start) start = ts;
      const prog = Math.min((ts - start) / duration, 1);
      setDisplay(Math.round(from + (to - from) * prog));
      if (prog < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, [value]);
  return <>{display}</>;
}

// Health ring component
function HealthRing({ score }) {
  const data = [{ value: score, fill: score > 80 ? "#10b981" : score > 50 ? "#f59e0b" : "#ef4444" }];
  return (
    <div className="relative w-32 h-32">
      <RadialBarChart width={128} height={128} cx={64} cy={64} innerRadius={45} outerRadius={60} data={data} startAngle={90} endAngle={-270}>
        <RadialBar background={{ fill: "#1e293b" }} dataKey="value" cornerRadius={6} />
      </RadialBarChart>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-black text-white">{Math.round(score)}</span>
        <span className="text-[9px] text-slate-400 uppercase tracking-wider">Health</span>
      </div>
    </div>
  );
}

function KPICard({ title, value, sub, icon: Icon, color, delay }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay }}
      whileHover={{ translateY: -4 }}
      className="glass-panel p-5 relative overflow-hidden group cursor-default"
    >
      <div className={`absolute -top-6 -right-6 w-20 h-20 rounded-full opacity-20 blur-xl bg-${color}-400 group-hover:opacity-30 transition-opacity`} />
      <div className="flex items-start justify-between mb-3">
        <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">{title}</p>
        <div className={`p-2 rounded-lg bg-${color}-500/15`}>
          <Icon size={16} className={`text-${color}-400`} />
        </div>
      </div>
      <div className="text-4xl font-black text-white mb-1">
        <AnimatedNumber value={typeof value === "number" ? value : 0} />
        {typeof value === "string" && value.includes("%") && <span>%</span>}
      </div>
      <p className="text-xs text-slate-500">{sub}</p>
    </motion.div>
  );
}

export default function Dashboard() {
  const [infra, setInfra] = useState([]);
  const [issues, setIssues] = useState([]);

  useEffect(() => {
    const u1 = subscribeToInfrastructure(setInfra);
    const u2 = subscribeToIssues(setIssues);
    return () => { u1(); u2(); };
  }, []);

  const totalAssets = infra.length;
  const activeIssues = issues.filter(i => i.status !== "resolved").length;
  const criticalAssets = infra.filter(i => i.status === "critical").length;
  const avgHealth = infra.length ? Math.round(infra.reduce((a, b) => a + (b.healthScore || 0), 0) / infra.length) : 100;

  // Simulated 7-day trend from history data
  const trendData = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Now"].map((day, i) => ({
    name: day,
    health: infra.length ? Math.round(infra.reduce((a, b) => a + ((b.history || [])[i] || b.healthScore || 0), 0) / infra.length) : 100,
    incidents: Math.max(0, activeIssues - (6 - i) + Math.floor(Math.random() * 2)),
  }));

  const statusCounts = {
    good: infra.filter(i => i.status === "good").length,
    warning: infra.filter(i => i.status === "warning").length,
    critical: infra.filter(i => i.status === "critical").length,
  };

  return (
    <div className="space-y-5 h-full">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-white tracking-tight">Operations Dashboard</h1>
          <p className="text-slate-500 text-sm mt-0.5 flex items-center gap-2">
            City-wide infrastructure telemetry
            <span className="inline-flex items-center gap-1 text-emerald-400 text-[10px] font-bold uppercase tracking-wider">
              <span className="relative flex h-1.5 w-1.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500" />
              </span>
              Real-time
            </span>
          </p>
        </div>
        {/* Status summary pills */}
        <div className="hidden md:flex items-center gap-2">
          {[
            { label: "Good", count: statusCounts.good, color: "emerald" },
            { label: "Warning", count: statusCounts.warning, color: "amber" },
            { label: "Critical", count: statusCounts.critical, color: "red" },
          ].map(s => (
            <div key={s.label} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-${s.color}-500/10 border border-${s.color}-500/20 text-${s.color}-400 text-xs font-bold`}>
              <span className={`w-2 h-2 rounded-full bg-${s.color}-400`} />
              {s.count} {s.label}
            </div>
          ))}
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard title="Total Assets" value={totalAssets} sub="Across all sectors" icon={Factory} color="blue" delay={0.05} />
        <KPICard title="Active Incidents" value={activeIssues} sub="Pending resolution" icon={AlertTriangle} color="amber" delay={0.1} />
        <KPICard title="Critical Now" value={criticalAssets} sub="Immediate action" icon={TrendingDown} color="red" delay={0.15} />
        <KPICard title="Avg Health" value={avgHealth} sub="City-wide score" icon={Activity} color="emerald" delay={0.2} />
      </div>

      {/* Main content: 3D + cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* 3D Digital Twin */}
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.25 }}
          className="lg:col-span-2 h-72 rounded-2xl relative"
        >
          <CityModel3D infrastructure={infra} />
        </motion.div>

        {/* Health Overview */}
        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }} className="glass-panel p-5 flex flex-col gap-4">
          <h3 className="text-sm font-bold text-white">Overall City Health</h3>
          <div className="flex justify-center">
            <HealthRing score={avgHealth} />
          </div>
          <div className="space-y-2 mt-auto">
            {infra.slice(0, 4).map(item => (
              <div key={item.id} className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-slate-400 truncate">{item.name}</span>
                <div className="flex items-center gap-2 shrink-0">
                  <div className="w-20 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        item.healthScore > 80 ? "bg-emerald-400" : item.healthScore > 50 ? "bg-amber-400" : "bg-red-400"
                      }`}
                      style={{ width: `${item.healthScore}%` }}
                    />
                  </div>
                  <span className="text-[10px] font-mono text-slate-400 w-5">{Math.round(item.healthScore)}</span>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Trend chart */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }} className="glass-panel p-5 lg:col-span-2">
          <h3 className="text-sm font-bold mb-4 flex items-center justify-between">
            7-Day Health Trend
            <span className="text-[10px] text-blue-400 font-normal bg-blue-500/10 px-2 py-0.5 rounded">Live Updates Every 4s</span>
          </h3>
          <div className="h-44">
            <ResponsiveContainer>
              <AreaChart data={trendData} margin={{ top: 5, right: 0, bottom: 0, left: -20 }}>
                <defs>
                  <linearGradient id="healthGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="inciGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ef4444" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="name" stroke="#334155" fontSize={10} tickLine={false} axisLine={false} />
                <YAxis stroke="#334155" fontSize={10} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ background: "#0f172a", border: "1px solid #1e293b", borderRadius: 8, fontSize: 11 }} />
                <Area type="monotone" dataKey="health" stroke="#10b981" strokeWidth={2} fill="url(#healthGrad)" name="Health Score" />
                <Area type="monotone" dataKey="incidents" stroke="#ef4444" strokeWidth={2} fill="url(#inciGrad)" name="Incidents" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        {/* Live incident feed */}
        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.4 }} className="glass-panel p-5 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold">Live Incident Feed</h3>
            <span className="text-[9px] font-bold text-red-400 bg-red-500/10 border border-red-500/20 px-2 py-0.5 rounded-full uppercase tracking-wider animate-pulse">
              Live
            </span>
          </div>
          <div className="flex-1 overflow-y-auto space-y-2">
            <AnimatePresence>
              {issues.filter(i => i.status !== "resolved").slice(0, 6).map(issue => (
                <motion.div
                  key={issue.id}
                  initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
                  className={`p-2.5 rounded-lg text-xs border relative overflow-hidden ${
                    issue.priority === "high"
                      ? "bg-red-500/8 border-red-500/20"
                      : "bg-amber-500/8 border-amber-500/20"
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <p className="font-bold text-white leading-tight pr-2">{issue.title}</p>
                    <span className={`shrink-0 text-[9px] font-black px-1.5 py-0.5 rounded ${
                      issue.priority === "high" ? "bg-red-500/20 text-red-400" : "bg-amber-500/20 text-amber-400"
                    }`}>
                      {issue.prediction}%
                    </span>
                  </div>
                  <p className="text-slate-500 mt-0.5">{issue.infraId} · {issue.status}</p>
                </motion.div>
              ))}
            </AnimatePresence>
            {issues.filter(i => i.status !== "resolved").length === 0 && (
              <div className="text-center py-6">
                <CheckCircle2 className="mx-auto text-emerald-500 mb-2" size={24} />
                <p className="text-slate-500 text-xs">All systems green</p>
              </div>
            )}
          </div>
        </motion.div>
      </div>

      {/* Asset grid */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45 }}>
        <h3 className="text-sm font-bold mb-3">Asset Status Grid</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {infra.map(item => (
            <motion.div
              key={item.id}
              whileHover={{ scale: 1.03 }}
              className={`glass-panel p-4 relative overflow-hidden cursor-pointer group border ${
                item.status === "critical" ? "border-red-500/40" : item.status === "warning" ? "border-amber-500/25" : "border-white/5"
              }`}
            >
              {item.status === "critical" && (
                <div className="absolute top-2 right-2 h-2 w-2 rounded-full bg-red-500">
                  <div className="absolute inset-0 rounded-full bg-red-500 animate-ping" />
                </div>
              )}
              <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold mb-1">{item.type}</p>
              <p className="text-sm font-bold text-white truncate mb-2">{item.name}</p>
              <div className="w-full h-1 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-1000 ${
                    item.status === "critical" ? "bg-red-400" : item.status === "warning" ? "bg-amber-400" : "bg-emerald-400"
                  }`}
                  style={{ width: `${item.healthScore}%` }}
                />
              </div>
              <div className="flex justify-between mt-1.5">
                <span className={`text-[9px] capitalize font-bold ${
                  item.status === "critical" ? "text-red-400" : item.status === "warning" ? "text-amber-400" : "text-emerald-400"
                }`}>{item.status}</span>
                <span className="text-[9px] font-mono text-slate-500">{Math.round(item.healthScore)}%</span>
              </div>
            </motion.div>
          ))}
        </div>
      </motion.div>
    </div>
  );
}
