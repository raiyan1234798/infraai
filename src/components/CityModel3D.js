"use client";

import { useRef, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Stars, Line, Sphere, Environment } from '@react-three/drei';
import * as THREE from 'three';

// Represents an infrastructure node (bridge, road, etc.)
function InfraNode({ position, status, type }) {
  const meshRef = useRef();
  
  // Animate pulse based on status
  useFrame((state) => {
    const time = state.clock.getElapsedTime();
    if (status === 'critical') {
      meshRef.current.scale.x = 1 + Math.sin(time * 5) * 0.3;
      meshRef.current.scale.y = 1 + Math.sin(time * 5) * 0.3;
      meshRef.current.scale.z = 1 + Math.sin(time * 5) * 0.3;
    } else if (status === 'warning') {
      meshRef.current.scale.x = 1 + Math.sin(time * 2) * 0.15;
      meshRef.current.scale.y = 1 + Math.sin(time * 2) * 0.15;
      meshRef.current.scale.z = 1 + Math.sin(time * 2) * 0.15;
    } else {
      // Gentle floating for healthy nodes
      meshRef.current.position.y = position[1] + Math.sin(time + position[0]) * 0.2;
    }
  });

  const color = status === 'critical' ? '#ef4444' : status === 'warning' ? '#f59e0b' : '#10b981';

  return (
    <mesh position={position} ref={meshRef}>
      {type === 'bridge' ? (
        <boxGeometry args={[0.5, 0.5, 1.5]} />
      ) : type === 'pipeline' ? (
        <cylinderGeometry args={[0.2, 0.2, 2, 8]} />
      ) : (
        <sphereGeometry args={[0.4, 16, 16]} />
      )}
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={status === 'critical' ? 0.8 : 0.2} wireframe={status !== 'critical'} />
      {/* Halo effect */}
      {status !== 'good' && (
        <Sphere args={[0.6, 16, 16]}>
          <meshBasicMaterial color={color} transparent opacity={0.2} />
        </Sphere>
      )}
    </mesh>
  );
}

// Generates procedural connecting data lines between nodes
function DataStreams({ nodes }) {
  const lines = useMemo(() => {
    const connections = [];
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        // Connect nodes somewhat close to each other
        const dist = new THREE.Vector3(...nodes[i].pos).distanceTo(new THREE.Vector3(...nodes[j].pos));
        if (dist < 8) {
          connections.push([nodes[i].pos, nodes[j].pos]);
        }
      }
    }
    return connections;
  }, [nodes]);

  return (
    <group>
      {lines.map((line, idx) => (
        <Line 
          key={idx} 
          points={line} 
          color="#3b82f6" 
          opacity={0.15} 
          transparent 
          lineWidth={1} 
        />
      ))}
    </group>
  );
}

export default function CityModel3D({ infrastructure }) {
  // Normalize real geo-coordinates to 3D grid space
  const nodes = useMemo(() => {
    if (!infrastructure || infrastructure.length === 0) return [];
    
    // Find bounds to center the map
    const lats = infrastructure.map(i => i.location?.lat || 0);
    const lngs = infrastructure.map(i => i.location?.lng || 0);
    const centerLat = (Math.max(...lats) + Math.min(...lats)) / 2;
    const centerLng = (Math.max(...lngs) + Math.min(...lngs)) / 2;

    const scale = 200; // coordinate scale factor
    
    return infrastructure.map(i => {
      const x = ((i.location?.lng || 0) - centerLng) * scale;
      const z = ((i.location?.lat || 0) - centerLat) * scale * -1;
      return { ...i, pos: [x, 0, z] };
    });
  }, [infrastructure]);

  return (
    <div className="w-full h-full rounded-2xl overflow-hidden glass-panel border-slate-700/50 relative">
      <div className="absolute top-4 left-4 z-10">
        <h3 className="text-sm font-bold text-white mb-1">Live Holographic Twin</h3>
        <p className="text-xs text-blue-400 font-mono tracking-wider">3D SPATIAL TELEMETRY</p>
      </div>
      
      <Canvas camera={{ position: [0, 5, 10], fov: 45 }}>
        <color attach="background" args={['#060b14']} />
        
        <ambientLight intensity={0.2} />
        <pointLight position={[10, 10, 10]} intensity={1} color="#3b82f6" />
        
        <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />
        
        {/* City Grid floor */}
        <gridHelper args={[30, 30, '#1e293b', '#0f172a']} position={[0, -0.5, 0]} />
        
        <group>
          {nodes.map((node) => (
            <InfraNode 
              key={node.id} 
              position={node.pos} 
              status={node.status} 
              type={node.type} 
            />
          ))}
          <DataStreams nodes={nodes} />
        </group>
        
        {/* Auto rotate slowly */}
        <OrbitControls 
          autoRotate 
          autoRotateSpeed={0.5} 
          enablePan={false}
          maxPolarAngle={Math.PI / 2 - 0.1} 
        />
        <Environment preset="night" />
      </Canvas>
    </div>
  );
}
