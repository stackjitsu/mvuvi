"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import { Button } from "./ui/button";
import { useReporterLocale } from "../features/locale/locale-provider";

export function CoastalPresentationScene() {
  const hostRef = useRef<HTMLDivElement>(null);
  const pausedRef = useRef(false);
  const animationControlRef = useRef<((play: boolean) => void) | null>(null);
  const reduceMotion = useReducedMotion();
  const [paused, setPaused] = useState(false);
  const [fallback, setFallback] = useState(false);
  const { t } = useReporterLocale();

  useEffect(() => {
    pausedRef.current = paused;
    animationControlRef.current?.(!paused);
  }, [paused]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let disposed = false;
    let frame = 0;
    let renderer: import("three").WebGLRenderer | null = null;
    let activeScene: import("three").Scene | null = null;
    let observer: ResizeObserver | null = null;
    let mediaQuery: MediaQueryList | null = null;
    let motionPreferenceListener: (() => void) | null = null;
    let resizeFallbackListener: (() => void) | null = null;

    void import("three")
      .then((THREE) => {
        if (disposed || !host.isConnected) return;

        try {
          const style = getComputedStyle(host);
          const themeColor = (name: string, fallbackColor: string) =>
            style.getPropertyValue(name).trim() || fallbackColor;
          const color = {
            water: themeColor("--color-water", "#238093"),
            waterLight: themeColor("--color-water-light", "#69b5b5"),
            land: themeColor("--color-land", "#c4d7a5"),
            coast: themeColor("--color-coast", "#e8c98c"),
            brand: themeColor("--color-brand", "#176943"),
            deep: themeColor("--color-ocean-deep", "#073d2e"),
            surface: themeColor("--color-surface", "#fffdf7"),
          };
          const scene = new THREE.Scene();
          activeScene = scene;
          scene.background = new THREE.Color(color.surface);
          const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 60);
          camera.position.set(0, 7.4, 11.7);
          camera.lookAt(0, 0, -0.25);

          renderer = new THREE.WebGLRenderer({
            alpha: false,
            antialias: true,
            powerPreference: "low-power",
          });
          renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.4));
          renderer.outputColorSpace = THREE.SRGBColorSpace;
          renderer.domElement.setAttribute("aria-hidden", "true");
          renderer.domElement.tabIndex = -1;
          renderer.domElement.style.display = "block";
          renderer.domElement.style.height = "100%";
          renderer.domElement.style.width = "100%";
          host.appendChild(renderer.domElement);

          scene.add(new THREE.HemisphereLight(0xf7fbf1, 0x527469, 2.1));
          const sun = new THREE.DirectionalLight(0xfff5d8, 2.3);
          sun.position.set(-4, 9, 5);
          scene.add(sun);

          const water = new THREE.Mesh(
            new THREE.PlaneGeometry(28, 24),
            new THREE.MeshStandardMaterial({
              color: color.water,
              roughness: 0.63,
              metalness: 0.04,
            }),
          );
          water.rotation.x = -Math.PI / 2;
          water.position.y = -0.16;
          scene.add(water);

          const shoreline = (x: number) => 0.35 + Math.sin(x * 0.48) * 0.38;
          const landShape = new THREE.Shape();
          landShape.moveTo(-12, 9);
          landShape.lineTo(12, 9);
          landShape.lineTo(12, -shoreline(12));
          for (let x = 11.5; x >= -12; x -= 0.5) {
            landShape.lineTo(x, -shoreline(x));
          }
          landShape.closePath();
          const land = new THREE.Mesh(
            new THREE.ShapeGeometry(landShape),
            new THREE.MeshStandardMaterial({
              color: color.land,
              roughness: 0.9,
              side: THREE.DoubleSide,
            }),
          );
          land.rotation.x = -Math.PI / 2;
          land.position.y = -0.13;
          scene.add(land);

          const shorePoints: import("three").Vector3[] = [];
          for (let x = -12; x <= 12; x += 0.5) {
            shorePoints.push(new THREE.Vector3(x, -0.035, shoreline(x)));
          }
          const shore = new THREE.Mesh(
            new THREE.TubeGeometry(
              new THREE.CatmullRomCurve3(shorePoints),
              96,
              0.065,
              6,
              false,
            ),
            new THREE.MeshStandardMaterial({
              color: color.coast,
              roughness: 0.8,
            }),
          );
          scene.add(shore);

          for (let line = 0; line < 4; line += 1) {
            const z = 1.8 + line * 1.45;
            const points: import("three").Vector3[] = [];
            for (let x = -12; x <= 12; x += 0.5) {
              points.push(
                new THREE.Vector3(
                  x,
                  -0.115,
                  z + Math.sin(x * 0.34 + line) * 0.18,
                ),
              );
            }
            scene.add(
              new THREE.Mesh(
                new THREE.TubeGeometry(
                  new THREE.CatmullRomCurve3(points),
                  72,
                  0.018,
                  5,
                  false,
                ),
                new THREE.MeshStandardMaterial({
                  color: color.waterLight,
                  transparent: true,
                  opacity: 0.45,
                  roughness: 0.65,
                }),
              ),
            );
          }

          const boat = new THREE.Group();
          const hull = new THREE.Mesh(
            new THREE.BoxGeometry(1.25, 0.15, 0.48),
            new THREE.MeshStandardMaterial({
              color: color.deep,
              roughness: 0.6,
            }),
          );
          const cabin = new THREE.Mesh(
            new THREE.BoxGeometry(0.42, 0.34, 0.34),
            new THREE.MeshStandardMaterial({
              color: color.surface,
              roughness: 0.8,
            }),
          );
          cabin.position.set(-0.08, 0.22, 0);
          const mast = new THREE.Mesh(
            new THREE.CylinderGeometry(0.025, 0.035, 0.72, 6),
            new THREE.MeshStandardMaterial({
              color: color.brand,
              roughness: 0.7,
            }),
          );
          mast.position.set(0.43, 0.39, 0);
          boat.add(hull, cabin, mast);
          boat.position.set(-2.7, -0.025, 3.5);
          scene.add(boat);

          const markerMaterial = new THREE.MeshStandardMaterial({
            color: color.coast,
            roughness: 0.5,
          });
          for (const [x, z] of [
            [-6.5, 2.5],
            [4.3, 3.5],
            [7.2, 5.1],
          ]) {
            const marker = new THREE.Mesh(
              new THREE.CylinderGeometry(0.07, 0.12, 0.34, 8),
              markerMaterial,
            );
            marker.position.set(x, 0.02, z);
            scene.add(marker);
          }

          const resize = () => {
            if (!renderer || disposed) return;
            const width = Math.max(host.clientWidth, 1);
            const height = Math.max(host.clientHeight, 1);
            camera.aspect = width / height;
            camera.updateProjectionMatrix();
            renderer.setSize(width, height, false);
            renderer.render(scene, camera);
          };
          if (typeof ResizeObserver !== "undefined") {
            observer = new ResizeObserver(resize);
            observer.observe(host);
          } else {
            window.addEventListener("resize", resize);
            resizeFallbackListener = () =>
              window.removeEventListener("resize", resize);
          }
          resize();

          mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
          const clock = new THREE.Clock();
          const renderStatic = () => {
            if (!disposed && renderer) renderer.render(scene, camera);
          };
          const renderFrame = () => {
            if (disposed || !renderer) return;
            if (pausedRef.current || mediaQuery?.matches || document.hidden) {
              renderStatic();
              return;
            }
            const time = clock.getElapsedTime();
            boat.position.y = -0.025 + Math.sin(time * 0.8) * 0.035;
            boat.rotation.z = Math.sin(time * 0.55) * 0.014;
            renderer.render(scene, camera);
            frame = window.requestAnimationFrame(renderFrame);
          };
          const controlAnimation = (play: boolean) => {
            window.cancelAnimationFrame(frame);
            if (
              play &&
              !mediaQuery?.matches &&
              !pausedRef.current &&
              !document.hidden
            )
              renderFrame();
            else renderStatic();
          };
          animationControlRef.current = controlAnimation;
          const onMotionPreferenceChange = () => {
            controlAnimation(!mediaQuery?.matches && !pausedRef.current);
          };
          mediaQuery.addEventListener("change", onMotionPreferenceChange);
          document.addEventListener(
            "visibilitychange",
            onMotionPreferenceChange,
          );
          motionPreferenceListener = () => {
            mediaQuery?.removeEventListener("change", onMotionPreferenceChange);
            document.removeEventListener(
              "visibilitychange",
              onMotionPreferenceChange,
            );
          };
          controlAnimation(!pausedRef.current);
        } catch {
          if (renderer) {
            renderer.dispose();
            renderer.domElement.remove();
            renderer = null;
          }
          if (!disposed) setFallback(true);
        }
      })
      .catch(() => {
        if (renderer) {
          renderer.dispose();
          renderer.domElement.remove();
          renderer = null;
        }
        if (!disposed) setFallback(true);
      });

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frame);
      observer?.disconnect();
      motionPreferenceListener?.();
      resizeFallbackListener?.();
      animationControlRef.current = null;
      if (activeScene) {
        activeScene.traverse((object) => {
          if (!("geometry" in object)) return;
          const mesh = object as import("three").Mesh;
          mesh.geometry?.dispose();
          const materials = Array.isArray(mesh.material)
            ? mesh.material
            : [mesh.material];
          materials.forEach((material) => material.dispose());
        });
      }
      if (renderer) {
        renderer.dispose();
        renderer.domElement.remove();
      }
    };
  }, []);

  return (
    <section className="space-y-3" aria-label={t("Coastal presentation scene")}>
      <div
        ref={hostRef}
        aria-label={t(
          "Illustrative three-dimensional coastal scene, not a map or field image.",
        )}
        className="relative h-64 overflow-hidden rounded-2xl border border-border bg-[radial-gradient(ellipse_at_30%_20%,var(--color-surface),var(--color-seafoam)_74%)] sm:h-80 lg:h-[25rem]"
        role="img"
      >
        {fallback ? <StaticCoastIllustration /> : null}
        <div className="pointer-events-none absolute inset-x-0 top-0 flex justify-between p-4 sm:p-5">
          <span className="rounded-full border border-white/60 bg-surface/90 px-3 py-1 text-[0.68rem] font-bold uppercase tracking-[0.14em] text-ocean-deep shadow-sm">
            {t("Illustrative coastline · no real coordinates")}
          </span>
          <span className="rounded-full border border-white/60 bg-surface/90 px-3 py-1 text-[0.68rem] font-bold uppercase tracking-[0.14em] text-ocean-deep shadow-sm">
            {t("Synthetic preview")}
          </span>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-2xl text-xs leading-5 text-white/85">
          {reduceMotion
            ? t("Motion is paused by your system preference.")
            : t(
                "This scene is decorative and illustrative; it is not live GIS, satellite imagery, or a field measurement.",
              )}
        </p>
        {!reduceMotion ? (
          <Button
            aria-pressed={paused}
            className="text-xs"
            onClick={() => setPaused((current) => !current)}
            size="compact"
            variant="secondary"
          >
            {paused ? t("Resume scene motion") : t("Pause scene motion")}
          </Button>
        ) : null}
      </div>
      {fallback ? (
        <p className="text-xs text-white/85" role="status">
          {t("Scene rendering unavailable; static illustration shown.")}
        </p>
      ) : null}
    </section>
  );
}

function StaticCoastIllustration() {
  return (
    <svg
      aria-hidden="true"
      className="absolute inset-0 h-full w-full"
      preserveAspectRatio="xMidYMid slice"
      viewBox="0 0 900 450"
    >
      <defs>
        <linearGradient id="coast-water" x1="0" x2="0.85" y1="0" y2="1">
          <stop offset="0" stopColor="var(--color-water-light)" />
          <stop offset="1" stopColor="var(--color-water)" />
        </linearGradient>
      </defs>
      <rect fill="url(#coast-water)" height="450" width="900" />
      <path
        d="M0 0h900v155c-110 72-205 18-305 72s-174-2-266 54S135 270 0 238z"
        fill="var(--color-land)"
      />
      <path
        d="M0 238c135 32 237 99 329 43s166 0 266-54 195 0 305-72"
        fill="none"
        stroke="var(--color-coast)"
        strokeWidth="13"
      />
      <g
        fill="none"
        opacity=".55"
        stroke="var(--color-surface)"
        strokeWidth="4"
      >
        <path d="M40 310c98-34 158-34 250 0" />
        <path d="M470 350c107-34 174-34 279 0" />
        <path d="M520 286c72-24 120-24 190 0" />
      </g>
    </svg>
  );
}
