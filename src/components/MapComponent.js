"use client";

import { useEffect, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { subscribeToInfrastructure } from "../lib/dataService";

// Fix for default marker icons in React Leaflet
const iconGood = new L.Icon({
  iconUrl: "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png",
  iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34], shadowSize: [41, 41]
});

const iconWarning = new L.Icon({
  iconUrl: "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-gold.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png",
  iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34], shadowSize: [41, 41]
});

const iconCritical = new L.Icon({
  iconUrl: "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png",
  iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34], shadowSize: [41, 41]
});

function getIcon(status) {
  if (status === "critical") return iconCritical;
  if (status === "warning") return iconWarning;
  return iconGood;
}

export default function MapComponent() {
  const [infra, setInfra] = useState([]);

  useEffect(() => {
    const unsub = subscribeToInfrastructure(setInfra);
    return () => unsub();
  }, []);

  return (
    <div className="w-full h-full min-h-[600px] rounded-2xl overflow-hidden glass-panel border-slate-700/50 shadow-2xl relative z-0">
      <MapContainer 
        center={[40.730610, -73.935242]} // NY default
        zoom={12} 
        style={{ height: "100%", width: "100%", zIndex: 0 }}
      >
        <TileLayer
          // Dark mode tile layer
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
        />

        {infra.map(item => (
          item.location && (
            <Marker 
              key={item.id} 
              position={[item.location.lat, item.location.lng]}
              icon={getIcon(item.status)}
            >
              <Popup className="custom-popup">
                <div className="p-1">
                  <h3 className="font-bold text-slate-800 text-sm mb-1">{item.name || "Asset"} <span className="capitalize text-xs font-normal text-slate-500">({item.type})</span></h3>
                  <div className={`text-xs inline-block px-2 py-0.5 rounded font-bold uppercase mb-2 ${
                    item.status === 'critical' ? 'bg-red-100 text-red-700' : 
                    item.status === 'warning' ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'
                  }`}>
                    {item.status}
                  </div>
                  <div className="text-xs text-slate-600 bg-slate-100 p-2 rounded">
                    <strong>Sensor Data:</strong>
                    <pre className="mt-1 text-[10px] whitespace-pre-wrap">{JSON.stringify(item.sensorData, null, 2)}</pre>
                  </div>
                </div>
              </Popup>
            </Marker>
          )
        ))}
      </MapContainer>
    </div>
  );
}
