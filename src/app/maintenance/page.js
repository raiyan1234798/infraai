"use client";

import { useEffect, useState } from "react";
import { subscribeToSchedule, addScheduleTask, subscribeToInfrastructure } from "../../lib/dataService";
import { motion, AnimatePresence } from "framer-motion";
import { CalendarClock, Plus, CheckCircle2, Clock, AlertTriangle, X } from "lucide-react";

const PRIORITY_STYLES = {
  critical: "bg-red-500/15 border-red-500/30 text-red-400",
  high: "bg-orange-500/15 border-orange-500/30 text-orange-400",
  medium: "bg-amber-500/15 border-amber-500/30 text-amber-400",
  low: "bg-emerald-500/15 border-emerald-500/30 text-emerald-400",
};

export default function MaintenancePage() {
  const [schedule, setSchedule] = useState([]);
  const [infra, setInfra] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ infraId: "", title: "", team: "", date: "", priority: "medium" });

  useEffect(() => {
    const u1 = subscribeToSchedule(setSchedule);
    const u2 = subscribeToInfrastructure(setInfra);
    return () => { u1(); u2(); };
  }, []);

  const handleAdd = (e) => {
    e.preventDefault();
    addScheduleTask({ ...form, status: "scheduled" });
    setForm({ infraId: "", title: "", team: "", date: "", priority: "medium" });
    setShowForm(false);
  };

  const upcoming = schedule.filter(s => new Date(s.date) >= new Date()).sort((a, b) => new Date(a.date) - new Date(b.date));
  const overdue = schedule.filter(s => new Date(s.date) < new Date() && s.status !== "done");

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black flex items-center gap-3">
            <CalendarClock className="text-cyan-400" size={28} />
            Maintenance Scheduler
          </h1>
          <p className="text-slate-500 text-sm">Plan, track and dispatch repair operations</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-xl text-sm font-bold transition-all shadow-lg shadow-blue-500/25"
        >
          <Plus size={16} /> Schedule Task
        </button>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: "Upcoming", count: upcoming.length, icon: Clock, color: "blue" },
          { label: "Overdue", count: overdue.length, icon: AlertTriangle, color: "red" },
          { label: "Completed", count: schedule.filter(s => s.status === "done").length, icon: CheckCircle2, color: "emerald" },
        ].map(s => (
          <div key={s.label} className={`glass-panel p-4 border border-${s.color}-500/20 bg-${s.color}-500/5`}>
            <s.icon size={18} className={`text-${s.color}-400 mb-2`} />
            <p className={`text-3xl font-black text-${s.color}-400`}>{s.count}</p>
            <p className="text-xs text-slate-500 mt-0.5">{s.label} tasks</p>
          </div>
        ))}
      </div>

      {/* Timeline */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="glass-panel p-5">
          <h3 className="text-sm font-bold mb-4">Upcoming Schedule</h3>
          <div className="space-y-3">
            <AnimatePresence>
              {upcoming.map((task, i) => {
                const infraItem = infra.find(inf => inf.id === task.infraId);
                return (
                  <motion.div
                    key={task.id}
                    initial={{ opacity: 0, x: -15 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.07 }}
                    className="flex gap-3"
                  >
                    {/* Timeline line */}
                    <div className="flex flex-col items-center">
                      <div className={`w-2.5 h-2.5 rounded-full mt-1 shrink-0 ${
                        task.priority === "critical" ? "bg-red-400 shadow-[0_0_8px_#ef4444]" :
                        task.priority === "high" ? "bg-orange-400" :
                        task.priority === "medium" ? "bg-amber-400" : "bg-emerald-400"
                      }`} />
                      {i < upcoming.length - 1 && <div className="w-px flex-1 bg-white/10 mt-1" />}
                    </div>
                    <div className={`flex-1 p-3 rounded-xl border text-sm mb-2 ${PRIORITY_STYLES[task.priority] || "bg-white/5 border-white/10"}`}>
                      <div className="flex justify-between items-start">
                        <p className="font-bold text-white">{task.title}</p>
                        <span className="text-[9px] font-mono text-slate-400">{task.date}</span>
                      </div>
                      <div className="flex items-center gap-3 mt-1.5 text-[10px]">
                        <span>Team: <b className="text-white">{task.team}</b></span>
                        {infraItem && <span>Asset: <b className="text-white">{infraItem.name}</b></span>}
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
            {upcoming.length === 0 && <p className="text-slate-500 text-sm text-center py-6">No upcoming tasks</p>}
          </div>
        </div>

        {/* Critical assets needing maintenance */}
        <div className="glass-panel p-5">
          <h3 className="text-sm font-bold mb-4">Assets Needing Attention</h3>
          <div className="space-y-2">
            {infra.filter(i => i.status !== "good").sort((a, b) => a.healthScore - b.healthScore).map((item, i) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}
                className="flex items-center gap-3 p-3 rounded-xl bg-white/3 border border-white/8 hover:bg-white/5 transition-colors"
              >
                <div className={`w-1 h-12 rounded-full shrink-0 ${item.status === "critical" ? "bg-red-400" : "bg-amber-400"}`} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-white truncate">{item.name}</p>
                  <div className="mt-1 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                    <div className={`h-full rounded-full ${item.healthScore < 30 ? "bg-red-400" : "bg-amber-400"}`}
                      style={{ width: `${item.healthScore}%` }} />
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <p className={`text-lg font-black ${item.healthScore < 30 ? "text-red-400" : "text-amber-400"}`}>{item.healthScore.toFixed(0)}</p>
                  <p className="text-[9px] text-slate-500">/ 100</p>
                </div>
              </motion.div>
            ))}
            {infra.filter(i => i.status !== "good").length === 0 && (
              <div className="text-center py-6">
                <CheckCircle2 className="mx-auto text-emerald-500 mb-2" size={24} />
                <p className="text-slate-500 text-sm">All assets in good condition</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Add Task Modal */}
      <AnimatePresence>
        {showForm && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={e => e.target === e.currentTarget && setShowForm(false)}
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 20 }}
              className="glass-panel p-6 w-full max-w-md relative"
            >
              <button onClick={() => setShowForm(false)} className="absolute top-4 right-4 text-slate-500 hover:text-white">
                <X size={18} />
              </button>
              <h3 className="text-lg font-black mb-5">Schedule Maintenance Task</h3>
              <form onSubmit={handleAdd} className="space-y-3">
                {[
                  { label: "Task Title", key: "title", type: "text", placeholder: "E.g., Bridge sensor calibration" },
                  { label: "Team", key: "team", type: "text", placeholder: "E.g., Team Alpha" },
                  { label: "Scheduled Date", key: "date", type: "date" },
                ].map(field => (
                  <div key={field.key}>
                    <label className="block text-xs text-slate-400 mb-1 font-semibold uppercase tracking-wider">{field.label}</label>
                    <input
                      type={field.type} required
                      value={form[field.key]}
                      onChange={e => setForm({ ...form, [field.key]: e.target.value })}
                      placeholder={field.placeholder}
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-800/60 border border-white/10 text-white text-sm focus:border-blue-500/60 focus:outline-none transition-colors"
                    />
                  </div>
                ))}
                <div>
                  <label className="block text-xs text-slate-400 mb-1 font-semibold uppercase tracking-wider">Asset</label>
                  <select value={form.infraId} onChange={e => setForm({ ...form, infraId: e.target.value })} required
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-800/60 border border-white/10 text-white text-sm focus:border-blue-500/60 focus:outline-none">
                    <option value="">Select asset...</option>
                    {infra.map(i => <option key={i.id} value={i.id}>{i.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1 font-semibold uppercase tracking-wider">Priority</label>
                  <select value={form.priority} onChange={e => setForm({ ...form, priority: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-800/60 border border-white/10 text-white text-sm focus:border-blue-500/60 focus:outline-none">
                    {["critical", "high", "medium", "low"].map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
                <button type="submit" className="w-full py-3 bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600 text-white rounded-xl font-bold transition-all mt-2 shadow-lg shadow-blue-500/25">
                  Schedule Task
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
