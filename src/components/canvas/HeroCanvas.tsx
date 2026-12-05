"use client";

import React, { useRef, useMemo } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float, ContactShadows, Sparkles } from "@react-three/drei";
import * as THREE from "three";

// Floating 24K Gold Dust Particle System
function GoldEmberDust({ count = 260 }: { count?: number }) {
  const meshRef = useRef<THREE.Points>(null);

  const [positions, colors, speeds] = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const spd = new Float32Array(count);

    const gold24k = new THREE.Color("#d4af37");
    const champagne = new THREE.Color("#fcf6ba");
    const amberGold = new THREE.Color("#b38728");

    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 14;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 10 - 1;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 8;

      const r = Math.random();
      let c: THREE.Color;
      if (r > 0.78) c = champagne;
      else if (r > 0.38) c = gold24k;
      else c = amberGold;

      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;

      spd[i] = 0.008 + Math.random() * 0.022;
    }
    return [pos, col, spd];
  }, [count]);

  useFrame(() => {
    if (!meshRef.current) return;
    const pos = meshRef.current.geometry.attributes.position.array as Float32Array;
    for (let i = 0; i < count; i++) {
      pos[i * 3 + 1] += speeds[i];
      pos[i * 3] += Math.sin(pos[i * 3 + 1] * 1.4 + i) * 0.004;

      if (pos[i * 3 + 1] > 6) {
        pos[i * 3 + 1] = -5;
        pos[i * 3] = (Math.random() - 0.5) * 14;
      }
    }
    meshRef.current.geometry.attributes.position.needsUpdate = true;
  });

  return (
    <points ref={meshRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[colors, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={0.055}
        vertexColors
        transparent
        opacity={0.9}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
    </points>
  );
}

// Orbiting 3D Gold Architectural Halo Rings
function OrbitalGoldRings({ mousePos }: { mousePos: React.MutableRefObject<{ x: number; y: number }> }) {
  const outerRef = useRef<THREE.Mesh>(null);
  const innerRef = useRef<THREE.Mesh>(null);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    if (outerRef.current) {
      outerRef.current.rotation.z = t * 0.14 + mousePos.current.x * 0.25;
      outerRef.current.rotation.x = Math.PI / 2.6 + Math.sin(t * 0.35) * 0.12 - mousePos.current.y * 0.15;
    }
    if (innerRef.current) {
      innerRef.current.rotation.z = -t * 0.22 - mousePos.current.x * 0.2;
      innerRef.current.rotation.y = Math.cos(t * 0.4) * 0.25;
      innerRef.current.rotation.x = Math.PI / 3.1 + delta * 0.01;
    }
  });

  return (
    <group position={[0, 0, -0.4]}>
      <mesh ref={outerRef}>
        <torusGeometry args={[2.95, 0.018, 16, 120]} />
        <meshStandardMaterial
          color="#d4af37"
          metalness={0.95}
          roughness={0.18}
          emissive="#8a6419"
          emissiveIntensity={0.35}
        />
      </mesh>
      <mesh ref={innerRef}>
        <torusGeometry args={[2.45, 0.012, 16, 100]} />
        <meshStandardMaterial
          color="#fcf6ba"
          metalness={0.98}
          roughness={0.12}
          emissive="#d4af37"
          emissiveIntensity={0.25}
        />
      </mesh>
    </group>
  );
}

