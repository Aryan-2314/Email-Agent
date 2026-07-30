import React, { useRef, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Sphere, Torus, MeshDistortMaterial, Points, PointMaterial } from '@react-three/drei';
import * as THREE from 'three';

// 1. Inner pulsating energy core (Cinematic Realistic)
function InnerCore() {
  const shellRef = useRef();
  
  useFrame((state) => {
    if (!shellRef.current) return;
    const t = state.clock.elapsedTime;
    
    // Liquid metal energy shell
    const scale1 = 1 + Math.sin(t * 3) * 0.05;
    shellRef.current.scale.set(scale1, scale1, scale1);
    shellRef.current.rotation.x = t * 0.2;
    shellRef.current.rotation.y = t * 0.3;
  });
  
  return (
    <Sphere ref={shellRef} args={[0.9, 128, 128]}>
      <MeshDistortMaterial 
        color="#001133" 
        emissive="#0044ff"
        emissiveIntensity={1.5}
        distort={0.4} 
        speed={3} 
        roughness={0.05}
        metalness={0.9}
        clearcoat={1}
        clearcoatRoughness={0.1}
        transparent={true}
        opacity={0.85}
        blending={THREE.AdditiveBlending}
      />
    </Sphere>
  );
}

// 2. Outer geometric wireframe shell
function OuterShell() {
  const meshRef = useRef();
  useFrame((state) => {
    if (!meshRef.current) return;
    const t = state.clock.elapsedTime;
    meshRef.current.rotation.x = -t * 0.1;
    meshRef.current.rotation.y = -t * 0.15;
  });
  return (
    <Sphere ref={meshRef} args={[1.3, 32, 32]}>
      <MeshDistortMaterial 
        color="#00d2ff" 
        wireframe={true}
        distort={0.3}
        speed={2}
        transparent={true}
        opacity={0.15}
        blending={THREE.AdditiveBlending}
      />
    </Sphere>
  );
}

// 3. Gyroscopic data rings
function DataRings({ isRunning }) {
  const ring1 = useRef();
  const ring2 = useRef();
  const ring3 = useRef();
  const speedRef = useRef(1.0);

  useFrame((state, delta) => {
    if (!ring1.current) return;
    
    // Smoothly interpolate speed
    const targetSpeed = isRunning ? 8.0 : 1.0;
    speedRef.current = THREE.MathUtils.lerp(speedRef.current, targetSpeed, delta * 3.0);
    
    ring1.current.rotation.x += delta * 0.5 * speedRef.current;
    ring1.current.rotation.y += delta * 0.2 * speedRef.current;
    
    ring2.current.rotation.y += delta * 0.4 * speedRef.current;
    ring2.current.rotation.z += delta * 0.3 * speedRef.current;
    
    ring3.current.rotation.x += delta * 0.3 * speedRef.current;
    ring3.current.rotation.z += delta * 0.5 * speedRef.current;
  });

  const ringMaterial = (
    <meshBasicMaterial 
      color="#3b82f6" 
      wireframe 
      transparent 
      opacity={0.15} 
      blending={THREE.AdditiveBlending}
    />
  );

  return (
    <group>
      <Torus ref={ring1} args={[1.7, 0.01, 16, 100]}>{ringMaterial}</Torus>
      <Torus ref={ring2} args={[2.0, 0.005, 16, 100]}>{ringMaterial}</Torus>
      <Torus ref={ring3} args={[2.3, 0.02, 16, 100]}>{ringMaterial}</Torus>
    </group>
  );
}

// 4. Data Particles orbiting the AI
function AIParticles({ isRunning }) {
  const count = 1500;
  const positions = useMemo(() => {
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const theta = Math.random() * 2 * Math.PI;
      const phi = Math.acos((Math.random() * 2) - 1);
      const r = 2.5 + Math.random() * 3; // radius between 2.5 and 5.5
      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      pos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      pos[i * 3 + 2] = r * Math.cos(phi);
    }
    return pos;
  }, []);

  const pointsRef = useRef();
  const speedRef = useRef(1.0);
  
  useFrame((state, delta) => {
    if (!pointsRef.current) return;
    
    // Smoothly interpolate speed
    const targetSpeed = isRunning ? 15.0 : 1.0;
    speedRef.current = THREE.MathUtils.lerp(speedRef.current, targetSpeed, delta * 2.0);
    
    pointsRef.current.rotation.y += delta * 0.05 * speedRef.current;
    pointsRef.current.rotation.z += delta * 0.02 * speedRef.current;
  });

  return (
    <Points ref={pointsRef} positions={positions}>
      <PointMaterial 
        transparent 
        color="#00d2ff" 
        size={0.03} 
        sizeAttenuation={true} 
        depthWrite={false} 
        blending={THREE.AdditiveBlending} 
      />
    </Points>
  );
}

export default function GlobeBackground({ isRunning }) {
  return (
    <div style={{ 
      position: 'fixed', 
      top: 0, 
      left: 0, 
      width: '100vw', 
      height: '100vh', 
      zIndex: -1,
      pointerEvents: 'none',
      background: 'radial-gradient(circle at center, #060e1a 0%, #000000 60%)'
    }}>
      <Canvas camera={{ position: [0, 0, 6], fov: 60 }}>
        <ambientLight intensity={0.2} />
        <directionalLight position={[10, 10, 5]} intensity={2} color="#00d2ff" />
        <pointLight position={[-10, -10, -5]} intensity={1} color="#3b82f6" />
        <InnerCore />
        <OuterShell />
        <DataRings isRunning={isRunning} />
        <AIParticles isRunning={isRunning} />
      </Canvas>
    </div>
  );
}
