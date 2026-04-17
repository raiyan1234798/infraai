import { db } from "./firebase";
import {
  collection, doc, updateDoc, setDoc, getDocs,
  onSnapshot, query, orderBy, serverTimestamp, addDoc, limit
} from "firebase/firestore";

// ─── MOCK/REAL detection ────────────────────────────────────────────────────
// Real Firebase when a real project ID is set (not the dummy fallback)
const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
const isMock = !projectId || projectId === "dummy-project";

// ─── EVENT EMITTER (for mock mode) ─────────────────────────────────────────
class EventEmitter {
  constructor() { this.listeners = {}; }
  on(event, cb) {
    if (!this.listeners[event]) this.listeners[event] = [];
    this.listeners[event].push(cb);
    return () => { this.listeners[event] = (this.listeners[event] || []).filter(fn => fn !== cb); };
  }
  emit(event, data) { (this.listeners[event] || []).forEach(cb => cb(data)); }
}
export const mockEmitter = new EventEmitter();

// ─── SEED DATA ──────────────────────────────────────────────────────────────
const SEED_INFRASTRUCTURE = [
  { id: "infra-1", type: "bridge",      name: "Golden Gate Bridge",        location: { lat: 40.7128, lng: -74.0060 }, status: "warning",  healthScore: 72, maintenanceDue: "2026-05-15", sensorData: { vibration: 0.92, load: 78, temperature: 34, humidity: 65, windSpeed: 42 }, history: [85,83,80,78,75,73,72] },
  { id: "infra-2", type: "road",        name: "Broadway Avenue",           location: { lat: 40.7300, lng: -73.9900 }, status: "good",     healthScore: 91, maintenanceDue: "2026-09-01", sensorData: { trafficDensity: 62, surfaceIntegrity: 91, temperature: 32 },              history: [90,91,92,91,91,90,91] },
  { id: "infra-3", type: "pipeline",    name: "Main Water Line Sector-7",  location: { lat: 40.7500, lng: -73.9800 }, status: "critical", healthScore: 38, maintenanceDue: "2026-04-20", sensorData: { pressure: 68, flowRate: 52, leakIndex: 0.87, temperature: 18 },           history: [75,70,62,55,48,41,38] },
  { id: "infra-4", type: "streetlight", name: "Zone A Smart Lights",       location: { lat: 40.7200, lng: -74.0100 }, status: "critical", healthScore: 22, maintenanceDue: "2026-04-18", sensorData: { powerDraw: 0, faultCount: 12, temperature: 41 },                         history: [80,65,50,40,30,25,22] },
  { id: "infra-5", type: "bridge",      name: "Queensboro Span",           location: { lat: 40.7569, lng: -73.9541 }, status: "good",     healthScore: 88, maintenanceDue: "2026-12-01", sensorData: { vibration: 0.21, load: 45, temperature: 31, humidity: 58, windSpeed: 18 }, history: [88,87,88,89,88,88,88] },
  { id: "infra-6", type: "pipeline",    name: "North Gas Main",            location: { lat: 40.7641, lng: -73.9800 }, status: "warning",  healthScore: 61, maintenanceDue: "2026-06-10", sensorData: { pressure: 94, flowRate: 74, leakIndex: 0.22, temperature: 22 },           history: [72,70,68,65,63,62,61] },
  { id: "infra-7", type: "road",        name: "5th Ave Sector North",      location: { lat: 40.7749, lng: -73.9655 }, status: "good",     healthScore: 95, maintenanceDue: "2027-01-15", sensorData: { trafficDensity: 44, surfaceIntegrity: 95, temperature: 31 },              history: [95,95,96,95,95,95,95] },
  { id: "infra-8", type: "streetlight", name: "East Side Grid",            location: { lat: 40.7380, lng: -73.9895 }, status: "warning",  healthScore: 57, maintenanceDue: "2026-05-28", sensorData: { powerDraw: 76, faultCount: 3, temperature: 37 },                          history: [80,75,70,65,62,59,57] },
];

const SEED_ISSUES = [
  { id: "issue-1", infraId: "infra-3", type: "leak",             status: "pending",     priority: "high",   prediction: 88, title: "Critical Pressure Drop – Water Main",    assignedTo: "Team Alpha" },
  { id: "issue-2", infraId: "infra-4", type: "power_failure",    status: "in_progress", priority: "high",   prediction: 75, title: "Complete Power Failure – Zone A",         assignedTo: "Team Beta" },
  { id: "issue-3", infraId: "infra-1", type: "vibration_alert",  status: "pending",     priority: "medium", prediction: 55, title: "Abnormal Vibration – Golden Gate",        assignedTo: "Unassigned" },
  { id: "issue-4", infraId: "infra-6", type: "leak",             status: "in_progress", priority: "medium", prediction: 42, title: "Minor Leak Index Rise – Gas Main",        assignedTo: "Team Gamma" },
  { id: "issue-5", infraId: "infra-8", type: "fault",            status: "resolved",    priority: "low",    prediction: 15, title: "Intermittent Fault – East Side Grid",     assignedTo: "Team Beta" },
];

