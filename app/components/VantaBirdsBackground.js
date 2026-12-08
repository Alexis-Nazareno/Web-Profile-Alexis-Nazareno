"use client";

import { useEffect, useRef } from "react";

const getThemeOptions = () => {
  const isDark = document.documentElement.classList.contains("dark");

  return {
    backgroundColor: isDark ? 0x07192f : 0xf7faf9,
    backgroundAlpha: 0,
    color1: isDark ? 0x23a98c : 0x078a76,
    color2: isDark ? 0x5be0bf : 0xff6978,
    colorMode: isDark ? "varianceGradient" : "variance",
  };
};

function updateBirdColors(effect) {
  const gradient = effect.options.colorMode.includes("Gradient");
  const geometry = effect.scene?.children.find((child) =>
    child.geometry?.getAttribute("birdColor"),
  )?.geometry;

  if (geometry) {
    const colors = geometry.getAttribute("birdColor");
    const birdCount = colors.count / 9;
    let previousBird = -1;
    let birdColor;

    for (let vertex = 0; vertex < colors.count; vertex += 1) {
      const bird = Math.floor(vertex / 9);
      if (gradient || bird !== previousBird) {
        birdColor = effect.getNewCol(bird / birdCount);
        previousBird = bird;
      }
      colors.setXYZ(vertex, birdColor.r, birdColor.g, birdColor.b);
    }

    colors.needsUpdate = true;
    return;
  }

  const birds = effect.birds || [];
  birds.forEach((bird, index) => {
    const colors = bird.geometry?.getAttribute("color");
    if (!colors) return;
    const color = gradient ? null : effect.getNewCol(index / birds.length);

    for (let vertex = 0; vertex < colors.count; vertex += 1) {
      const vertexColor = color || effect.getNewCol(vertex / colors.count);
      colors.setXYZ(vertex, vertexColor.r, vertexColor.g, vertexColor.b);
    }
    colors.needsUpdate = true;
  });
}

function supportsBirds() {
  const canvas = document.createElement("canvas");
  const webgl2 = canvas.getContext("webgl2");
  const gl = webgl2 || canvas.getContext("webgl");
  if (!gl) return false;

  const supported =
    (!!webgl2 || !!gl.getExtension("OES_texture_float")) &&
    gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS) > 0;
  gl.getExtension("WEBGL_lose_context")?.loseContext();
  return supported;
}

export default function VantaBirdsBackground({ fullViewport = false }) {
  const backgroundRef = useRef(null);

  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const desktopViewport = fullViewport
      ? window.matchMedia("(min-width: 768px)")
      : null;
    let effect;
    let revealTimer;
    let isDisposed = false;
    let isInitializing = false;
    let generation = 0;

    const canAnimate = () =>
      !reducedMotion.matches && (!desktopViewport || desktopViewport.matches);

    const destroyEffect = () => {
      if (!effect) return;
      const renderer = effect.renderer;
      if (renderer?.domElement?.parentNode !== effect.el) {
        effect.renderer = null;
      }
      effect.destroy();
      renderer?.dispose();
      effect = null;
    };

    const stopBackground = () => {
      generation += 1;
      isInitializing = false;
      window.clearTimeout(revealTimer);
      revealTimer = undefined;
      destroyEffect();
      if (backgroundRef.current) backgroundRef.current.style.opacity = "";
    };

    const initializeBackground = async () => {
      if (!canAnimate() || effect || isInitializing || isDisposed) return;
      const currentGeneration = ++generation;
      isInitializing = true;

      try {
        if (!supportsBirds()) {
          console.warn("Vanta BIRDS background unavailable: required WebGL features are not supported.");
          return;
        }

        const THREE = await import("three");
        const previousThree = window.THREE;
        window.THREE = THREE;

        let birdsModule;
        try {
          birdsModule = await import("vanta/dist/vanta.birds.min");
        } finally {
          if (previousThree === undefined) {
            delete window.THREE;
          } else {
            window.THREE = previousThree;
          }
        }

        if (
          isDisposed ||
          !canAnimate() ||
          generation !== currentGeneration ||
          !backgroundRef.current
        ) {
          return;
        }

        backgroundRef.current.style.opacity = "0";
        backgroundRef.current.style.transition = "opacity 600ms ease";
        effect = birdsModule.default({
          el: backgroundRef.current,
          THREE,
          ...getThemeOptions(),
          mouseControls: true,
          touchControls: true,
          gyroControls: false,
          minHeight: 200,
          minWidth: 200,
          scale: 1,
          scaleMobile: 1,
          quantity: 4,
          birdSize: 0.75,
          wingSpan: 14,
          speedLimit: 3,
          separation: 48,
          alignment: 25,
          cohesion: 1,
        });

        const velocityMaterial = effect.velocityVariable?.material;
        if (!velocityMaterial || !effect.camera) {
          console.warn("Vanta BIRDS background unavailable: initialization did not complete.");
          destroyEffect();
          return;
        }
        const centerAttraction = "velocity -= normalize( dir ) * delta * 5.;";
        if (!velocityMaterial.fragmentShader.includes(centerAttraction)) {
          throw new Error("The Vanta Birds flock shader could not be adjusted.");
        }

        velocityMaterial.fragmentShader = velocityMaterial.fragmentShader
          .replace(centerAttraction, "velocity -= normalize( dir ) * delta * 2.5;");
        velocityMaterial.needsUpdate = true;
        effect.camera.position.y = -40;

        revealTimer = window.setTimeout(() => {
          if (backgroundRef.current && !isDisposed) {
            backgroundRef.current.style.opacity = "1";
          }
        }, 5000);
      } catch (error) {
        if (generation === currentGeneration) {
          destroyEffect();
          console.error("Unable to initialize the Vanta BIRDS background.", error);
        }
      } finally {
        if (generation === currentGeneration) isInitializing = false;
      }
    };

    const syncBackground = () => {
      if (canAnimate()) {
        void initializeBackground();
      } else {
        stopBackground();
      }
    };

    syncBackground();
    reducedMotion.addEventListener("change", syncBackground);
    desktopViewport?.addEventListener("change", syncBackground);

    const themeObserver = new MutationObserver(() => {
      effect?.setOptions(getThemeOptions());
      if (effect) updateBirdColors(effect);
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    return () => {
      isDisposed = true;
      stopBackground();
      themeObserver.disconnect();
      reducedMotion.removeEventListener("change", syncBackground);
      desktopViewport?.removeEventListener("change", syncBackground);
    };
  }, [fullViewport]);

  return (
    <div
      ref={backgroundRef}
      aria-hidden="true"
      className={
        fullViewport
          ? "admin-birds-backdrop pointer-events-none fixed inset-0 z-0"
          : "absolute inset-0 z-0"
      }
    />
  );
}
