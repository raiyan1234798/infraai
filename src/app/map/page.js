"use client";

import dynamic from "next/dynamic";
import { Layers } from "lucide-react";

// Dynamically load the MapComponent with SSR disabled
const MapComponentWithNoSSR = dynamic(
  () => import("../../components/MapComponent"),
  { ssr: false, loading: () => (
    <div className="w-full min-h-[600px] flex items-center justify-center glass-panel border-slate-700/50 rounded-2xl">
      <div className="flex flex-col items-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500 mb-4"></div>
        <p className="text-slate-400 font-mono text-sm">Initializing GIS Subsystem...</p>
      </div>
    </div>
  ) }
);

export default function MapPage() {
  return (
    <div className="space-y-6 h-[calc(100vh-120px)] flex flex-col animate-fade-in">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-3">
            <Layers className="text-blue-400" size={32} />
            Command Map
          </h1>
          <p className="text-slate-400 mt-1">Geospatial visualization of connected assets</p>
        </div>
        <div className="flex gap-2">
          {["good", "warning", "critical"].map(status => (
            <div key={status} className="flex items-center gap-2 bg-slate-800/50 px-3 py-1 rounded-full text-xs font-semibold capitalize border border-slate-700">
              <div className={`w-3 h-3 rounded-full ${
                status === 'good' ? 'bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]' :
                status === 'warning' ? 'bg-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.5)]' :
                'bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.5)]'
              }`} />
              {status}
            </div>
          ))}
        </div>
      </div>

      <div className="flex-1 relative rounded-2xl">
        <MapComponentWithNoSSR />
      </div>
    </div>
  );
}