// ─── SEEDING ─────────────────────────────────────────────────────────────────
let seeded = false;
const seedFirestore = async () => {
  if (seeded) return;
  seeded = true;
  try {
    // Only seed infrastructure if collection is empty
    const infraSnap = await getDocs(query(collection(db, "infrastructure"), limit(1)));
    if (infraSnap.empty) {
      console.log("[Nexus] Seeding Firestore infrastructure...");
      for (const item of SEED_INFRASTRUCTURE) {
        await setDoc(doc(db, "infrastructure", item.id), item);
      }
    }
    // Only seed issues if collection is empty
    const issuesSnap = await getDocs(query(collection(db, "issues"), limit(1)));
    if (issuesSnap.empty) {
      console.log("[Nexus] Seeding Firestore issues...");
      for (const issue of SEED_ISSUES) {
        await setDoc(doc(db, "issues", issue.id), {
          ...issue,
          createdAt: serverTimestamp(),
        });
      }
    }
    console.log("[Nexus] Firestore ready.");
  } catch (err) {
    console.error("[Nexus] Seed error – falling back to mock:", err.message);
  }
};

// ─── IN-MEMORY MOCK STATE ─────────────────────────────────────────────────
let mockInfrastructure = SEED_INFRASTRUCTURE.map(i => ({ ...i }));
let mockIssues = SEED_ISSUES.map(i => ({
  ...i, createdAt: new Date(Date.now() - Math.random() * 2.6e8).toISOString()
}));
let mockComplaints = [
  { id: "comp-1", title: "Large Pothole – 5th & Main",       description: "Dangerous pothole causing traffic hazard.", userId: "citizen-01", status: "in_progress", category: "road",        createdAt: new Date(Date.now() - 86400000).toISOString(),  location: { lat: 40.732, lng: -73.995 } },
  { id: "comp-2", title: "Broken Street Light – East Blvd",  description: "Three consecutive lights out since last week.", userId: "citizen-02", status: "pending",     category: "streetlight", createdAt: new Date(Date.now() - 172800000).toISOString(), location: { lat: 40.742, lng: -73.982 } },
];
let mockSchedule = [
  { id: "sched-1", infraId: "infra-4", title: "Emergency Power Restoration",       team: "Team Beta",  date: "2026-04-18", priority: "critical", status: "scheduled" },
  { id: "sched-2", infraId: "infra-3", title: "Pipeline Pressure Valve Check",     team: "Team Alpha", date: "2026-04-20", priority: "high",     status: "scheduled" },
  { id: "sched-3", infraId: "infra-1", title: "Bridge Vibration Sensor Calibration", team: "Team Gamma", date: "2026-05-15", priority: "medium",  status: "scheduled" },
  { id: "sched-4", infraId: "infra-6", title: "Gas Line Pressure Test",            team: "Team Alpha", date: "2026-06-10", priority: "medium",   status: "pending" },
];

// ─── INFRASTRUCTURE ──────────────────────────────────────────────────────────
export const subscribeToInfrastructure = (callback) => {
  if (isMock) {
    callback([...mockInfrastructure]);
    return mockEmitter.on("infrastructureUpdate", callback);
  }
  seedFirestore();
  const q = query(collection(db, "infrastructure"));
  return onSnapshot(q, snap => callback(snap.docs.map(d => ({ id: d.id, ...d.data() }))));
};

export const updateInfrastructureMock = (id, updates) => {
  const idx = mockInfrastructure.findIndex(i => i.id === id);
  if (idx > -1) {
    mockInfrastructure[idx] = { ...mockInfrastructure[idx], ...updates };
    mockEmitter.emit("infrastructureUpdate", [...mockInfrastructure]);
  }
};

export const updateInfrastructureReal = async (id, updates) => {
  if (isMock) { updateInfrastructureMock(id, updates); return; }
  try { await updateDoc(doc(db, "infrastructure", id), updates); } catch (e) { console.error(e); }
};

// ─── ISSUES ──────────────────────────────────────────────────────────────────
export const subscribeToIssues = (callback) => {
  if (isMock) {
    callback([...mockIssues]);
    return mockEmitter.on("issuesUpdate", callback);
  }
  seedFirestore();
  const q = query(collection(db, "issues"));
  return onSnapshot(q, snap => callback(snap.docs.map(d => ({ id: d.id, ...d.data() }))));
};

