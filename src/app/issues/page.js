"use client";

import { useEffect, useState } from "react";
import { subscribeToIssues, updateIssue, exportToCSV } from "../../lib/dataService";
import { motion, AnimatePresence } from "framer-motion";
import { ShieldAlert, AlertTriangle, CheckCircle, Search, Filter, Download } from "lucide-react";

const FILTERS = ["all", "pending", "in_progress", "resolved"];
const PRIORITIES = ["all", "high", "medium", "low"];

export default function IssuesPage() {
  const [issues, setIssues] = useState([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    return subscribeToIssues(data => setIssues([...data].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))));
  }, []);

  const filtered = issues.filter(i => {
    const matchStatus = statusFilter === "all" || i.status === statusFilter;
    const matchPriority = priorityFilter === "all" || i.priority === priorityFilter;
    const matchSearch = !search || i.title?.toLowerCase().includes(search.toLowerCase()) || i.infraId?.toLowerCase().includes(search.toLowerCase());
    return matchStatus && matchPriority && matchSearch;
  });

  const handleUpdate = async (id, updates) => {
    await updateIssue(id, updates);
    if (selected?.id === id) setSelected(prev => ({ ...prev, ...updates }));
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black flex items-center gap-3">
            <ShieldAlert className="text-red-400" size={28} /> Incident Response
          </h1>
          <p className="text-slate-500 text-sm">{filtered.length} incidents • Real-time detection & dispatch</p>
        </div>
        <button
          onClick={() => exportToCSV(filtered, "nexus_incidents")}
          className="flex items-center gap-2 px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-xs font-bold text-slate-300 hover:bg-white/10 transition-all"
        >
          <Download size={13} /> Export
        </button>
      </div>

      {/* Filter bar */}
      <div className="glass-panel p-3 flex flex-wrap gap-3 items-center">
        <div className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-sm min-w-0 flex-1">
          <Search size={13} className="text-slate-500 shrink-0" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search incidents..." className="bg-transparent outline-none text-sm text-slate-300 placeholder-slate-600 min-w-0" />
        </div>
        <div className="flex gap-1">
          {FILTERS.map(f => (
            <button key={f} onClick={() => setStatusFilter(f)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize transition-all ${
                statusFilter === f ? "bg-blue-500 text-white shadow-lg shadow-blue-500/20" : "bg-white/5 text-slate-400 hover:text-white"
              }`}
            >{f.replace("_", " ")}</button>
          ))}
        </div>
        <div className="flex gap-1">
          {PRIORITIES.map(p => (
            <button key={p} onClick={() => setPriorityFilter(p)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize transition-all ${
                priorityFilter === p ? "bg-purple-500 text-white" : "bg-white/5 text-slate-400 hover:text-white"
              }`}
            >{p}</button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Issues list */}
        <div className="lg:col-span-2 space-y-2">
          <AnimatePresence mode="popLayout">
            {filtered.map((issue, idx) => (
              <motion.div
                layout key={issue.id}
                initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.2, delay: idx * 0.03 }}
                onClick={() => setSelected(issue)}
                className={`glass-panel p-4 cursor-pointer relative overflow-hidden transition-all border ${
                  selected?.id === issue.id ? "border-blue-500/40 shadow-[0_0_20px_rgba(59,130,246,0.15)]" :
                  issue.priority === "high" ? "border-red-500/25 hover:border-red-500/40" : "border-white/8 hover:border-white/15"
                }`}
              >
                {/* Priority accent */}
                <div className={`absolute left-0 top-0 bottom-0 w-0.5 ${
                  issue.priority === "high" ? "bg-red-400 shadow-[0_0_8px_#ef4444]" :
                  issue.priority === "medium" ? "bg-amber-400" : "bg-emerald-400"
                }`} />
                <div className="flex items-center gap-3 pl-2">
                  <div className={`p-2 rounded-lg shrink-0 ${
                    issue.status === "resolved" ? "bg-emerald-500/15 text-emerald-400" :
                    issue.priority === "high" ? "bg-red-500/15 text-red-400" : "bg-amber-500/15 text-amber-400"
                  }`}>
                    {issue.status === "resolved" ? <CheckCircle size={16} /> : <AlertTriangle size={16} />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-bold text-sm text-white leading-tight truncate">{issue.title}</p>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className={`text-[9px] font-black px-2 py-0.5 rounded-full border ${
                          issue.priority === "high" ? "bg-red-500/15 border-red-500/30 text-red-400" :
                          issue.priority === "medium" ? "bg-amber-500/15 border-amber-500/30 text-amber-400" :
                          "bg-emerald-500/15 border-emerald-500/30 text-emerald-400"
                        }`}>{issue.priority}</span>
                        <span className={`text-[9px] font-black ${issue.prediction > 80 ? "text-red-400" : issue.prediction > 50 ? "text-amber-400" : "text-emerald-400"}`}>
                          {issue.prediction}% fail
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 mt-1 text-[10px] text-slate-500">
                      <span className="font-mono">#{issue.infraId}</span>
                      <span>{issue.assignedTo}</span>
                      <span className={`capitalize font-semibold ${
                        issue.status === "resolved" ? "text-emerald-400" : issue.status === "in_progress" ? "text-blue-400" : "text-amber-400"
                      }`}>{issue.status.replace("_", " ")}</span>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
          {filtered.length === 0 && (
            <div className="glass-panel p-12 text-center">
              <CheckCircle className="mx-auto text-emerald-500/50 mb-3" size={40} />
              <p className="text-slate-300 font-bold">No incidents found</p>
              <p className="text-slate-600 text-sm mt-1">All filtered systems are operational</p>
            </div>
          )}
        </div>

        {/* Detail panel */}
        <div className="glass-panel p-5 h-fit sticky top-0">
          <AnimatePresence mode="wait">
            {selected ? (
              <motion.div key={selected.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                <div className="flex items-start gap-3 mb-4">
                  <div className={`p-2 rounded-lg ${selected.priority === "high" ? "bg-red-500/15 text-red-400" : "bg-amber-500/15 text-amber-400"}`}>
                    <AlertTriangle size={18} />
                  </div>
                  <div>
                    <p className="font-black text-white text-sm leading-tight">{selected.title}</p>
                    <p className="text-slate-500 text-xs mt-0.5">ID: {selected.id}</p>
                  </div>
                </div>

                {/* Failure probability bar */}
                <div className="mb-4">
                  <div className="flex justify-between text-[10px] mb-1">
                    <span className="text-slate-500 font-semibold uppercase tracking-wider">Failure Probability</span>
                    <span className={`font-black ${selected.prediction > 80 ? "text-red-400" : selected.prediction > 50 ? "text-amber-400" : "text-emerald-400"}`}>
                      {selected.prediction}%
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }} animate={{ width: `${selected.prediction}%` }} transition={{ duration: 0.5 }}
                      className={`h-full rounded-full ${selected.prediction > 80 ? "bg-red-400" : selected.prediction > 50 ? "bg-amber-400" : "bg-emerald-400"}`}
                    />
                  </div>
                </div>

                {/* Info grid */}
                <div className="grid grid-cols-2 gap-2 text-xs mb-4">
                  {[
                    ["Asset", selected.infraId], ["Type", selected.type?.replace("_", " ")],
                    ["Priority", selected.priority], ["Assigned", selected.assignedTo],
                    ["Created", new Date(selected.createdAt).toLocaleDateString()],
                    ["Status", selected.status?.replace("_", " ")],
                  ].map(([k, v]) => (
                    <div key={k} className="bg-white/3 rounded-lg p-2">
                      <p className="text-slate-500 text-[9px] uppercase tracking-wider mb-0.5">{k}</p>
                      <p className="font-bold text-white capitalize truncate">{v}</p>
                    </div>
                  ))}
                </div>

                {/* Actions */}
                <div className="space-y-2">
                  <p className="text-[10px] text-slate-500 uppercase tracking-wider font-bold">Update Status</p>
                  {["pending", "in_progress", "resolved"].map(s => (
                    <button
                      key={s}
                      onClick={() => handleUpdate(selected.id, { status: s })}
                      className={`w-full py-2 rounded-xl text-xs font-bold capitalize border transition-all ${
                        selected.status === s
                          ? s === "resolved" ? "bg-emerald-500/20 border-emerald-500/40 text-emerald-400" :
                            s === "in_progress" ? "bg-blue-500/20 border-blue-500/40 text-blue-400" :
                            "bg-amber-500/20 border-amber-500/40 text-amber-400"
                          : "bg-white/3 border-white/10 text-slate-400 hover:bg-white/8"
                      }`}
                    >
                      {s.replace("_", " ")}
                    </button>
                  ))}
                </div>
              </motion.div>
            ) : (
              <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-10">
                <ShieldAlert className="mx-auto text-slate-700 mb-3" size={32} />
                <p className="text-slate-500 text-sm">Select an incident to view details</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