// Luxury 24K Gold & Matte Obsidian Heavy Olympic Barbell
function LuxuryGoldBarbell({ mousePos }: { mousePos: React.MutableRefObject<{ x: number; y: number }> }) {
  const groupRef = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    if (!groupRef.current) return;

    const targetRotY = mousePos.current.x * 0.65 + Math.sin(state.clock.elapsedTime * 0.5) * 0.18;
    const targetRotX = -mousePos.current.y * 0.38 + Math.cos(state.clock.elapsedTime * 0.45) * 0.1;
    const targetRotZ = Math.sin(state.clock.elapsedTime * 0.75) * 0.045 - mousePos.current.x * 0.14;

    groupRef.current.rotation.y = THREE.MathUtils.damp(groupRef.current.rotation.y, targetRotY, 4, delta);
    groupRef.current.rotation.x = THREE.MathUtils.damp(groupRef.current.rotation.x, targetRotX, 4, delta);
    groupRef.current.rotation.z = THREE.MathUtils.damp(groupRef.current.rotation.z, targetRotZ, 4, delta);

    groupRef.current.position.y = THREE.MathUtils.damp(
      groupRef.current.position.y,
      Math.sin(state.clock.elapsedTime * 1.5) * 0.14,
      3,
      delta
    );
  });

  const obsidianSteelMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#0e0e12",
        metalness: 0.88,
        roughness: 0.34,
      }),
    []
  );

  const polishedGoldMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#e6c35c",
        metalness: 0.96,
        roughness: 0.15,
        emissive: "#5c4208",
        emissiveIntensity: 0.25,
      }),
    []
  );

  const brushedGoldMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#c59b27",
        metalness: 0.9,
        roughness: 0.28,
        emissive: "#3b2a04",
        emissiveIntensity: 0.2,
      }),
    []
  );

  const matteObsidianPlateMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#09090b",
        metalness: 0.65,
        roughness: 0.48,
      }),
    []
  );

  const renderPlateStack = (side: -1 | 1) => (
    <group position={[side * 1.9, 0, 0]}>
      {/* Plate 1: 25KG Matte Obsidian with 24K Gold Beveled Rim */}
      <group position={[side * 0.05, 0, 0]}>
        <mesh rotation={[0, 0, Math.PI / 2]} material={matteObsidianPlateMat}>
          <cylinderGeometry args={[0.98, 0.98, 0.125, 64]} />
        </mesh>
        <mesh rotation={[0, 0, Math.PI / 2]} material={polishedGoldMat}>
          <cylinderGeometry args={[1.0, 1.0, 0.045, 64]} />
        </mesh>
        <mesh rotation={[0, 0, Math.PI / 2]} material={polishedGoldMat}>
          <cylinderGeometry args={[0.28, 0.28, 0.135, 48]} />
        </mesh>
      </group>

      {/* Plate 2: 20KG Brushed Gold Monolith Disc */}
      <group position={[side * 0.21, 0, 0]}>
        <mesh rotation={[0, 0, Math.PI / 2]} material={brushedGoldMat}>
          <cylinderGeometry args={[0.91, 0.91, 0.105, 64]} />
        </mesh>
        <mesh rotation={[0, 0, Math.PI / 2]} material={matteObsidianPlateMat}>
          <cylinderGeometry args={[0.84, 0.84, 0.112, 64]} />
        </mesh>
        <mesh rotation={[0, 0, Math.PI / 2]} material={polishedGoldMat}>
          <cylinderGeometry args={[0.25, 0.25, 0.12, 48]} />
        </mesh>
      </group>

      {/* Plate 3: 15KG Specular 24K Gold Accent Plate */}
      <group position={[side * 0.36, 0, 0]}>
        <mesh rotation={[0, 0, Math.PI / 2]} material={polishedGoldMat}>
          <cylinderGeometry args={[0.8, 0.8, 0.085, 64]} />
        </mesh>
        <mesh rotation={[0, 0, Math.PI / 2]} material={obsidianSteelMat}>
          <cylinderGeometry args={[0.72, 0.72, 0.092, 64]} />
        </mesh>
        <mesh rotation={[0, 0, Math.PI / 2]} material={polishedGoldMat}>
          <cylinderGeometry args={[0.23, 0.23, 0.1, 48]} />
        </mesh>
      </group>

      {/* Olympic Gold Collar Lock */}
      <group position={[side * 0.48, 0, 0]}>
        <mesh rotation={[0, 0, Math.PI / 2]} material={polishedGoldMat}>
          <cylinderGeometry args={[0.21, 0.21, 0.095, 48]} />
        </mesh>
        <mesh position={[0, 0.24, 0]} material={obsidianSteelMat}>
          <boxGeometry args={[0.055, 0.16, 0.055]} />
        </mesh>
      </group>
    </group>
  );

  return (
    <group ref={groupRef} position={[0, 0, 0]}>
      {/* Main Obsidian Knurled Barbell Shaft */}
      <mesh rotation={[0, 0, Math.PI / 2]} material={obsidianSteelMat}>
        <cylinderGeometry args={[0.072, 0.072, 5.5, 48]} />
      </mesh>

      {/* Gold Precision Knurl Rings */}
      {[-0.88, 0, 0.88].map((xPos, i) => (
        <mesh key={i} position={[xPos, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={polishedGoldMat}>
          <cylinderGeometry args={[0.077, 0.077, xPos === 0 ? 0.14 : 0.045, 48]} />
        </mesh>
      ))}

      {/* Gold Collar Stops */}
      {[-1.65, 1.65].map((pos, idx) => (
        <mesh key={`collar-stop-${idx}`} position={[pos, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={polishedGoldMat}>
          <cylinderGeometry args={[0.165, 0.165, 0.085, 48]} />
        </mesh>
      ))}

      {/* Left & Right 24K Gold Sleeves */}
      <mesh position={[-2.4, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={brushedGoldMat}>
        <cylinderGeometry args={[0.125, 0.125, 1.48, 48]} />
      </mesh>
      <mesh position={[2.4, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={brushedGoldMat}>
        <cylinderGeometry args={[0.125, 0.125, 1.48, 48]} />
      </mesh>

      {renderPlateStack(-1)}
      {renderPlateStack(1)}
    </group>
  );
}

export default function HeroCanvas() {
  const mousePos = useRef({ x: 0, y: 0 });

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
    mousePos.current = { x, y };
  };

  return (
    <div
      className="relative w-full h-[380px] sm:h-[460px] lg:h-[540px] cursor-grab active:cursor-grabbing select-none rounded-sm overflow-hidden border border-[#d4af37]/30 bg-gradient-to-b from-[#0b0b0e] via-[#060608] to-[#050506] shadow-[0_25px_70px_-15px_rgba(0,0,0,0.98),0_0_50px_-20px_rgba(212,175,55,0.35)]"
      onPointerMove={handlePointerMove}
    >
      <Canvas
        camera={{ position: [0, 0.25, 5.1], fov: 40 }}
        gl={{
          antialias: true,
          powerPreference: "high-performance",
          alpha: true,
        }}
      >
        <color attach="background" args={["#050506"]} />
        <fog attach="fog" args={["#050506", 4.5, 11]} />

        {/* Warm 24K Gold Luxury Studio Lighting */}
        <spotLight position={[5.5, 5.2, 4]} intensity={9} color="#fcf6ba" angle={0.55} penumbra={0.75} distance={20} />
        <spotLight position={[-5.5, -2.2, 2.5]} intensity={6.5} color="#d4af37" angle={0.65} penumbra={0.8} distance={18} />
        <pointLight position={[0, 3.5, 2.5]} intensity={4} color="#f5d061" distance={14} />
        <pointLight position={[-4, 1.5, -2]} intensity={3} color="#b38728" distance={12} />
        <directionalLight position={[0, 5, -4]} intensity={2.2} color="#fff3c4" />
        <ambientLight intensity={0.45} color="#f5e6b3" />

        <GoldEmberDust count={240} />
        <Sparkles count={45} scale={6.5} size={2.2} speed={0.35} color="#fcf6ba" />

        <OrbitalGoldRings mousePos={mousePos} />

        <Float speed={1.7} rotationIntensity={0.18} floatIntensity={0.28}>
          <LuxuryGoldBarbell mousePos={mousePos} />
        </Float>

        <ContactShadows position={[0, -1.75, 0]} opacity={0.9} scale={11} blur={2.4} far={4.5} color="#000000" />
      </Canvas>

      {/* Corner Gold Accents */}
      <div className="pointer-events-none absolute top-0 left-0 w-10 h-10 border-t-2 border-l-2 border-[#d4af37]/70" />
      <div className="pointer-events-none absolute bottom-0 right-0 w-10 h-10 border-b-2 border-r-2 border-[#d4af37]/70" />

      <div className="pointer-events-none absolute bottom-3.5 left-4 flex items-center gap-2.5 text-[10px] font-mono text-[#d4af37]/85 tracking-widest uppercase bg-black/70 px-3 py-1 border border-[#d4af37]/25 backdrop-blur-sm">
        <span className="inline-block w-2 h-2 bg-[#f5d061] animate-ping rounded-full" />
        <span>3D GOLD-FORGE ENGINE // MOVE CURSOR TO ROTATE</span>
      </div>

      <div className="pointer-events-none absolute top-3.5 right-4 text-right font-mono text-[10px] text-[#9d9587] tracking-wider bg-black/70 px-3 py-1.5 border border-[#d4af37]/25 backdrop-blur-sm">
        <span className="text-[#f5d061] font-bold">KRONOS 24K TITAN-220</span>
        <br />
        OBSIDIAN STEEL // 140KG GOLD EDITION
      </div>
    </div>
  );
}
