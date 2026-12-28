"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Float, Sparkles } from "@react-three/drei";
import * as THREE from "three";
import { sampleCameraAtProgress } from "./camera-waypoints";
import {
  createMarbleFloorTexture,
  createStoneFacadeTexture,
  createTwilightSkyTexture,
  createWindowGlowTexture,
} from "./textures";

interface AureliaSceneProps {
  scrollProgressRef: React.MutableRefObject<number>;
  roomAccent?: string;
}

const GOLD = "#C7A66A";
const WARM_LIGHT = "#f3cf92";

export function AureliaScene({
  scrollProgressRef,
  roomAccent = GOLD,
}: AureliaSceneProps) {
  const { camera, size } = useThree();
  const isMobile = size.width < 768;

  const smoothProgress = useRef(0);
  const currentPos = useMemo(() => new THREE.Vector3(0, 5.2, 42), []);
  const currentTarget = useMemo(() => new THREE.Vector3(0, 10.2, -5), []);
  const desiredPos = useMemo(() => new THREE.Vector3(), []);
  const desiredTarget = useMemo(() => new THREE.Vector3(), []);

  const chandelierRef = useRef<THREE.Group>(null);
  const ballroomChandelierRef = useRef<THREE.Group>(null);
  const fountainRingRef = useRef<THREE.Mesh>(null);
  const poolRef = useRef<THREE.Mesh>(null);
  const spaPoolRef = useRef<THREE.Mesh>(null);

  const textures = useMemo(() => {
    return {
      stone: createStoneFacadeTexture(),
      marble: createMarbleFloorTexture(),
      windowGlow: createWindowGlowTexture(),
      sky: createTwilightSkyTexture(),
    };
  }, []);

  useEffect(() => {
    return () => {
      textures.stone.dispose();
      textures.marble.dispose();
      textures.windowGlow.dispose();
      textures.sky.dispose();
    };
  }, [textures]);

  const facadeWindows = useMemo(() => {
    const list: Array<{
      pos: [number, number, number];
      size: [number, number];
      intensity: number;
      lit: boolean;
    }> = [];

    for (let f = 0; f < 10; f++) {
      const y = 9.0 + f * 2.15;
      for (let c = -3; c <= 3; c++) {
        const x = c * 2.7;
        const hash = Math.abs(Math.sin(f * 17.3 + c * 53.1) * 43758.5453) % 1;
        list.push({
          pos: [x, y, 0.12],
          size: [1.95, 1.35],
          intensity: hash > 0.22 ? 0.55 + hash * 0.55 : 0.08,
          lit: hash > 0.22,
        });
      }
    }

    for (const sign of [-1, 1]) {
      for (let f = 0; f < 6; f++) {
        const y = 7.4 + f * 2.1;
        for (let c = 0; c < 4; c++) {
          const x = sign * (13.2 + c * 2.8);
          const hash = Math.abs(Math.sin(f * 21.3 + c * 37.9 + sign) * 43758.5453) % 1;
          list.push({
            pos: [x, y, 1.12],
            size: [1.9, 1.3],
            intensity: hash > 0.26 ? 0.5 + hash * 0.5 : 0.08,
            lit: hash > 0.26,
          });
        }
      }
    }

    return list;
  }, []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const targetProgress = THREE.MathUtils.clamp(scrollProgressRef.current, 0, 1);

    // Pure silky continuous gimbal smoothing — ZERO teleporting, ZERO hard cuts!
    smoothProgress.current = THREE.MathUtils.lerp(
      smoothProgress.current,
      targetProgress,
      1 - Math.exp(-5.2 * dt)
    );

    sampleCameraAtProgress(smoothProgress.current, desiredPos, desiredTarget);

    if (isMobile) {
      desiredPos.z += 2.0;
      desiredPos.y += 0.25;
    }

    const elapsed = state.clock.getElapsedTime();
    desiredPos.x += Math.sin(elapsed * 0.32) * 0.08;
    desiredPos.y += Math.cos(elapsed * 0.26) * 0.05;

    currentPos.lerp(desiredPos, 1 - Math.exp(-6.5 * dt));
    currentTarget.lerp(desiredTarget, 1 - Math.exp(-6.5 * dt));

    camera.position.copy(currentPos);
    camera.lookAt(currentTarget);

    if (chandelierRef.current) chandelierRef.current.rotation.y = elapsed * 0.14;
    if (ballroomChandelierRef.current)
      ballroomChandelierRef.current.rotation.y = -elapsed * 0.09;

    if (fountainRingRef.current) {
      const s = 1 + Math.sin(elapsed * 1.8) * 0.06;
      fountainRingRef.current.scale.set(s, s, 1);
    }

    if (poolRef.current) {
      const mat = poolRef.current.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = 0.34 + Math.sin(elapsed * 1.2) * 0.08;
    }

    if (spaPoolRef.current) {
      const mat = spaPoolRef.current.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = 0.3 + Math.sin(elapsed * 0.9) * 0.06;
    }
  });

  return (
    <>
      <color attach="background" args={["#0b0e16"]} />
      <fog attach="fog" args={["#101219", 44, 145]} />

      {/* Twilight Sky Dome */}
      <mesh>
        <sphereGeometry args={[145, 32, 24]} />
        <meshBasicMaterial map={textures.sky} side={THREE.BackSide} depthWrite={false} />
      </mesh>

      {/* Global Lighting */}
      <ambientLight intensity={0.5} color="#d8ccb8" />
      <hemisphereLight args={["#526485", "#2d2217", 0.65]} />
      <directionalLight position={[28, 36, 42]} intensity={1.3} color="#ffdfb0" />
      <directionalLight position={[-30, 22, 12]} intensity={0.55} color="#7f99c7" />

      <Sparkles
        count={isMobile ? 35 : 90}
        scale={[68, 22, 85]}
        position={[0, 7, -18]}
        size={1.4}
        speed={0.14}
        opacity={0.3}
        color={GOLD}
      />

      {/* Continuous Base Ground & Warm Interior Promenade */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -10]}>
        <planeGeometry args={[280, 280]} />
        <meshStandardMaterial color="#141312" roughness={0.68} metalness={0.22} />
      </mesh>

      {/* Continuous polished marble corridor floor uniting all interior zones */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, -24]}>
        <planeGeometry args={[62, 54]} />
        <meshStandardMaterial map={textures.marble} roughness={0.22} metalness={0.38} />
      </mesh>

      {/* Subtle warm golden leading strip guiding camera smoothly through transitions */}
      {[-12, 12].map((gx) => (
        <mesh key={gx} position={[gx, 0.06, -24]}>
          <boxGeometry args={[0.1, 0.03, 42]} />
          <meshStandardMaterial color={GOLD} emissive={GOLD} emissiveIntensity={0.6} />
        </mesh>
      ))}

      {/* ================================================================= */}
      {/* SCENE 01 — MONUMENTAL FRONT FACADE, FOUNTAIN & ARRIVAL PLAZA      */}
      {/* ================================================================= */}
      <pointLight position={[0, 3.2, 7]} intensity={45} distance={26} decay={1.6} color="#f5c982" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 18]}>
        <planeGeometry args={[48, 30]} />
        <meshStandardMaterial color="#1e1c1a" roughness={0.55} metalness={0.25} />
      </mesh>

      <group position={[0, 0, 21]}>
        <mesh position={[0, 0.35, 0]}>
          <cylinderGeometry args={[4.4, 4.7, 0.7, 40]} />
          <meshStandardMaterial color="#2a2520" roughness={0.4} metalness={0.35} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.62, 0]}>
          <circleGeometry args={[3.9, 40]} />
          <meshStandardMaterial
            color="#102b36"
            emissive="#256778"
            emissiveIntensity={0.42}
            roughness={0.08}
            metalness={0.85}
          />
        </mesh>
        <mesh ref={fountainRingRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.66, 0]}>
          <ringGeometry args={[1.6, 1.75, 40]} />
          <meshStandardMaterial
            color="#d9eef2"
            emissive="#8fd3e3"
            emissiveIntensity={1.2}
            transparent
            opacity={0.78}
          />
        </mesh>
        <mesh position={[0, 1.35, 0]}>
          <cylinderGeometry args={[0.18, 0.55, 1.7, 20]} />
          <meshStandardMaterial color="#3b332b" roughness={0.35} metalness={0.5} />
        </mesh>
      </group>

      {[-5.5, 5.5].map((x) =>
        [10, 14, 18, 22, 26].map((z) => (
          <group key={`${x}-${z}`} position={[x, 0, z]}>
            <mesh position={[0, 0.45, 0]}>
              <cylinderGeometry args={[0.09, 0.11, 0.9, 10]} />
              <meshStandardMaterial color="#1f1c18" metalness={0.7} roughness={0.3} />
            </mesh>
            <mesh position={[0, 0.92, 0]}>
              <cylinderGeometry args={[0.1, 0.1, 0.18, 10]} />
              <meshStandardMaterial color={WARM_LIGHT} emissive={WARM_LIGHT} emissiveIntensity={2.0} toneMapped={false} />
            </mesh>
          </group>
        ))
      )}

      {[-11, -16, -21, 11, 16, 21].map((x) => (
        <group key={x} position={[x, 0, 10.5]}>
          <mesh position={[0, 0.35, 0]}>
            <boxGeometry args={[2.2, 0.7, 2.2]} />
            <meshStandardMaterial color="#2a241e" roughness={0.6} />
          </mesh>
          <mesh position={[0, 1.4, 0]}>
            <cylinderGeometry args={[0.14, 0.2, 1.6, 8]} />
            <meshStandardMaterial color="#3a2c20" roughness={0.9} />
          </mesh>
          <mesh position={[0, 3.6, 0]}>
            <coneGeometry args={[1.05, 4.4, 12]} />
            <meshStandardMaterial color="#1e2d21" roughness={0.88} />
          </mesh>
        </group>
      ))}

      {/* Main Exterior Hotel Facade */}
      <group>
        <mesh position={[0, 5.1, 5.5]}>
          <boxGeometry args={[18.5, 0.75, 8.2]} />
          <meshStandardMaterial color="#24201b" roughness={0.4} metalness={0.5} />
        </mesh>
        <mesh position={[0, 4.7, 5.5]} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[16.2, 6.2]} />
          <meshStandardMaterial color={WARM_LIGHT} emissive={WARM_LIGHT} emissiveIntensity={0.45} />
        </mesh>
        <mesh position={[0, 5.12, 9.65]}>
          <boxGeometry args={[18.6, 0.14, 0.12]} />
          <meshStandardMaterial color={GOLD} emissive={GOLD} emissiveIntensity={1.5} toneMapped={false} />
        </mesh>
        {[-7.2, -3.6, 3.6, 7.2].map((x) => (
          <mesh key={x} position={[x, 2.55, 8.2]}>
            <cylinderGeometry args={[0.34, 0.38, 5.1, 20]} />
            <meshStandardMaterial color="#3b3329" roughness={0.35} metalness={0.45} />
          </mesh>
        ))}

        {/* Tower & Wings positioned above ground floor so camera glides underneath cleanly */}
        <mesh position={[0, 19.2, -5.8]}>
          <boxGeometry args={[21.5, 24.4, 11.8]} />
          <meshStandardMaterial map={textures.stone} roughness={0.62} metalness={0.2} />
        </mesh>
        <mesh position={[0, 32.8, -6.2]}>
          <boxGeometry args={[16.5, 3.6, 9.8]} />
          <meshStandardMaterial map={textures.stone} roughness={0.5} metalness={0.28} />
        </mesh>
        <mesh position={[0, 34.7, -1.25]}>
          <boxGeometry args={[16.8, 0.18, 0.18]} />
          <meshStandardMaterial color={GOLD} emissive={GOLD} emissiveIntensity={1.8} toneMapped={false} />
        </mesh>
        <mesh position={[0, 31.45, 0.25]}>
          <boxGeometry args={[22.0, 0.24, 0.4]} />
          <meshStandardMaterial color={GOLD} emissive={GOLD} emissiveIntensity={1.35} toneMapped={false} />
        </mesh>

        {[-17.5, 17.5].map((wx) => (
          <group key={wx} position={[wx, 0, -4.8]}>
            <mesh position={[0, 13.8, 0]}>
              <boxGeometry args={[14.0, 13.6, 11.8]} />
              <meshStandardMaterial map={textures.stone} roughness={0.65} metalness={0.2} />
            </mesh>
            <mesh position={[0, 20.6, 6.0]}>
              <boxGeometry args={[14.3, 0.18, 0.24]} />
              <meshStandardMaterial color={GOLD} emissive={GOLD} emissiveIntensity={1.1} toneMapped={false} />
            </mesh>
          </group>
        ))}

        {Array.from({ length: 10 }).map((_, i) => (
          <mesh key={i} position={[0, 8.1 + i * 2.15, 0.35]}>
            <boxGeometry args={[21.9, 0.16, 0.85]} />
            <meshStandardMaterial color="#2a251f" roughness={0.45} metalness={0.45} />
          </mesh>
        ))}

        {facadeWindows.map((win, idx) => (
          <mesh key={idx} position={win.pos}>
            <planeGeometry args={win.size} />
            <meshStandardMaterial
              map={textures.windowGlow}
              emissive={win.lit ? "#d9a75f" : "#15120e"}
              emissiveIntensity={win.intensity}
              roughness={0.18}
              metalness={0.35}
            />
          </mesh>
        ))}

        {[-7.2, -3.6, 3.6, 7.2].map((x) => (
          <mesh key={x} position={[x, 3.5, 0.9]}>
            <boxGeometry args={[0.32, 7.0, 0.32]} />
            <meshStandardMaterial color={GOLD} metalness={0.85} roughness={0.28} />
          </mesh>
        ))}
      </group>

      {/* ================================================================= */}
      {/* SCENE 02 — GRAND ATRIUM LOBBY (0, 0, -6)                          */}
      {/* ================================================================= */}
      <group position={[0, 0, -6]}>
        <pointLight position={[0, 5.2, 0.5]} intensity={65} distance={26} decay={1.6} color="#ffdaa0" />
        <mesh position={[0, 6.9, 0]}>
          <boxGeometry args={[22, 0.35, 16]} />
          <meshStandardMaterial color="#1d1915" roughness={0.55} />
        </mesh>
        <mesh position={[0, 3.5, -7.2]}>
          <boxGeometry args={[18, 7.0, 0.4]} />
          <meshStandardMaterial color="#241e18" roughness={0.55} />
        </mesh>
        <mesh position={[0, 3.5, -6.9]}>
          <torusGeometry args={[2.9, 0.08, 12, 48, Math.PI]} />
          <meshStandardMaterial color={GOLD} emissive={GOLD} emissiveIntensity={1.8} toneMapped={false} />
        </mesh>
        <mesh position={[0, 0.62, -4.8]}>
          <boxGeometry args={[6.4, 1.24, 1.35]} />
          <meshStandardMaterial color="#11100f" roughness={0.18} metalness={0.62} />
        </mesh>
        <mesh position={[0, 1.26, -4.1]}>
          <boxGeometry args={[6.44, 0.06, 0.08]} />
          <meshStandardMaterial color={GOLD} emissive={GOLD} emissiveIntensity={1.6} />
        </mesh>
        {[-6.2, 6.2].map((sx) => (
          <group key={sx} position={[sx, 0, -0.5]}>
            <mesh position={[0, 0.38, 0]}>
              <boxGeometry args={[3.2, 0.72, 1.25]} />
              <meshStandardMaterial color="#3c3127" roughness={0.85} />
            </mesh>
            <mesh position={[0, 0.78, -0.46]}>
              <boxGeometry args={[3.2, 0.52, 0.3]} />
              <meshStandardMaterial color="#31271e" roughness={0.88} />
            </mesh>
            <mesh position={[0, 0.25, 1.55]}>
              <boxGeometry args={[2.0, 0.5, 1.1]} />
              <meshStandardMaterial color="#1a1816" roughness={0.15} metalness={0.6} />
            </mesh>
          </group>
        ))}
        <Float speed={0.8} rotationIntensity={0.04} floatIntensity={0.1}>
          <group ref={chandelierRef} position={[0, 5.2, 1.2]}>
            {[2.8, 2.1, 1.35].map((radius, idx) => (
              <mesh key={radius} position={[0, idx * -0.55, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[radius, 0.05, 12, 48]} />
                <meshStandardMaterial color={GOLD} emissive={GOLD} emissiveIntensity={2.0} toneMapped={false} />
              </mesh>
            ))}
          </group>
        </Float>
      </group>

      {/* ================================================================= */}
      {/* SCENE 03 — FINE DINING RESTAURANT (-18, 0, -6.5)                  */}
      {/* ================================================================= */}
      <group position={[-18, 0, -6.5]}>
        <pointLight position={[0, 4.8, 1]} intensity={55} distance={24} decay={1.5} color="#ffd088" />
        {/* Wine cellar brass frame on back wall */}
        <mesh position={[-3.8, 3.0, -5.8]}>
          <boxGeometry args={[6.4, 4.0, 0.25]} />
          <meshStandardMaterial color="#140d09" roughness={0.25} metalness={0.55} />
        </mesh>
        {[1.6, 2.5, 3.4, 4.3].map((wy) => (
          <mesh key={wy} position={[-3.8, wy, -5.62]}>
            <boxGeometry args={[6.0, 0.08, 0.12]} />
            <meshStandardMaterial color={GOLD} emissive={GOLD} emissiveIntensity={1.6} toneMapped={false} />
          </mesh>
        ))}
        {/* 4 White-Linen Round Dining Tables + Chairs + Candle Globes */}
        {[-3.2, 2.8].map((tx) =>
          [-1.2, 2.8].map((tz) => (
            <group key={`${tx}-${tz}`} position={[tx, 0, tz]}>
              <mesh position={[0, 0.45, 0]}>
                <cylinderGeometry args={[0.1, 0.38, 0.9, 14]} />
                <meshStandardMaterial color="#3b2f22" metalness={0.65} roughness={0.28} />
              </mesh>
              <mesh position={[0, 0.92, 0]}>
                <cylinderGeometry args={[1.15, 1.15, 0.09, 28]} />
                <meshStandardMaterial color="#ebe4d8" roughness={0.75} />
              </mesh>
              <mesh position={[0, 1.14, 0]}>
                <sphereGeometry args={[0.16, 16, 16]} />
                <meshStandardMaterial color="#ffe4b0" emissive="#ffb94d" emissiveIntensity={2.3} toneMapped={false} />
              </mesh>
              {[0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2].map((angle) => {
                const cx = Math.cos(angle) * 1.55;
                const cz = Math.sin(angle) * 1.55;
                return (
                  <group key={angle} position={[cx, 0, cz]} rotation={[0, -angle + Math.PI / 2, 0]}>
                    <mesh position={[0, 0.45, 0]}>
                      <boxGeometry args={[0.56, 0.12, 0.56]} />
                      <meshStandardMaterial color="#4a3829" roughness={0.8} />
                    </mesh>
                    <mesh position={[0, 0.78, -0.22]}>
                      <boxGeometry args={[0.56, 0.62, 0.1]} />
                      <meshStandardMaterial color="#3d2e22" roughness={0.82} />
                    </mesh>
                  </group>
                );
              })}
              <mesh position={[0, 4.2, 0]}>
                <sphereGeometry args={[0.24, 14, 14]} />
                <meshStandardMaterial color="#ffe6bd" emissive="#f2be6b" emissiveIntensity={1.9} toneMapped={false} />
              </mesh>
            </group>
          ))
        )}
      </group>

      {/* ================================================================= */}
      {/* SCENE 04 — INFINITY POOL TERRACE (-18, 0, -26)                    */}
      {/* ================================================================= */}
      <group position={[-18, 0, -26]}>
        <pointLight position={[0, 4.2, 0.5]} intensity={62} distance={26} decay={1.5} color="#63c5d9" />
        <mesh ref={poolRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.14, 0]}>
          <planeGeometry args={[10.5, 9.6]} />
          <meshStandardMaterial
            color="#0e4554"
            emissive="#1e94ad"
            emissiveIntensity={0.35}
            roughness={0.08}
            metalness={0.85}
          />
        </mesh>
        {[-6.5, 6.5].map((lx) =>
          [-3.0, 0, 3.0].map((lz) => (
            <group key={`${lx}-${lz}`} position={[lx, 0.18, lz]}>
              <mesh position={[0, 0.15, 0]}>
                <boxGeometry args={[1.9, 0.2, 0.85]} />
                <meshStandardMaterial color="#2c241d" roughness={0.6} />
              </mesh>
              <mesh position={[0, 0.3, 0]}>
                <boxGeometry args={[1.78, 0.12, 0.76]} />
                <meshStandardMaterial color="#ebe5da" roughness={0.88} />
              </mesh>
              <mesh position={[lx < 0 ? -0.65 : 0.65, 0.52, 0]} rotation={[0, 0, lx < 0 ? -0.45 : 0.45]}>
                <boxGeometry args={[0.65, 0.1, 0.74]} />
                <meshStandardMaterial color="#ebe5da" roughness={0.88} />
              </mesh>
            </group>
          ))
        )}
        <group position={[0, 0, -6.5]}>
          {[-3.4, 3.4].map((px) => (
            <mesh key={px} position={[px, 2.0, 0]}>
              <boxGeometry args={[0.18, 4.0, 0.18]} />
              <meshStandardMaterial color={GOLD} metalness={0.85} roughness={0.25} />
            </mesh>
          ))}
          <mesh position={[0, 4.05, 0]}>
            <boxGeometry args={[7.2, 0.2, 2.6]} />
            <meshStandardMaterial color="#221e19" roughness={0.45} />
          </mesh>
          <mesh position={[0, 3.9, 0]}>
            <boxGeometry args={[6.8, 0.08, 0.12]} />
            <meshStandardMaterial color={WARM_LIGHT} emissive={WARM_LIGHT} emissiveIntensity={1.6} toneMapped={false} />
          </mesh>
        </group>
      </group>

      {/* ================================================================= */}
      {/* SCENE 05 — SPA & WELLNESS SANCTUARY (0, 0, -26)                   */}
      {/* ================================================================= */}
      <group position={[0, 0, -26]}>
        <pointLight position={[0, 4.5, 0.5]} intensity={58} distance={24} decay={1.5} color="#bce0dc" />
        <pointLight position={[0, 2.2, -5.0]} intensity={35} distance={16} decay={1.6} color="#ffcf8a" />
        <mesh position={[0, 3.1, -6.8]}>
          <boxGeometry args={[15, 6.2, 0.4]} />
          <meshStandardMaterial map={textures.stone} roughness={0.65} />
        </mesh>
        <mesh position={[0, 2.8, -6.45]}>
          <torusGeometry args={[2.6, 0.1, 14, 48, Math.PI]} />
          <meshStandardMaterial color="#d8ebe8" emissive="#8ed1c8" emissiveIntensity={1.6} toneMapped={false} />
        </mesh>
        <mesh ref={spaPoolRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.18, -2.5]}>
          <boxGeometry args={[6.8, 4.6, 0.2]} />
          <meshStandardMaterial
            color="#194d4a"
            emissive="#32a89c"
            emissiveIntensity={0.32}
            roughness={0.08}
            metalness={0.8}
          />
        </mesh>
        {[-5.2, 5.2].map((bx) => (
          <group key={bx} position={[bx, 0, -2.2]}>
            <mesh position={[0, 0.38, 0]}>
              <boxGeometry args={[1.45, 0.7, 2.8]} />
              <meshStandardMaterial color="#382c21" roughness={0.55} />
            </mesh>
            <mesh position={[0, 0.8, 0]}>
              <boxGeometry args={[1.38, 0.2, 2.65]} />
              <meshStandardMaterial color="#ede8df" roughness={0.9} />
            </mesh>
            <mesh position={[0, 0.96, 0.75]}>
              <boxGeometry args={[1.0, 0.12, 0.55]} />
              <meshStandardMaterial color="#6e8c84" roughness={0.92} />
            </mesh>
            <mesh position={[0, 0.08, 0]}>
              <boxGeometry args={[1.35, 0.05, 2.5]} />
              <meshStandardMaterial color={WARM_LIGHT} emissive={WARM_LIGHT} emissiveIntensity={1.4} toneMapped={false} />
            </mesh>
          </group>
        ))}
        {[-3.9, 3.9].map((cx) => (
          <group key={cx} position={[cx, 0, -5.2]}>
            <mesh position={[0, 0.55, 0]}>
              <cylinderGeometry args={[0.25, 0.3, 1.1, 16]} />
              <meshStandardMaterial color="#2a241e" roughness={0.5} />
            </mesh>
            <mesh position={[0, 1.24, 0]}>
              <cylinderGeometry args={[0.12, 0.12, 0.28, 12]} />
              <meshStandardMaterial color="#ffe4b0" emissive="#ffb94d" emissiveIntensity={2.2} toneMapped={false} />
            </mesh>
          </group>
        ))}
      </group>

      {/* ================================================================= */}
      {/* SCENE 06 — FITNESS CENTER (18, 0, -26)                            */}
      {/* ================================================================= */}
      <group position={[18, 0, -26]}>
        <pointLight position={[0, 4.8, 0.5]} intensity={65} distance={26} decay={1.5} color="#e8eef7" />
        <mesh position={[0, 3.1, -6.55]}>
          <planeGeometry args={[13.2, 4.0]} />
          <meshStandardMaterial map={textures.sky} emissive="#2c4466" emissiveIntensity={0.42} roughness={0.12} />
        </mesh>
        {[-3.2, 0, 3.2].map((lx) => (
          <mesh key={lx} position={[lx, 5.8, -1.5]}>
            <boxGeometry args={[0.18, 0.1, 10.5]} />
            <meshStandardMaterial color="#ffffff" emissive="#dce8f8" emissiveIntensity={1.9} toneMapped={false} />
          </mesh>
        ))}
        {[-3.6, 0, 3.6].map((tx) => (
          <group key={tx} position={[tx, 0, -2.5]}>
            <mesh position={[0, 0.22, 0]}>
              <boxGeometry args={[1.05, 0.26, 2.35]} />
              <meshStandardMaterial color="#202226" roughness={0.45} metalness={0.55} />
            </mesh>
            <mesh position={[0, 0.36, 0.08]}>
              <boxGeometry args={[0.78, 0.04, 1.9]} />
              <meshStandardMaterial color="#0e0f11" roughness={0.85} />
            </mesh>
            {[-0.45, 0.45].map((ax) => (
              <mesh key={ax} position={[ax, 0.85, -0.88]} rotation={[0.16, 0, 0]}>
                <boxGeometry args={[0.1, 1.25, 0.12]} />
                <meshStandardMaterial color="#383c42" metalness={0.8} roughness={0.25} />
              </mesh>
            ))}
            <mesh position={[0, 1.48, -0.96]} rotation={[-0.35, 0, 0]}>
              <boxGeometry args={[0.92, 0.56, 0.08]} />
              <meshStandardMaterial color="#18202c" emissive="#4d90c8" emissiveIntensity={0.65} />
            </mesh>
          </group>
        ))}
        <group position={[5.6, 0, -0.5]}>
          <mesh position={[0, 0.5, 0]}>
            <boxGeometry args={[1.2, 0.85, 3.4]} />
            <meshStandardMaterial color="#25272b" metalness={0.65} roughness={0.35} />
          </mesh>
          {[-1.2, -0.6, 0, 0.6, 1.2].map((dz) => (
            <mesh key={dz} position={[0, 1.0, dz]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.12, 0.12, 0.52, 12]} />
              <meshStandardMaterial color="#a8aeb8" metalness={0.9} roughness={0.2} />
            </mesh>
          ))}
        </group>
        {[-5.2, -2.8].map((bx) => (
          <group key={bx} position={[bx, 0, 1.8]}>
            <mesh position={[0, 0.42, 0]}>
              <boxGeometry args={[0.55, 0.14, 1.45]} />
              <meshStandardMaterial color="#2b2622" roughness={0.7} />
            </mesh>
            <mesh position={[0, 0.2, 0]}>
              <boxGeometry args={[0.42, 0.36, 1.1]} />
              <meshStandardMaterial color="#3c3f45" metalness={0.7} roughness={0.3} />
            </mesh>
          </group>
        ))}
      </group>

      {/* ================================================================= */}
      {/* SCENE 07 — CONFERENCE & EVENTS GRAND BALLROOM (18, 0, -45)        */}
      {/* ================================================================= */}
      <group position={[18, 0, -45]}>
        <pointLight position={[0, 6.2, 1.5]} intensity={65} distance={30} decay={1.5} color="#ffe0aa" />
        <mesh position={[0, 0.42, -5.8]}>
          <boxGeometry args={[12.5, 0.84, 4.2]} />
          <meshStandardMaterial color="#261f18" roughness={0.45} />
        </mesh>
        <mesh position={[0, 3.8, -8.5]}>
          <boxGeometry args={[22, 7.6, 0.5]} />
          <meshStandardMaterial color="#1f1914" roughness={0.55} />
        </mesh>
        <mesh position={[0, 3.6, -8.1]}>
          <torusGeometry args={[4.4, 0.1, 14, 56, Math.PI]} />
          <meshStandardMaterial color={GOLD} emissive={GOLD} emissiveIntensity={1.9} toneMapped={false} />
        </mesh>
        <mesh position={[0, 1.35, -4.6]}>
          <boxGeometry args={[0.9, 1.25, 0.7]} />
          <meshStandardMaterial color="#1a1510" roughness={0.3} metalness={0.5} />
        </mesh>
        {[-6.2, 0, 6.2].map((bx) =>
          [0.2, 4.2].map((bz) => (
            <group key={`${bx}-${bz}`} position={[bx, 0, bz]}>
              <mesh position={[0, 0.5, 0]}>
                <cylinderGeometry args={[1.35, 1.45, 0.96, 24]} />
                <meshStandardMaterial color="#e8e1d5" roughness={0.78} />
              </mesh>
              <mesh position={[0, 1.18, 0]}>
                <sphereGeometry args={[0.2, 14, 14]} />
                <meshStandardMaterial color="#ffe4b0" emissive="#f5be66" emissiveIntensity={2.0} toneMapped={false} />
              </mesh>
            </group>
          ))
        )}
        <group ref={ballroomChandelierRef} position={[0, 5.8, 0.5]}>
          {[3.8, 2.4, 1.2].map((r, i) => (
            <mesh key={r} position={[0, -i * 0.65, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[r, 0.06, 12, 48]} />
              <meshStandardMaterial color={GOLD} emissive={GOLD} emissiveIntensity={2.0} toneMapped={false} />
            </mesh>
          ))}
        </group>
      </group>

      {/* ================================================================= */}
      {/* SCENE 08 — SIGNATURE SUITE PENTHOUSE (18, 10.2, -45)              */}
      {/* ================================================================= */}
      <group position={[18, 10.2, -45]}>
        <pointLight position={[0, 3.8, 0.5]} intensity={52} distance={22} decay={1.5} color={roomAccent} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
          <planeGeometry args={[14, 12]} />
          <meshStandardMaterial color="#25201a" roughness={0.42} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, -0.5]}>
          <planeGeometry args={[7.2, 6.2]} />
          <meshStandardMaterial color="#3c342b" roughness={0.95} />
        </mesh>
        <mesh position={[0, 0.36, -1.4]}>
          <boxGeometry args={[3.6, 0.7, 3.8]} />
          <meshStandardMaterial color="#2b241d" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.88, -1.4]}>
          <boxGeometry args={[3.25, 0.45, 3.45]} />
          <meshStandardMaterial color="#ece5d8" roughness={0.85} />
        </mesh>
        <mesh position={[0, 1.12, -0.35]}>
          <boxGeometry args={[3.3, 0.08, 1.15]} />
          <meshStandardMaterial color={roomAccent} roughness={0.6} metalness={0.2} />
        </mesh>
        <mesh position={[0, 2.2, -3.5]}>
          <boxGeometry args={[8.5, 4.4, 0.35]} />
          <meshStandardMaterial color="#1f1b16" roughness={0.55} />
        </mesh>
        <mesh position={[0, 2.0, -3.28]}>
          <boxGeometry args={[6.8, 0.09, 0.06]} />
          <meshStandardMaterial color={roomAccent} emissive={roomAccent} emissiveIntensity={2.0} toneMapped={false} />
        </mesh>
        {[-2.4, 2.4].map((nx) => (
          <group key={nx} position={[nx, 0, -2.7]}>
            <mesh position={[0, 0.38, 0]}>
              <boxGeometry args={[0.9, 0.76, 0.8]} />
              <meshStandardMaterial color="#1a1612" roughness={0.4} />
            </mesh>
            <mesh position={[0, 0.98, 0]}>
              <sphereGeometry args={[0.18, 16, 16]} />
              <meshStandardMaterial color="#ffe5b5" emissive="#f5c678" emissiveIntensity={2.0} toneMapped={false} />
            </mesh>
          </group>
        ))}
        <mesh position={[0, 4.8, 0]}>
          <boxGeometry args={[14, 0.25, 12]} />
          <meshStandardMaterial color="#151210" roughness={0.65} />
        </mesh>
      </group>
    </>
  );
}
