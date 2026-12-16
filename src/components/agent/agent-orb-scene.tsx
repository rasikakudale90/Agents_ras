"use client";

import * as React from "react";
import gsap from "gsap";
import * as THREE from "three";
import { cn } from "@/lib/utils";
import { AgentOrbFallback, type AgentOrbState } from "./agent-orb-fallback";

interface AgentOrbSceneProps {
  state: AgentOrbState;
  compact?: boolean;
  className?: string;
}

class SphericalSpiralCurve extends THREE.Curve<THREE.Vector3> {
  private readonly turns: number;
  private readonly radius: number;

  constructor(turns = 4.5, radius = 0.96) {
    super();
    this.turns = turns;
    this.radius = radius;
  }

  getPoint(t: number, optionalTarget = new THREE.Vector3()): THREE.Vector3 {
    const phi = Math.PI * (0.08 + 0.84 * t);
    const theta = this.turns * Math.PI * 2 * t;
    const sinPhi = Math.sin(phi);
    const x = this.radius * sinPhi * Math.cos(theta);
    const y = this.radius * Math.cos(phi);
    const z = this.radius * sinPhi * Math.sin(theta);
    return optionalTarget.set(x, y, z);
  }
}

export default function AgentOrbScene({
  state,
  compact = false,
  className,
}: AgentOrbSceneProps) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const [webglFailed, setWebglFailed] = React.useState(false);
  const [reducedMotion, setReducedMotion] = React.useState(false);

  const sceneRefs = React.useRef<{
    spiralGroup?: THREE.Group;
    keyLight?: THREE.DirectionalLight;
    ctx?: gsap.Context;
  }>({});

  React.useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  React.useEffect(() => {
    const container = containerRef.current;
    if (!container || webglFailed) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    const width = container.clientWidth || (compact ? 64 : 164);
    const height = container.clientHeight || (compact ? 64 : 164);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 50);
    camera.position.set(0, 0, 4.4);

    // Soft ocean-blue studio lighting
    const ambient = new THREE.AmbientLight(0xa8d1e5, 0.9);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xd6f3ff, 2.5);
    keyLight.position.set(-2.5, 2.8, 3.4);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x3a648c, 1.6);
    rimLight.position.set(2.8, -2.0, -2.0);
    scene.add(rimLight);

    // Sculpted glossy blue spiral only (no extra surrounding objects)
    const spiralGroup = new THREE.Group();
    spiralGroup.rotation.z = 0.22;
    spiralGroup.rotation.x = 0.18;

    const spiralCurve = new SphericalSpiralCurve(4.5, 0.94);
    const tubeRadius = 0.105;
    const spiralGeo = new THREE.TubeGeometry(spiralCurve, 240, tubeRadius, 24, false);
    const spiralMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#0D4F8B"),
      emissive: new THREE.Color("#061E3D"),
      emissiveIntensity: 0.42,
      roughness: 0.14,
      metalness: 0.2,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      reflectivity: 0.95,
    });

    const spiralMesh = new THREE.Mesh(spiralGeo, spiralMat);
    spiralGroup.add(spiralMesh);

    // Smooth rounded end caps for the spiral tube
    const capGeo = new THREE.SphereGeometry(tubeRadius, 20, 20);
    const startCap = new THREE.Mesh(capGeo, spiralMat);
    startCap.position.copy(spiralCurve.getPoint(0));
    const endCap = new THREE.Mesh(capGeo, spiralMat);
    endCap.position.copy(spiralCurve.getPoint(1));
    spiralGroup.add(startCap, endCap);

    scene.add(spiralGroup);
    sceneRefs.current = { spiralGroup, keyLight };

    let rafId = 0;
    let isVisible = !document.hidden;

    const renderFrame = () => {
      if (!isVisible) return;
      renderer.render(scene, camera);
      rafId = window.requestAnimationFrame(renderFrame);
    };

    const handleVisibility = () => {
      isVisible = !document.hidden;
      if (isVisible) {
        rafId = window.requestAnimationFrame(renderFrame);
      } else {
        window.cancelAnimationFrame(rafId);
      }
    };

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || width;
      const h = container.clientHeight || height;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("resize", handleResize);
    rafId = window.requestAnimationFrame(renderFrame);

    return () => {
      window.cancelAnimationFrame(rafId);
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("resize", handleResize);
      sceneRefs.current.ctx?.revert();

      spiralGeo.dispose();
      capGeo.dispose();
      spiralMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [compact, webglFailed]);

  // GSAP state-driven self-revolution timeline
  React.useEffect(() => {
    const { spiralGroup, keyLight } = sceneRefs.current;
    if (!spiralGroup || !keyLight) return;

    sceneRefs.current.ctx?.revert();
    if (reducedMotion) {
      spiralGroup.position.set(0, 0, 0);
      spiralGroup.scale.set(1, 1, 1);
      return;
    }

    const ctx = gsap.context(() => {
      if (state === "idle") {
        gsap.to(spiralGroup.rotation, {
          y: "+=" + Math.PI * 2,
          duration: 14,
          repeat: -1,
          ease: "none",
        });
        gsap.to(keyLight, { intensity: 2.5, duration: 0.4 });
      } else if (state === "working") {
        gsap.to(keyLight, { intensity: 3.1, duration: 0.35 });
        gsap.to(spiralGroup.rotation, {
          y: "+=" + Math.PI * 2,
          duration: 5.5,
          repeat: -1,
          ease: "none",
        });
      } else if (state === "tool_pulse") {
        gsap.to(spiralGroup.rotation, {
          y: "+=" + Math.PI * 2,
          duration: 4.5,
          repeat: -1,
          ease: "none",
        });
        gsap.fromTo(
          spiralGroup.scale,
          { x: 1, y: 1, z: 1 },
          {
            x: 1.07,
            y: 1.07,
            z: 1.07,
            duration: 0.24,
            yoyo: true,
            repeat: 1,
            ease: "power2.out",
          },
        );
      } else if (state === "completed") {
        gsap.to(spiralGroup.scale, { x: 1, y: 1, z: 1, duration: 0.3 });
        gsap.to(spiralGroup.rotation, {
          y: "+=" + Math.PI * 2,
          duration: 14,
          repeat: -1,
          ease: "none",
        });
        gsap.to(keyLight, { intensity: 2.5, duration: 0.4 });
      } else {
        gsap.to(spiralGroup.scale, { x: 1, y: 1, z: 1, duration: 0.25 });
        gsap.to(keyLight, { intensity: 2.2, duration: 0.25 });
      }
    });

    sceneRefs.current.ctx = ctx;
    return () => ctx.revert();
  }, [state, reducedMotion]);

  if (webglFailed || reducedMotion) {
    return (
      <AgentOrbFallback
        size={compact ? "sm" : "lg"}
        state={state}
        className={className}
      />
    );
  }

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={cn(
        "relative select-none",
        compact ? "h-12 w-12" : "h-[104px] w-[104px] sm:h-[128px] sm:w-[128px]",
        className,
      )}
    />
  );
}
