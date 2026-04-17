"use client";

import { useEffect, useState } from "react";
import { subscribeToIssues, subscribeToComplaints, updateIssue, updateComplaint, exportToCSV } from "../../lib/dataService";
import { subscribeToInfrastructure } from "../../lib/dataService";
import { motion } from "framer-motion";
import { Settings, Database, CheckCircle2, Download, Search, Wrench } from "lucide-react";

export default function AdminPage() {
  const [issues, setIssues] = useState([]);
  const [infra, setInfra] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [tab, setTab] = useState("issues");
  const [search, setSearch] = useState("");

  useEffect(() => {
    const u1 = subscribeToIssues(setIssues);
    const u2 = subscribeToInfrastructure(setInfra);
    const u3 = subscribeToComplaints(setComplaints);
    return () => { u1(); u2(); u3(); };
  }, []);

  const handleIssueUpdate = (id, updates) => updateIssue(id, updates);
  const handleComplaintUpdate = (id, updates) => updateComplaint(id, updates);

  const filteredIssues = issues.filter(i =>
    !search || i.title?.toLowerCase().includes(search.toLowerCase()) || i.infraId?.toLowerCase().includes(search.toLowerCase())
  );
  const filteredInfra = infra.filter(i =>
    !search || i.name?.toLowerCase().includes(search.toLowerCase()) || i.type?.toLowerCase().includes(search.toLowerCase())
  );

  const pendingIssues = issues.filter(i => i.status !== "resolved").length;
  const criticalCount = infra.filter(i => i.status === "critical").length;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-black flex items-center gap-3 text-transparent bg-clip-text bg-gradient-to-r from-red-400 via-orange-400 to-amber-400">
          <Settings className="text-orange-400" size={28} />
          Admin Command Center
        </h1>
        <p className="text-slate-500 text-sm">Full control — manage assets, incidents, and complaints</p>
      </div>

      {/* Top stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: "Total Assets", value: infra.length, color: "blue" },
          { label: "Active Issues", value: pendingIssues, color: "red" },
          { label: "Critical Assets", value: criticalCount, color: "orange" },
          { label: "Complaints", value: complaints.filter(c => c.status !== "resolved").length, color: "amber" },
        ].map(s => (
          <div key={s.label} className={`glass-panel p-3 text-center border border-${s.color}-500/20`}>
            <p className={`text-3xl font-black text-${s.color}-400`}>{s.value}</p>
            <p className="text-[10px] text-slate-500 mt-0.5 uppercase tracking-wider">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <div className="glass-panel p-3 flex items-center gap-3">
        <div className="flex gap-1">
          {["issues", "infrastructure", "complaints"].map(t => (
            <button key={t} onClick={() => setTab(t)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize transition-all ${
                tab === t ? "bg-blue-500 text-white shadow-lg shadow-blue-500/25" : "bg-white/5 text-slate-400 hover:text-white"
              }`}>{t}</button>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-2">
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-xs">
            <Search size={12} className="text-slate-500" />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search..." className="bg-transparent outline-none text-slate-300 placeholder-slate-600 w-28" />
          </div>
          <button
            onClick={() => exportToCSV(tab === "issues" ? issues : tab === "infrastructure" ? infra : complaints, `nexus_${tab}_export`)}
            className="flex items-center gap-1 px-3 py-1.5 bg-white/5 border border-white/10 rounded-lg text-slate-400 hover:text-white text-xs font-bold transition-all"
          >
            <Download size={12} /> Export
          </button>
        </div>
      </div>

      {/* Content */}
      <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>

        {/* ISSUES TABLE */}
        {tab === "issues" && (
          <div className="glass-panel overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-white/5">
                    {["Title", "Asset", "Priority", "Assigned To", "AI Score", "Status", "Action"].map(h => (
                      <th key={h} className="px-4 py-3 text-left text-[10px] text-slate-500 uppercase tracking-wider font-bold">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filteredIssues.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).map((issue, i) => (
                    <tr key={issue.id} className="border-b border-white/4 hover:bg-white/3 transition-colors">
                      <td className="px-4 py-3">
                        <p className="font-bold text-white text-sm">{issue.title}</p>
                        <p className="text-[10px] text-slate-600 font-mono">{issue.id}</p>
                      </td>
                      <td className="px-4 py-3 text-xs font-mono text-blue-400">{issue.infraId}</td>
                      <td className="px-4 py-3">
                        <span className={`text-[10px] font-black uppercase px-2 py-1 rounded-full ${
                          issue.priority === "high" ? "bg-red-500/20 text-red-400" :
                          issue.priority === "medium" ? "bg-amber-500/20 text-amber-400" : "bg-emerald-500/20 text-emerald-400"
                        }`}>{issue.priority}</span>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-400">{issue.assignedTo}</td>
                      <td className="px-4 py-3">
                        <span className={`text-sm font-black ${issue.prediction > 80 ? "text-red-400" : issue.prediction > 50 ? "text-amber-400" : "text-emerald-400"}`}>{issue.prediction}%</span>
                      </td>
                      <td className="px-4 py-3">
                        <select value={issue.status}
                          onChange={e => handleIssueUpdate(issue.id, { status: e.target.value })}
                          className={`text-[10px] font-bold bg-transparent border rounded-lg px-2 py-1 focus:outline-none cursor-pointer ${
                            issue.status === "resolved" ? "border-emerald-500/40 text-emerald-400" :
                            issue.status === "in_progress" ? "border-blue-500/40 text-blue-400" :
                            "border-amber-500/40 text-amber-400"
                          }`}>
                          <option value="pending">Pending</option>
                          <option value="in_progress">In Progress</option>
                          <option value="resolved">Resolved</option>
                        </select>
                      </td>
                      <td className="px-4 py-3">
                        {issue.status !== "resolved" && (
                          <button onClick={() => handleIssueUpdate(issue.id, { status: "resolved" })}
                            className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 transition-colors" title="Quick resolve">
                            <Wrench size={13} />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {filteredIssues.length === 0 && <div className="py-8 text-center text-slate-500 text-sm">No issues match your search.</div>}
            </div>
          </div>
        )}

        {/* INFRASTRUCTURE TABLE */}
        {tab === "infrastructure" && (
          <div className="glass-panel overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-white/5">
                    {["Name", "Type", "Health Score", "Status", "Next Maintenance"].map(h => (
                      <th key={h} className="px-4 py-3 text-left text-[10px] text-slate-500 uppercase tracking-wider font-bold">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filteredInfra.sort((a, b) => a.healthScore - b.healthScore).map((item) => (
                    <tr key={item.id} className="border-b border-white/4 hover:bg-white/3 transition-colors">
                      <td className="px-4 py-3">
                        <p className="font-bold text-white">{item.name}</p>
                        <p className="text-[10px] font-mono text-slate-600">{item.id}</p>
                      </td>
                      <td className="px-4 py-3"><span className="text-[10px] uppercase font-bold text-slate-400 bg-slate-800 px-2 py-0.5 rounded">{item.type}</span></td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="h-1.5 w-20 rounded-full bg-slate-800 overflow-hidden">
                            <div className={`h-full rounded-full ${item.healthScore < 30 ? "bg-red-400" : item.healthScore < 65 ? "bg-amber-400" : "bg-emerald-400"}`}
                              style={{ width: `${item.healthScore}%` }} />
                          </div>
                          <span className={`text-sm font-black ${item.healthScore < 30 ? "text-red-400" : item.healthScore < 65 ? "text-amber-400" : "text-emerald-400"}`}>
                            {item.healthScore.toFixed(0)}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`text-[10px] font-black uppercase px-2 py-1 rounded-full ${
                          item.status === "critical" ? "bg-red-500/20 text-red-400 animate-pulse" :
                          item.status === "warning" ? "bg-amber-500/20 text-amber-400" : "bg-emerald-500/20 text-emerald-400"
                        }`}>{item.status}</span>
                      </td>
                      <td className="px-4 py-3 text-xs font-mono text-slate-400">{item.maintenanceDue || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* COMPLAINTS TABLE */}
        {tab === "complaints" && (
          <div className="glass-panel overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-white/5">
                    {["Title", "Description", "Date", "Status", "Action"].map(h => (
                      <th key={h} className="px-4 py-3 text-left text-[10px] text-slate-500 uppercase tracking-wider font-bold">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {complaints.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).map(c => (
                    <tr key={c.id} className="border-b border-white/4 hover:bg-white/3 transition-colors">
                      <td className="px-4 py-3 font-bold text-white max-w-48 truncate">{c.title}</td>
                      <td className="px-4 py-3 text-xs text-slate-400 max-w-64 truncate">{c.description}</td>
                      <td className="px-4 py-3 text-xs text-slate-500 font-mono">{new Date(c.createdAt).toLocaleDateString()}</td>
                      <td className="px-4 py-3">
                        <select value={c.status}
                          onChange={e => handleComplaintUpdate(c.id, { status: e.target.value })}
                          className={`text-[10px] font-bold bg-transparent border rounded-lg px-2 py-1 focus:outline-none cursor-pointer ${
                            c.status === "resolved" ? "border-emerald-500/40 text-emerald-400" :
                            c.status === "in_progress" ? "border-blue-500/40 text-blue-400" : "border-amber-500/40 text-amber-400"
                          }`}>
                          <option value="pending">Pending</option>
                          <option value="in_progress">In Progress</option>
                          <option value="resolved">Resolved</option>
                        </select>
                      </td>
                      <td className="px-4 py-3">
                        <button onClick={() => handleComplaintUpdate(c.id, { status: "resolved" })}
                          className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 transition-colors">
                          <CheckCircle2 size={13} />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {complaints.length === 0 && (
                    <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-500">No complaints recorded.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}
