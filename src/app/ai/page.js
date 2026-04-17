"use client";

import { useEffect, useState } from "react";
import { subscribeToInfrastructure, computeAIPrediction } from "../../lib/dataService";
import { motion, AnimatePresence } from "framer-motion";
import { Brain, TrendingDown, Clock, BarChart2, Zap, Shield } from "lucide-react";
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer,
  ReferenceLine, CartesianGrid
} from "recharts";

// Neural network pulse animation SVG
function NeuralPulse({ score }) {
  const nodes = [
    [50, 20], [20, 50], [80, 50], [35, 80], [65, 80], [50, 110]
  ];
  const edges = [[0,1],[0,2],[1,3],[2,4],[1,4],[2,3],[3,5],[4,5]];
  const dangerColor = score < 30 ? "#ef4444" : score < 60 ? "#f59e0b" : "#10b981";

  return (
    <svg viewBox="0 0 100 130" className="w-28 h-28 opacity-80">
      {edges.map(([a, b], i) => (
        <line key={i}
          x1={nodes[a][0]} y1={nodes[a][1]} x2={nodes[b][0]} y2={nodes[b][1]}
          stroke={dangerColor} strokeWidth="0.5" strokeOpacity="0.4"
        />
      ))}
      {nodes.map(([x, y], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r="4" fill={dangerColor} fillOpacity="0.2" stroke={dangerColor} strokeWidth="0.5" />
          <circle cx={x} cy={y} r="2" fill={dangerColor}>
            <animate attributeName="r" values="2;3;2" dur={`${1.2 + i * 0.3}s`} repeatCount="indefinite" />
            <animate attributeName="fillOpacity" values="0.7;1;0.7" dur={`${1.2 + i * 0.3}s`} repeatCount="indefinite" />
          </circle>
        </g>
      ))}
    </svg>
  );
}

// Build degradation projection from current health
function buildProjection(infra) {
  const score = infra.healthScore || 80;
  const history = infra.history || [score];
  const trend = history.length > 1 ? (history[history.length - 1] - history[0]) / history.length : -0.5;
  return Array.from({ length: 12 }, (_, i) => {
    const projected = Math.max(0, score + trend * (i + 1) * 1.5 + (Math.random() - 0.5) * 2);
    return {
      month: `M+${i + 1}`,
      projected: +projected.toFixed(1),
      threshold: 30,
    };
  });
}

