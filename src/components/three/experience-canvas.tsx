"use client";

import { Component, type ReactNode, useEffect, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { AureliaScene } from "./aurelia-scene";

interface ExperienceCanvasProps {
  scrollProgressRef: React.MutableRefObject<number>;
  roomAccent?: string;
}

class CanvasErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { hasError: boolean }
> {
  constructor(props: { fallback: ReactNode; children: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

function WebGLFallback() {
  return (
    <div className="relative h-full w-full overflow-hidden bg-[#090909]">
      <div
        className="absolute inset-0 bg-cover bg-center opacity-50 scale-105"
        style={{
          backgroundImage:
            "url('https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=1800&q=80')",
        }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-[#090909]/80 via-[#090909]/40 to-[#090909]" />
    </div>
  );
}

function detectWebGL(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext("webgl2") || canvas.getContext("webgl"))
    );
  } catch {
    return false;
  }
}

export function ExperienceCanvas({
  scrollProgressRef,
  roomAccent,
}: ExperienceCanvasProps) {
  const [supported, setSupported] = useState<boolean | null>(null);

  useEffect(() => {
    setSupported(detectWebGL());
  }, []);

  if (supported === false) {
    return <WebGLFallback />;
  }

  if (supported === null) {
    return (
      <div className="h-full w-full bg-[#090909] flex items-center justify-center">
        <div className="text-[11px] uppercase tracking-[0.28em] text-[#C7A66A] animate-pulse">
          Initializing Aurelia Sanctuary
        </div>
      </div>
    );
  }

  return (
    <CanvasErrorBoundary fallback={<WebGLFallback />}>
      <div className="h-full w-full bg-[#070707]">
        <Canvas
          dpr={[1, 1.75]}
          camera={{ fov: 46, near: 0.2, far: 260, position: [0, 5.2, 42] }}
          gl={{
            antialias: true,
            powerPreference: "high-performance",
            toneMapping: 4, // ACESFilmicToneMapping
            toneMappingExposure: 1.08,
          }}
        >
          <AureliaScene
            scrollProgressRef={scrollProgressRef}
            roomAccent={roomAccent}
          />
        </Canvas>
      </div>
    </CanvasErrorBoundary>
  );
}
