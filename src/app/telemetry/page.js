"use client";

import { useEffect, useState } from "react";
import { subscribeToInfrastructure } from "../../lib/dataService";
import { motion } from "framer-motion";
import { Cpu, Thermometer, Wind, Droplets, Zap, Activity } from "lucide-react";

// Animated gauge component
function SensorGauge({ label, value, max, unit, color, icon: Icon }) {
  const pct = Math.min(100, Math.max(0, (value / max) * 100));
  const angle = -135 + (pct / 100) * 270;
  const dangerPct = pct > 85 ? "red" : pct > 60 ? "amber" : color;
  const colorMap = { emerald: "#10b981", blue: "#3b82f6", amber: "#f59e0b", red: "#ef4444", purple: "#8b5cf6", cyan: "#06b6d4" };
  const strokeColor = colorMap[dangerPct] || colorMap[color];

  // SVG arc math
  const cx = 60, cy = 60, r = 45;
  const startAngle = -225 * (Math.PI / 180);
  const endAngle = (45) * (Math.PI / 180);
  const arcAngle = endAngle - startAngle;
  const fillAngle = startAngle + arcAngle * (pct / 100);

  const sx = cx + r * Math.cos(startAngle), sy = cy + r * Math.sin(startAngle);
  const ex = cx + r * Math.cos(fillAngle), ey = cy + r * Math.sin(fillAngle);
  const largeArc = pct > 50 ? 1 : 0;

  const bgx2 = cx + r * Math.cos(endAngle), bgy2 = cy + r * Math.sin(endAngle);

  return (
    <motion.div
      whileHover={{ scale: 1.04 }}
      className={`glass-panel p-4 flex flex-col items-center gap-2 relative overflow-hidden border ${
        dangerPct === "red" ? "border-red-500/40" : dangerPct === "amber" ? "border-amber-500/25" : "border-white/8"
      }`}
    >
      {dangerPct === "red" && <div className="absolute top-2 right-2 w-2 h-2 rounded-full bg-red-500 animate-ping" />}
      <svg width="120" height="80" viewBox="0 0 120 100">
        {/* Background arc */}
        <path
          d={`M ${sx.toFixed(1)},${sy.toFixed(1)} A ${r},${r} 0 1,1 ${bgx2.toFixed(1)},${bgy2.toFixed(1)}`}
          fill="none" stroke="#1e293b" strokeWidth="8" strokeLinecap="round"
        />
        {/* Filled arc */}
        {pct > 0 && (
          <path
            d={`M ${sx.toFixed(1)},${sy.toFixed(1)} A ${r},${r} 0 ${largeArc},1 ${ex.toFixed(1)},${ey.toFixed(1)}`}
            fill="none" stroke={strokeColor} strokeWidth="8" strokeLinecap="round"
            style={{ filter: `drop-shadow(0 0 6px ${strokeColor}88)` }}
          />
        )}
        {/* Needle */}
        <line
          x1={cx} y1={cy}
          x2={cx + (r - 12) * Math.cos(fillAngle)}
          y2={cy + (r - 12) * Math.sin(fillAngle)}
          stroke={strokeColor} strokeWidth="1.5" strokeLinecap="round"
        />
        <circle cx={cx} cy={cy} r="3" fill={strokeColor} />
      </svg>
      <div className="text-center -mt-4">
        <p className="text-lg font-black text-white">{typeof value === "number" ? value.toFixed(1) : value}<span className="text-xs text-slate-400 font-normal ml-0.5">{unit}</span></p>
        <div className="flex items-center justify-center gap-1 mt-0.5">
          <Icon size={10} style={{ color: strokeColor }} />
          <p className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">{label}</p>
        </div>
      </div>
    </motion.div>
  );
}

