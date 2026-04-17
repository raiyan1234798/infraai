"use client";

import { useEffect, useState } from "react";
import { subscribeToIssues, subscribeToInfrastructure, subscribeToComplaints } from "../../lib/dataService";
import { motion } from "framer-motion";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  LineChart, Line, PieChart, Pie, Cell, CartesianGrid,
  AreaChart, Area, RadarChart, Radar, PolarGrid, PolarAngleAxis, Legend
} from "recharts";
import { BarChart3, TrendingUp, PieChart as PieIcon, Activity, Download } from "lucide-react";
import { exportToCSV } from "../../lib/dataService";

const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#06b6d4"];

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="glass-panel p-3 text-xs border border-white/10 shadow-xl">
      <p className="font-bold text-white mb-1">{label}</p>
      {payload.map(p => (
        <p key={p.name} style={{ color: p.color }}>
          {p.name}: <b>{p.value}</b>
        </p>
      ))}
    </div>
  );
};

export default function AnalyticsPage() {
  const [issues, setIssues] = useState([]);
  const [infra, setInfra] = useState([]);
  const [complaints, setComplaints] = useState([]);

  useEffect(() => {
    const u1 = subscribeToIssues(setIssues);
    const u2 = subscribeToInfrastructure(setInfra);
    const u3 = subscribeToComplaints(setComplaints);
    return () => { u1(); u2(); u3(); };
  }, []);

  // Aggregations
  const issueByType = Object.entries(
    issues.reduce((acc, i) => ({ ...acc, [i.type]: (acc[i.type] || 0) + 1 }), {})
  ).map(([name, value]) => ({ name: name.replace("_", " "), value }));

  const issueByPriority = ["high", "medium", "low"].map(p => ({
    name: p, value: issues.filter(i => i.priority === p).length,
  }));

  const statusDist = ["pending", "in_progress", "resolved"].map(s => ({
    name: s.replace("_", " "), value: issues.filter(i => i.status === s).length,
  }));

  const healthByType = ["bridge", "road", "pipeline", "streetlight"].map(type => {
    const items = infra.filter(i => i.type === type);
    return {
      type: type.charAt(0).toUpperCase() + type.slice(1),
      health: items.length ? Math.round(items.reduce((a, b) => a + b.healthScore, 0) / items.length) : 0,
      count: items.length,
    };
  });

  const weeklyTrend = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Now"].map((day, i) => ({
    day,
    incidents: Math.max(0, issues.length - (6 - i) * 2 + Math.floor(Math.random() * 3)),
    resolved: Math.max(0, issues.filter(i => i.status === "resolved").length - (6 - i)),
    health: Math.round(infra.reduce((a, b) => a + ((b.history || [])[i] || b.healthScore), 0) / Math.max(1, infra.length)),
  }));

  const radarData = ["bridge", "road", "pipeline", "streetlight"].map(type => {
    const items = infra.filter(i => i.type === type);
    return {
      subject: type.charAt(0).toUpperCase() + type.slice(1),
      health: items.length ? Math.round(items.reduce((a, b) => a + b.healthScore, 0) / items.length) : 0,
      issues: issues.filter(i => items.some(inf => inf.id === i.infraId)).length,
    };
  });

  const totalResolved = issues.filter(i => i.status === "resolved").length;
  const resolutionRate = issues.length ? Math.round((totalResolved / issues.length) * 100) : 0;
  const avgHealth = infra.length ? Math.round(infra.reduce((a, b) => a + b.healthScore, 0) / infra.length) : 0;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black flex items-center gap-3">
            <BarChart3 className="text-blue-400" size={28} /> System Analytics
          </h1>
          <p className="text-slate-500 text-sm">Comprehensive metrics & infrastructure performance insights</p>
        </div>
        <button
          onClick={() => exportToCSV(issues, "nexus_issues_report")}
          className="flex items-center gap-2 px-4 py-2 bg-white/5 border border-white/10 rounded-xl text-sm font-bold text-slate-300 hover:bg-white/10 transition-all"
        >
          <Download size={14} /> Export Report
        </button>
      </div>

      {/* KPI strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: "Total Issues", value: issues.length, color: "blue" },
          { label: "Resolution Rate", value: `${resolutionRate}%`, color: "emerald" },
          { label: "Avg Health Score", value: avgHealth, color: "amber" },
          { label: "Complaints Filed", value: complaints.length, color: "purple" },
        ].map(kpi => (
          <motion.div
            key={kpi.label}
            whileHover={{ translateY: -3 }}
            className={`glass-panel p-4 border border-${kpi.color}-500/20 bg-${kpi.color}-500/5`}
          >
            <p className="text-[10px] text-slate-500 uppercase tracking-wider font-bold">{kpi.label}</p>
            <p className={`text-3xl font-black text-${kpi.color}-400 mt-1`}>{kpi.value}</p>
          </motion.div>
        ))}
      </div>

      {/* Row 1: Weekly trend + Pie */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="glass-panel p-5 lg:col-span-2">
          <h3 className="text-sm font-bold mb-4 flex items-center gap-2">
            <TrendingUp size={14} className="text-blue-400" /> Weekly Incident vs Resolution Trend
          </h3>
          <div className="h-52">
            <ResponsiveContainer>
              <BarChart data={weeklyTrend} barGap={4}>
                <CartesianGrid stroke="#1e293b" strokeDasharray="4 4" vertical={false} />
                <XAxis dataKey="day" stroke="#334155" fontSize={10} tickLine={false} axisLine={false} />
                <YAxis stroke="#334155" fontSize={10} tickLine={false} axisLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: 10, color: "#64748b" }} />
                <Bar dataKey="incidents" fill="#ef4444" radius={[4,4,0,0]} name="Incidents" />
                <Bar dataKey="resolved" fill="#10b981" radius={[4,4,0,0]} name="Resolved" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-panel p-5">
          <h3 className="text-sm font-bold mb-4 flex items-center gap-2">
            <PieIcon size={14} className="text-amber-400" /> Issue Status Distribution
          </h3>
          <div className="h-44">
            <ResponsiveContainer>
              <PieChart>
                <Pie data={statusDist.filter(s => s.value > 0)} cx="50%" cy="50%" innerRadius={45} outerRadius={70} paddingAngle={4} dataKey="value">
                  {statusDist.map((_, i) => <Cell key={i} fill={COLORS[i]} />)}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-col gap-1 mt-2">
            {statusDist.map((s, i) => (
              <div key={s.name} className="flex items-center justify-between text-[10px]">
                <div className="flex items-center gap-1.5">
                  <div className="w-2 h-2 rounded-full" style={{ background: COLORS[i] }} />
                  <span className="text-slate-400 capitalize">{s.name}</span>
                </div>
                <span className="font-bold text-white">{s.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Row 2: Health by type bar + Radar */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="glass-panel p-5">
          <h3 className="text-sm font-bold mb-4 flex items-center gap-2">
            <Activity size={14} className="text-emerald-400" /> Avg Health Score by Asset Type
          </h3>
          <div className="h-52">
            <ResponsiveContainer>
              <BarChart data={healthByType} layout="vertical" margin={{ left: 10 }}>
                <CartesianGrid stroke="#1e293b" strokeDasharray="4 4" horizontal={false} />
                <XAxis type="number" domain={[0,100]} stroke="#334155" fontSize={10} tickLine={false} axisLine={false} />
                <YAxis type="category" dataKey="type" stroke="#334155" fontSize={10} tickLine={false} axisLine={false} width={70} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="health" radius={[0,4,4,0]} name="Health Score">
                  {healthByType.map((e, i) => (
                    <Cell key={i} fill={e.health > 80 ? "#10b981" : e.health > 50 ? "#f59e0b" : "#ef4444"} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-panel p-5">
          <h3 className="text-sm font-bold mb-4">Infrastructure Radar Overview</h3>
          <div className="h-52">
            <ResponsiveContainer>
              <RadarChart data={radarData}>
                <PolarGrid stroke="#1e293b" />
                <PolarAngleAxis dataKey="subject" tick={{ fontSize: 10, fill: "#64748b" }} />
                <Radar name="Health" dataKey="health" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.2} />
                <Radar name="Issues" dataKey="issues" stroke="#ef4444" fill="#ef4444" fillOpacity={0.15} />
                <Legend wrapperStyle={{ fontSize: 10, color: "#64748b" }} />
                <Tooltip content={<CustomTooltip />} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Row 3: Health trend line */}
      <div className="glass-panel p-5">
        <h3 className="text-sm font-bold mb-4">City-Wide Health Trend (7 Days)</h3>
        <div className="h-44">
          <ResponsiveContainer>
            <AreaChart data={weeklyTrend} margin={{ left: -20 }}>
              <defs>
                <linearGradient id="hGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="#1e293b" strokeDasharray="4 4" vertical={false} />
              <XAxis dataKey="day" stroke="#334155" fontSize={10} tickLine={false} axisLine={false} />
              <YAxis domain={[0,100]} stroke="#334155" fontSize={10} tickLine={false} axisLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Area type="monotone" dataKey="health" stroke="#10b981" strokeWidth={2} fill="url(#hGrad)" name="Avg Health" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
