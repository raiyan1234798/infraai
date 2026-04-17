"use client";

import Sidebar from "./Sidebar";
import TopNavbar from "./TopNavbar";
import { startSimulationEngine } from "../lib/dataService";
import { useEffect } from "react";

export default function ClientWrapper({ children }) {
  useEffect(() => {
    // Start our mock simulation engine on boot
    startSimulationEngine();
  }, []);

  return (
    <div className="flex h-screen bg-[#0f172a] text-slate-50 overflow-hidden">
      <Sidebar />
      <div className="flex flex-col flex-1 overflow-hidden">
        <TopNavbar />
        <main className="flex-1 overflow-y-auto p-6 scroll-smooth">
          {children}
        </main>
      </div>
    </div>
  );
}