export default function AIPredictorPage() {
  const [infra, setInfra] = useState([]);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    const u = subscribeToInfrastructure(data => {
      setInfra(data);
      if (!selected) setSelected(data[0]);
      else {
        const updated = data.find(i => i.id === selected.id);
        if (updated) setSelected(updated);
      }
    });
    return () => u();
  }, []);

  const prediction = selected ? computeAIPrediction(selected) : null;
  const projection = selected ? buildProjection(selected) : [];

  const failureMonth = projection.findIndex(p => p.projected <= 30);
  const failureLabel = failureMonth >= 0 ? `Month +${failureMonth + 1}` : "Beyond Horizon";

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-black flex items-center gap-3">
          <Brain className="text-purple-400" size={28} />
          AI Failure Predictor
        </h1>
        <p className="text-slate-500 text-sm mt-1">Neural trend analysis & predictive maintenance engine</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Asset selector list */}
        <div className="glass-panel p-4 space-y-2">
          <p className="text-xs text-slate-500 uppercase tracking-wider font-bold mb-3">Select Infrastructure Asset</p>
          {infra.map(item => {
            const pred = computeAIPrediction(item);
            return (
              <motion.button
                key={item.id}
                whileHover={{ x: 4 }}
                onClick={() => setSelected(item)}
                className={`w-full text-left px-3 py-3 rounded-xl text-sm border transition-all ${
                  selected?.id === item.id
                    ? "bg-purple-500/15 border-purple-500/40 shadow-[0_0_15px_rgba(168,85,247,0.15)]"
                    : "bg-white/3 border-white/8 hover:bg-white/5"
                }`}
              >
                <div className="flex justify-between items-start">
                  <div>
                    <p className="font-bold text-white text-sm leading-tight">{item.name}</p>
                    <p className="text-slate-500 text-[10px] capitalize mt-0.5">{item.type}</p>
                  </div>
                  <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                    pred.riskLevel === "critical" ? "bg-red-500/20 text-red-400" :
                    pred.riskLevel === "high" ? "bg-orange-500/20 text-orange-400" :
                    pred.riskLevel === "medium" ? "bg-amber-500/20 text-amber-400" :
                    "bg-emerald-500/20 text-emerald-400"
                  }`}>{pred.riskLevel}</span>
                </div>
                <div className="mt-2 h-1 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      item.healthScore < 30 ? "bg-red-400" : item.healthScore < 65 ? "bg-amber-400" : "bg-emerald-400"
                    }`}
                    style={{ width: `${item.healthScore}%` }}
                  />
                </div>
              </motion.button>
            );
          })}
        </div>

        {/* AI Panel */}
        <div className="lg:col-span-2 space-y-5">
          {selected && prediction && (
            <>
              {/* Summary cards */}
              <div className="grid grid-cols-3 gap-3">
                {[
                  { icon: TrendingDown, label: "Failure Risk", value: `${prediction.failProbability}%`, color: prediction.failProbability > 60 ? "red" : prediction.failProbability > 35 ? "amber" : "emerald" },
                  { icon: Clock, label: "Days to Failure", value: prediction.daysToFailure === 0 ? "NOW" : `~${prediction.daysToFailure}d`, color: prediction.daysToFailure < 14 ? "red" : prediction.daysToFailure < 60 ? "amber" : "emerald" },
                  { icon: Zap, label: "Estimated Break", value: failureLabel, color: "purple" },
                ].map(card => (
                  <div key={card.label} className={`glass-panel p-4 border border-${card.color}-500/20 bg-${card.color}-500/5`}>
                    <card.icon size={16} className={`text-${card.color}-400 mb-2`} />
                    <p className="text-[10px] text-slate-500 uppercase tracking-wider">{card.label}</p>
                    <p className={`text-xl font-black text-${card.color}-400 mt-1`}>{card.value}</p>
                  </div>
                ))}
              </div>

              {/* Recommendation */}
              <div className={`glass-panel p-4 border ${
                prediction.riskLevel === "critical" ? "border-red-500/40 bg-red-500/5" :
                prediction.riskLevel === "high" ? "border-orange-500/30 bg-orange-500/5" :
                "border-blue-500/20"
              }`}>
                <div className="flex items-start gap-4">
                  <NeuralPulse score={selected.healthScore} />
                  <div className="flex-1">
                    <p className="text-[10px] uppercase tracking-wider text-slate-500 mb-1 font-bold">AI Recommendation</p>
                    <p className="text-base font-bold text-white mb-3">{prediction.recommendation}</p>
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div>
                        <p className="text-slate-500">Asset</p>
                        <p className="font-bold text-white mt-0.5">{selected.name}</p>
                      </div>
                      <div>
                        <p className="text-slate-500">Health Score</p>
                        <p className={`font-black mt-0.5 ${selected.healthScore < 30 ? "text-red-400" : selected.healthScore < 65 ? "text-amber-400" : "text-emerald-400"}`}>
                          {selected.healthScore.toFixed(1)} / 100
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-500">Maintenance Due</p>
                        <p className="font-bold text-white mt-0.5">{selected.maintenanceDue || "Not Scheduled"}</p>
                      </div>
                      <div>
                        <p className="text-slate-500">Risk Level</p>
                        <p className={`font-black uppercase mt-0.5 ${
                          prediction.riskLevel === "critical" ? "text-red-400" :
                          prediction.riskLevel === "high" ? "text-orange-400" :
                          prediction.riskLevel === "medium" ? "text-amber-400" : "text-emerald-400"
                        }`}>{prediction.riskLevel}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Degradation projection */}
              <div className="glass-panel p-5">
                <h3 className="text-sm font-bold mb-4 flex items-center gap-2">
                  <BarChart2 size={16} className="text-purple-400" />
                  12-Month Degradation Projection
                  <span className="ml-auto text-[10px] text-purple-400 bg-purple-500/10 px-2 py-0.5 rounded">AI Simulated</span>
                </h3>
                <div className="h-52">
                  <ResponsiveContainer>
                    <LineChart data={projection} margin={{ top: 5, right: 5, bottom: 0, left: -20 }}>
                      <CartesianGrid stroke="#1e293b" strokeDasharray="4 4" />
                      <XAxis dataKey="month" stroke="#334155" fontSize={9} tickLine={false} axisLine={false} />
                      <YAxis domain={[0, 100]} stroke="#334155" fontSize={9} tickLine={false} axisLine={false} />
                      <ReferenceLine y={30} stroke="#ef4444" strokeDasharray="5 5" label={{ value: "CRITICAL THRESHOLD", fontSize: 9, fill: "#ef4444", position: "insideTopLeft" }} />
                      <ReferenceLine y={65} stroke="#f59e0b" strokeDasharray="5 5" label={{ value: "WARNING THRESHOLD", fontSize: 9, fill: "#f59e0b", position: "insideTopLeft" }} />
                      <Tooltip contentStyle={{ background: "#0f172a", border: "1px solid #1e293b", borderRadius: 8, fontSize: 10 }} />
                      <Line
                        type="monotone" dataKey="projected" stroke="#8b5cf6" strokeWidth={2}
                        dot={{ r: 2, fill: "#8b5cf6" }} activeDot={{ r: 5 }} name="Projected Health"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