export const createIssue = async (issueData) => {
  if (isMock) {
    const newIssue = { id: `issue-${Date.now()}`, createdAt: new Date().toISOString(), assignedTo: "Unassigned", ...issueData };
    mockIssues.push(newIssue);
    mockEmitter.emit("issuesUpdate", [...mockIssues]);
    return newIssue;
  }
  const ref = await addDoc(collection(db, "issues"), { ...issueData, createdAt: serverTimestamp() });
  return { id: ref.id, ...issueData };
};

export const updateIssue = async (id, updates) => {
  if (isMock) {
    const idx = mockIssues.findIndex(i => i.id === id);
    if (idx > -1) mockIssues[idx] = { ...mockIssues[idx], ...updates };
    mockEmitter.emit("issuesUpdate", [...mockIssues]);
    return;
  }
  try { await updateDoc(doc(db, "issues", id), updates); } catch (e) { console.error(e); }
};

export const updateIssueStatus = (id, status) => updateIssue(id, { status });

// ─── COMPLAINTS ──────────────────────────────────────────────────────────────
export const subscribeToComplaints = (callback) => {
  if (isMock) {
    callback([...mockComplaints]);
    return mockEmitter.on("complaintsUpdate", callback);
  }
  const q = query(collection(db, "complaints"));
  return onSnapshot(q, snap => callback(snap.docs.map(d => ({ id: d.id, ...d.data() }))));
};

export const submitComplaint = async (data) => {
  if (isMock) {
    const comp = { id: `comp-${Date.now()}`, ...data, status: "pending" };
    mockComplaints.push(comp);
    mockEmitter.emit("complaintsUpdate", [...mockComplaints]);
    return comp;
  }
  const ref = await addDoc(collection(db, "complaints"), { ...data, status: "pending", createdAt: serverTimestamp() });
  return { id: ref.id, ...data };
};

export const updateComplaint = async (id, updates) => {
  if (isMock) {
    const idx = mockComplaints.findIndex(c => c.id === id);
    if (idx > -1) mockComplaints[idx] = { ...mockComplaints[idx], ...updates };
    mockEmitter.emit("complaintsUpdate", [...mockComplaints]);
    return;
  }
  try { await updateDoc(doc(db, "complaints", id), updates); } catch (e) { console.error(e); }
};

// ─── MAINTENANCE SCHEDULE ─────────────────────────────────────────────────
export const subscribeToSchedule = (callback) => {
  callback([...mockSchedule]);
  return mockEmitter.on("scheduleUpdate", callback);
};

export const addScheduleTask = (task) => {
  const newTask = { id: `sched-${Date.now()}`, status: "scheduled", ...task };
  mockSchedule.push(newTask);
  mockEmitter.emit("scheduleUpdate", [...mockSchedule]);
  // Also write to Firestore if real
  if (!isMock) {
    addDoc(collection(db, "schedule"), { ...newTask, createdAt: serverTimestamp() }).catch(console.error);
  }
};

// ─── AI PREDICTION ENGINE ──────────────────────────────────────────────────
export const computeAIPrediction = (infra) => {
  const score = infra.healthScore ?? 80;
  const trend = infra.history?.length > 1
    ? (infra.history[infra.history.length - 1] - infra.history[0]) / infra.history.length
    : -0.5;
  const daysToFailure = trend < 0 ? Math.max(0, Math.round((score / Math.abs(trend)) * 0.7)) : 999;
  const failProbability = Math.min(99, Math.round(100 - score));
  const recommendation =
    score < 30 ? "🔴 Immediate Emergency Repair Required" :
    score < 50 ? "🟠 Schedule Urgent Maintenance Within 7 Days" :
    score < 70 ? "🟡 Monitor Closely & Plan Maintenance" :
    score < 85 ? "🟢 Routine Inspection Recommended" :
                 "✅ No Action Required – Optimal Condition";
  const riskLevel = score < 30 ? "critical" : score < 55 ? "high" : score < 75 ? "medium" : "low";
  return { daysToFailure, failProbability, recommendation, riskLevel };
};