// Sparkline mini chart
function Sparkline({ data, color }) {
  if (!data || data.length < 2) return null;
  const max = Math.max(...data), min = Math.min(...data);
  const range = max - min || 1;
  const w = 80, h = 24;
  const pts = data.map((v, i) => `${(i / (data.length - 1)) * w},${h - ((v - min) / range) * h}`).join(" ");
  return (
    <svg width={w} height={h} className="opacity-70">
      <polyline points={pts} fill="none" stroke={color} strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

const SENSOR_CONFIG = {
  bridge: [
    { key: "vibration", label: "Vibration", max: 3, unit: "g", color: "blue", icon: Activity },
    { key: "load", label: "Load", max: 100, unit: "%", color: "cyan", icon: Zap },
    { key: "temperature", label: "Temp", max: 60, unit: "°C", color: "amber", icon: Thermometer },
    { key: "windSpeed", label: "Wind", max: 100, unit: "km/h", color: "purple", icon: Wind },
  ],
  pipeline: [
    { key: "pressure", label: "Pressure", max: 150, unit: "kPa", color: "blue", icon: Activity },
    { key: "flowRate", label: "Flow Rate", max: 120, unit: "L/s", color: "cyan", icon: Droplets },
    { key: "leakIndex", label: "Leak Index", max: 1, unit: "", color: "red", icon: Zap },
    { key: "temperature", label: "Temp", max: 60, unit: "°C", color: "amber", icon: Thermometer },
  ],
  road: [
    { key: "trafficDensity", label: "Traffic", max: 100, unit: "%", color: "blue", icon: Activity },
    { key: "surfaceIntegrity", label: "Integrity", max: 100, unit: "%", color: "emerald", icon: Zap },
    { key: "temperature", label: "Temp", max: 60, unit: "°C", color: "amber", icon: Thermometer },
  ],
  streetlight: [
    { key: "powerDraw", label: "Power Draw", max: 100, unit: "%", color: "amber", icon: Zap },
    { key: "faultCount", label: "Faults", max: 20, unit: "", color: "red", icon: Activity },
    { key: "temperature", label: "Temp", max: 70, unit: "°C", color: "cyan", icon: Thermometer },
  ],
};

export default function TelemetryPage() {
  const [infra, setInfra] = useState([]);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    return subscribeToInfrastructure(data => {
      setInfra(data);
      setSelected(prev => prev ? (data.find(i => i.id === prev.id) || data[0]) : data[0]);
    });
  }, []);

  const sensors = selected ? (SENSOR_CONFIG[selected.type] || []) : [];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-black flex items-center gap-3">
          <Cpu className="text-cyan-400" size={28} />
          IoT Telemetry Center
        </h1>
        <p className="text-slate-500 text-sm">Live sensor data from all connected infrastructure nodes</p>
      </div>

      {/* Asset table with sparklines */}
      <div className="glass-panel overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/5">
                <th className="px-4 py-3 text-left text-[10px] text-slate-500 uppercase tracking-wider font-bold">Asset</th>
                <th className="px-4 py-3 text-left text-[10px] text-slate-500 uppercase tracking-wider font-bold">Type</th>
                <th className="px-4 py-3 text-left text-[10px] text-slate-500 uppercase tracking-wider font-bold">Health Trend</th>
                <th className="px-4 py-3 text-left text-[10px] text-slate-500 uppercase tracking-wider font-bold">Score</th>
                <th className="px-4 py-3 text-left text-[10px] text-slate-500 uppercase tracking-wider font-bold">Status</th>
                <th className="px-4 py-3 text-left text-[10px] text-slate-500 uppercase tracking-wider font-bold">Next Maint.</th>
                <th className="px-4 py-3 text-[10px] text-slate-500 uppercase tracking-wider font-bold">Inspect</th>
              </tr>
            </thead>
            <tbody>
              {infra.map((item, idx) => (
                <motion.tr
                  key={item.id}
                  initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: idx * 0.05 }}
                  onClick={() => setSelected(item)}
                  className={`border-b border-white/4 cursor-pointer transition-colors ${
                    selected?.id === item.id ? "bg-blue-500/10" : "hover:bg-white/3"
                  }`}
                >
                  <td className="px-4 py-3 font-bold text-white text-sm">{item.name}</td>
                  <td className="px-4 py-3">
                    <span className="text-[10px] uppercase font-bold text-slate-400 bg-slate-800 px-2 py-0.5 rounded">{item.type}</span>
                  </td>
                  <td className="px-4 py-3">
                    <Sparkline data={item.history} color={item.status === "critical" ? "#ef4444" : item.status === "warning" ? "#f59e0b" : "#10b981"} />
                  </td>
                  <td className="px-4 py-3 font-mono">
                    <span className={`font-black ${item.healthScore < 30 ? "text-red-400" : item.healthScore < 65 ? "text-amber-400" : "text-emerald-400"}`}>
                      {item.healthScore.toFixed(0)}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center gap-1.5 text-[10px] font-black uppercase px-2 py-1 rounded-full ${
                      item.status === "critical" ? "bg-red-500/15 text-red-400 border border-red-500/30" :
                      item.status === "warning" ? "bg-amber-500/15 text-amber-400 border border-amber-500/30" :
                      "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                    }`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${item.status === "critical" ? "bg-red-400 animate-pulse" : item.status === "warning" ? "bg-amber-400" : "bg-emerald-400"}`} />
                      {item.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-400 font-mono">{item.maintenanceDue || "—"}</td>
                  <td className="px-4 py-3 text-center">
                    <button
                      onClick={() => setSelected(item)}
                      className="text-[10px] px-2 py-1 rounded bg-blue-500/15 text-blue-400 border border-blue-500/25 hover:bg-blue-500/25 transition-colors font-bold"
                    >
                      View
                    </button>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Live gauge panel */}
      {selected && (
        <motion.div
          key={selected.id}
          initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
          className="space-y-4"
        >
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-black text-white">{selected.name}</h3>
              <p className="text-slate-500 text-xs capitalize">{selected.type} · Live sensor readout</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-blue-500" />
              </span>
              <span className="text-[10px] text-blue-400 font-bold uppercase tracking-wider">Streaming</span>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {sensors.map(s => (
              <SensorGauge
                key={s.key}
                label={s.label}
                value={selected.sensorData?.[s.key] || 0}
                max={s.max}
                unit={s.unit}
                color={s.color}
                icon={s.icon}
              />
            ))}
          </div>

          {/* Raw data block */}
          <div className="glass-panel p-4">
            <p className="text-[10px] text-slate-500 uppercase tracking-wider font-bold mb-2">Raw Sensor Payload</p>
            <pre className="text-[11px] font-mono text-emerald-400 overflow-x-auto leading-relaxed bg-slate-900/60 p-3 rounded-lg">
              {JSON.stringify({ assetId: selected.id, timestamp: new Date().toISOString(), ...selected.sensorData }, null, 2)}
            </pre>
          </div>
        </motion.div>
      )}
    </div>
  );
}
