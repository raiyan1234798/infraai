"use client";

import { useEffect, useState } from "react";
import { subscribeToComplaints, submitComplaint, updateComplaint } from "../../lib/dataService";
import { motion, AnimatePresence } from "framer-motion";
import { MessageSquare, Send, MapPin, Camera, CheckCircle, Clock, AlertCircle, X } from "lucide-react";

const STATUS_CONFIG = {
  pending: { label: "Pending Review", color: "amber", icon: Clock },
  in_progress: { label: "In Progress", color: "blue", icon: AlertCircle },
  resolved: { label: "Resolved", color: "emerald", icon: CheckCircle },
};

export default function ComplaintsPage() {
  const [complaints, setComplaints] = useState([]);
  const [form, setForm] = useState({ title: "", description: "", category: "road" });
  const [location, setLocation] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    return subscribeToComplaints(setComplaints);
  }, []);

  const handleLocate = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(pos => {
        setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      }, () => {
        // Fallback mock location
        setLocation({ lat: 40.7128 + (Math.random() - 0.5) * 0.05, lng: -74.0060 + (Math.random() - 0.5) * 0.05 });
      });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    await submitComplaint({ ...form, userId: "citizen-anon", location: location || { lat: 40.7128, lng: -74.006 }, createdAt: new Date().toISOString() });
    setForm({ title: "", description: "", category: "road" });
    setLocation(null);
    setSubmitting(false);
    setSuccess(true);
    setTimeout(() => setSuccess(false), 3000);
  };

  const stats = {
    total: complaints.length,
    pending: complaints.filter(c => c.status === "pending").length,
    resolved: complaints.filter(c => c.status === "resolved").length,
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-black flex items-center gap-3">
          <MessageSquare className="text-emerald-400" size={28} />
          Public Complaint Portal
        </h1>
        <p className="text-slate-500 text-sm">Citizen-reported infrastructure issues & feedback</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: "Total Reports", value: stats.total, color: "blue" },
          { label: "Under Review", value: stats.pending, color: "amber" },
          { label: "Resolved", value: stats.resolved, color: "emerald" },
        ].map(s => (
          <div key={s.label} className={`glass-panel p-3 border border-${s.color}-500/20 bg-${s.color}-500/5`}>
            <p className="text-[10px] text-slate-500 uppercase tracking-wider font-bold">{s.label}</p>
            <p className={`text-2xl font-black text-${s.color}-400 mt-0.5`}>{s.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        {/* Form */}
        <motion.div className="lg:col-span-2 glass-panel p-5">
          <h3 className="text-sm font-bold mb-4">Submit New Report</h3>

          <AnimatePresence>
            {success && (
              <motion.div
                initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
                className="mb-4 p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center gap-2 text-sm text-emerald-400"
              >
                <CheckCircle size={16} /> Report submitted successfully!
              </motion.div>
            )}
          </AnimatePresence>

          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label className="text-[10px] text-slate-500 uppercase tracking-wider font-bold block mb-1">Category</label>
              <select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-800/60 border border-white/10 text-white text-sm focus:border-blue-500/60 focus:outline-none transition-colors">
                <option value="road">Road Damage</option>
                <option value="bridge">Bridge Issue</option>
                <option value="pipeline">Water/Gas Pipeline</option>
                <option value="streetlight">Street Lighting</option>
                <option value="other">Other Infrastructure</option>
              </select>
            </div>
            <div>
              <label className="text-[10px] text-slate-500 uppercase tracking-wider font-bold block mb-1">Issue Title</label>
              <input required value={form.title} onChange={e => setForm({ ...form, title: e.target.value })}
                placeholder="E.g., Deep pothole at 5th & Main"
                className="w-full px-3 py-2.5 rounded-xl bg-slate-800/60 border border-white/10 text-white text-sm focus:border-blue-500/60 focus:outline-none transition-colors" />
            </div>
            <div>
              <label className="text-[10px] text-slate-500 uppercase tracking-wider font-bold block mb-1">Description</label>
              <textarea required rows={3} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })}
                placeholder="Describe the problem in detail..."
                className="w-full px-3 py-2.5 rounded-xl bg-slate-800/60 border border-white/10 text-white text-sm focus:border-blue-500/60 focus:outline-none transition-colors resize-none" />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={handleLocate}
                className={`flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold border transition-all ${
                  location ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-400" : "bg-white/5 border-white/10 text-slate-400 hover:text-white"
                }`}>
                <MapPin size={13} /> {location ? "Location Set ✓" : "Tag Location"}
              </button>
              <button type="button"
                className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold bg-white/5 border border-white/10 text-slate-400 hover:text-white transition-all">
                <Camera size={13} /> Add Photo
              </button>
            </div>

            {location && (
              <p className="text-[10px] font-mono text-slate-600 bg-slate-900/60 px-2 py-1 rounded">
                📍 {location.lat.toFixed(5)}, {location.lng.toFixed(5)}
              </p>
            )}

            <button type="submit" disabled={submitting}
              className="w-full py-3 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-2 disabled:opacity-50 shadow-lg shadow-emerald-500/20">
              {submitting ? (
                <><div className="animate-spin h-4 w-4 border-2 border-white border-r-transparent rounded-full" /> Submitting...</>
              ) : (
                <><Send size={14} /> Submit Report</>
              )}
            </button>
          </form>
        </motion.div>

        {/* Complaints list */}
        <div className="lg:col-span-3 space-y-2">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-bold">All Reports ({complaints.length})</h3>
          </div>
          <div className="space-y-2 max-h-[calc(100vh-280px)] overflow-y-auto pr-1">
            <AnimatePresence>
              {[...complaints].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).map((c, i) => {
                const sc = STATUS_CONFIG[c.status] || STATUS_CONFIG.pending;
                const Icon = sc.icon;
                return (
                  <motion.div
                    key={c.id}
                    initial={{ opacity: 0, x: 15 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}
                    className={`glass-panel p-4 border border-${sc.color}-500/20`}
                  >
                    <div className="flex items-start gap-3">
                      <div className={`p-2 rounded-lg bg-${sc.color}-500/15 text-${sc.color}-400 shrink-0 mt-0.5`}>
                        <Icon size={14} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-bold text-sm text-white leading-tight">{c.title}</p>
                          <span className={`shrink-0 text-[9px] font-black uppercase px-2 py-0.5 rounded-full bg-${sc.color}-500/15 text-${sc.color}-400 border border-${sc.color}-500/25`}>
                            {sc.label}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 mt-1 line-clamp-2">{c.description}</p>
                        <div className="flex items-center gap-3 mt-2 text-[10px] text-slate-600">
                          <span className="capitalize font-semibold text-slate-500">{c.category || "General"}</span>
                          <span>{new Date(c.createdAt).toLocaleDateString()}</span>
                          {c.location?.lat !== 0 && (
                            <span className="font-mono text-blue-500/60">📍 {c.location?.lat?.toFixed(3)}</span>
                          )}
                        </div>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
            {complaints.length === 0 && (
              <div className="text-center py-12">
                <MessageSquare className="mx-auto text-slate-700 mb-2" size={32} />
                <p className="text-slate-500 text-sm">No reports yet</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