// ─── EXPORT UTILITIES ──────────────────────────────────────────────────────
export const exportToCSV = (data, filename) => {
  if (!data?.length) return;
  const flattenRow = (obj, prefix = "") =>
    Object.entries(obj).reduce((acc, [k, v]) =>
      v && typeof v === "object" && !Array.isArray(v)
        ? { ...acc, ...flattenRow(v, `${prefix}${k}_`) }
        : { ...acc, [`${prefix}${k}`]: Array.isArray(v) ? v.join("|") : v }
    , {});
  const rows = data.map(r => flattenRow(r));
  const keys = [...new Set(rows.flatMap(r => Object.keys(r)))];
  const csv = [keys.join(","), ...rows.map(row => keys.map(k => JSON.stringify(row[k] ?? "")).join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a"); a.href = url; a.download = `${filename}.csv`; a.click();
  URL.revokeObjectURL(url);
};

export const exportToJSON = (data, filename) => {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a"); a.href = url; a.download = `${filename}.json`; a.click();
  URL.revokeObjectURL(url);
};

// ─── SIMULATION ENGINE (always runs for live feel, syncs to Firestore) ───────
let simStarted = false;
export const startSimulationEngine = () => {
  if (simStarted) return;
  simStarted = true;

  let tick = 0;
  setInterval(async () => {
    tick++;
    const updates = [];

    mockInfrastructure = mockInfrastructure.map(infra => {
      let s = { ...infra.sensorData };
      let newHealth = infra.healthScore;

      switch (infra.type) {
        case "bridge":
          s.vibration    = +Math.max(0, (s.vibration    || 0.1) + (Math.random() - 0.45) * 0.12).toFixed(3);
          s.load         = +Math.min(100, Math.max(10, (s.load || 50) + (Math.random() - 0.5) * 5)).toFixed(1);
          s.temperature  = +(22 + Math.sin(tick * 0.1) * 8 + Math.random() * 2).toFixed(1);
          s.windSpeed    = +Math.max(0, (s.windSpeed || 20) + (Math.random() - 0.5) * 6).toFixed(1);
          if (s.vibration > 1.8) newHealth = Math.max(0, newHealth - 3);
          else if (s.vibration < 0.5) newHealth = Math.min(100, newHealth + 0.4);
          break;
        case "pipeline":
          s.pressure  = +Math.max(10,  (s.pressure  || 100) + (Math.random() - 0.52) * 4).toFixed(1);
          s.flowRate  = +Math.max(0,   (s.flowRate  || 80)  + (Math.random() - 0.48) * 6).toFixed(1);
          s.leakIndex = +Math.min(1, Math.max(0, (s.leakIndex || 0.1) + (Math.random() - 0.47) * 0.03)).toFixed(3);
          if (s.pressure < 60 || s.leakIndex > 0.7) newHealth = Math.max(0, newHealth - 2);
          break;
        case "road":
          s.trafficDensity   = +Math.min(100, Math.max(0, (s.trafficDensity || 60) + (Math.random() - 0.5) * 10)).toFixed(1);
          s.surfaceIntegrity = +Math.max(0, (s.surfaceIntegrity || 90) - Math.random() * 0.15).toFixed(2);
          if (s.surfaceIntegrity < 40) newHealth = Math.max(0, newHealth - 1);
          break;
        case "streetlight":
          s.powerDraw  = s.powerDraw > 0 ? +Math.min(100, Math.max(0, s.powerDraw + (Math.random() - 0.5) * 8)).toFixed(1) : (Math.random() > 0.97 ? 50 : 0);
          s.faultCount = Math.max(0, (s.faultCount || 0) + (Math.random() > 0.93 ? 1 : 0));
          s.temperature = +(36 + Math.sin(tick * 0.15) * 5 + Math.random() * 2).toFixed(1);
          if (s.faultCount > 8) newHealth = Math.max(0, newHealth - 2);
          break;
      }

      newHealth = +newHealth.toFixed(1);
      const newStatus = newHealth < 30 ? "critical" : newHealth < 65 ? "warning" : "good";
      const newHistory = [...(infra.history || []).slice(-6), newHealth];

      // Auto-create issue when asset goes critical
      if (newStatus === "critical" && infra.status !== "critical") {
        const alreadyOpen = mockIssues.some(i => i.infraId === infra.id && i.status !== "resolved");
        if (!alreadyOpen) {
          const autoIssue = {
            id: `issue-${Date.now()}`, infraId: infra.id, type: "critical_alert",
            title: `🚨 Auto-Alert: ${infra.name} Critical`, priority: "high",
            prediction: Math.round(100 - newHealth), status: "pending",
            createdAt: new Date().toISOString(), assignedTo: "Unassigned",
          };
          mockIssues.push(autoIssue);
          mockEmitter.emit("issuesUpdate", [...mockIssues]);
          // Persist to Firestore if real
          if (!isMock) {
            addDoc(collection(db, "issues"), { ...autoIssue, createdAt: serverTimestamp() }).catch(() => {});
          }
        }
      }

      const updated = { ...infra, sensorData: s, status: newStatus, healthScore: newHealth, history: newHistory };
      updates.push({ id: infra.id, sensorData: s, status: newStatus, healthScore: newHealth, history: newHistory });
      return updated;
    });

    mockEmitter.emit("infrastructureUpdate", [...mockInfrastructure]);

    // Write sensor updates to Firestore (real mode) — batched
    if (!isMock) {
      for (const u of updates.slice(0, 3)) { // limit writes per tick to stay in free tier
        try {
          await updateDoc(doc(db, "infrastructure", u.id), {
            sensorData: u.sensorData, status: u.status,
            healthScore: u.healthScore, history: u.history,
          });
        } catch (_) {}
      }
    }
  }, 4000);
};
