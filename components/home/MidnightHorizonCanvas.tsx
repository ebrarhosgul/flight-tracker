'use client';

import { useEffect, useRef } from 'react';

interface Star {
  x: number;
  y: number;
  r: number;
  alpha: number;
  phase: number;
  speed: number;
}

export default function MidnightHorizonCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = 0;
    let stars: Star[] = [];

    const seedStars = (w: number, h: number) => {
      const count = Math.min(180, Math.floor((w * h) / 9500));
      stars = [];
      let s = 48151623;
      const rand = () => {
        s = (s * 1664525 + 1013904223) % 4294967296;
        return s / 4294967296;
      };
      for (let i = 0; i < count; i++) {
        const yBias = Math.pow(rand(), 1.65);
        stars.push({
          x: rand() * w,
          y: yBias * h * 0.62,
          r: 0.55 + rand() * 1.25,
          alpha: 0.2 + rand() * 0.65,
          phase: rand() * Math.PI * 2,
          speed: 0.35 + rand() * 0.9,
        });
      }
    };

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth || window.innerWidth;
      height = canvas.clientHeight || window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seedStars(width, height);
    };

    const drawCloudDeck = (
      baseY: number,
      amp: number,
      time: number,
      speed: number,
      fillTop: string,
      fillBottom: string,
      rimAlpha: number,
      phaseOffset: number
    ) => {
      ctx.beginPath();
      const step = 28;
      for (let x = -step; x <= width + step; x += step) {
        const nx = x / Math.max(width, 900);
        const curve = Math.pow(nx - 0.5, 2) * (height * 0.14);
        const wave1 = Math.sin(nx * 5.2 + time * speed + phaseOffset) * amp;
        const wave2 = Math.sin(nx * 11.7 - time * speed * 0.6 + phaseOffset * 2.1) * (amp * 0.42);
        const wave3 = Math.cos(nx * 23.0 + time * speed * 0.35 + phaseOffset * 0.7) * (amp * 0.18);
        const y = baseY + curve + wave1 + wave2 + wave3;
        if (x === -step) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.lineTo(width + step, height + 20);
      ctx.lineTo(-step, height + 20);
      ctx.closePath();

      const grad = ctx.createLinearGradient(0, baseY - amp * 2, 0, height);
      grad.addColorStop(0, fillTop);
      grad.addColorStop(0.28, fillBottom);
      grad.addColorStop(1, '#040a13');
      ctx.fillStyle = grad;
      ctx.fill();

      if (rimAlpha > 0) {
        ctx.save();
        ctx.beginPath();
        for (let x = -step; x <= width + step; x += step) {
          const nx = x / Math.max(width, 900);
          const curve = Math.pow(nx - 0.5, 2) * (height * 0.14);
          const wave1 = Math.sin(nx * 5.2 + time * speed + phaseOffset) * amp;
          const wave2 =
            Math.sin(nx * 11.7 - time * speed * 0.6 + phaseOffset * 2.1) * (amp * 0.42);
          const wave3 =
            Math.cos(nx * 23.0 + time * speed * 0.35 + phaseOffset * 0.7) * (amp * 0.18);
          const y = baseY + curve + wave1 + wave2 + wave3;
          if (x === -step) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        const rimGrad = ctx.createLinearGradient(0, 0, width, 0);
        rimGrad.addColorStop(0, 'rgba(244, 195, 142, 0)');
        rimGrad.addColorStop(0.25, `rgba(244, 195, 142, ${rimAlpha * 0.5})`);
        rimGrad.addColorStop(0.5, `rgba(255, 224, 178, ${rimAlpha})`);
        rimGrad.addColorStop(0.75, `rgba(244, 195, 142, ${rimAlpha * 0.5})`);
        rimGrad.addColorStop(1, 'rgba(244, 195, 142, 0)');
        ctx.strokeStyle = rimGrad;
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.restore();
      }
    };

    const draw = (ms: number) => {
      const t = ms * 0.001;
      const horizonY = height * 0.66;

      // Sky gradient: deep astronomical twilight fading to warm amber horizon
      const sky = ctx.createLinearGradient(0, 0, 0, horizonY + height * 0.12);
      sky.addColorStop(0, '#040b16');
      sky.addColorStop(0.28, '#08182b');
      sky.addColorStop(0.55, '#102c4a');
      sky.addColorStop(0.76, '#27435d');
      sky.addColorStop(0.89, '#8b5d47');
      sky.addColorStop(0.96, '#d99862');
      sky.addColorStop(1, '#f4c38e');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, width, height);

      // Luminous curved atmospheric glow centered along the horizon
      const glowRadius = Math.max(width, height) * 0.62;
      const glow = ctx.createRadialGradient(
        width * 0.5,
        horizonY + height * 0.04,
        width * 0.02,
        width * 0.5,
        horizonY + height * 0.08,
        glowRadius
      );
      glow.addColorStop(0, 'rgba(255, 220, 172, 0.42)');
      glow.addColorStop(0.24, 'rgba(232, 168, 107, 0.22)');
      glow.addColorStop(0.55, 'rgba(56, 98, 138, 0.1)');
      glow.addColorStop(1, 'rgba(4, 11, 22, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, height);

      // High-altitude stars fading gently near the horizon haze
      for (let i = 0; i < stars.length; i++) {
        const star = stars[i];
        const heightFade = Math.max(0, 1 - star.y / (horizonY * 0.88));
        const twinkle = reducedMotion
          ? 1
          : 0.72 + 0.28 * Math.sin(t * star.speed + star.phase);
        const a = star.alpha * heightFade * twinkle;
        if (a <= 0.02) continue;

        ctx.beginPath();
        ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(240, 244, 255, ${a.toFixed(3)})`;
        ctx.fill();
      }

      // Soft curved Earth limb band
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(
        width * 0.5,
        horizonY + height * 1.15,
        width * 1.08,
        height * 1.18,
        0,
        Math.PI * 1.12,
        Math.PI * 1.88
      );
      ctx.strokeStyle = 'rgba(255, 224, 180, 0.34)';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.restore();

      // Distant sunlit haze cloud layer
      drawCloudDeck(
        horizonY - height * 0.01,
        18,
        t,
        0.04,
        'rgba(198, 142, 98, 0.48)',
        'rgba(32, 48, 68, 0.94)',
        0.48,
        0.4
      );

      // Mid-altitude layered stratus clouds
      drawCloudDeck(
        horizonY + height * 0.055,
        24,
        t,
        0.075,
        'rgba(48, 66, 88, 0.95)',
        'rgba(15, 26, 40, 0.98)',
        0.22,
        2.1
      );

      // Deep foreground night cloud bank for crisp route-strip contrast
      drawCloudDeck(
        horizonY + height * 0.145,
        20,
        t,
        0.11,
        'rgba(18, 30, 46, 0.98)',
        'rgba(6, 13, 24, 1)',
        0.08,
        4.6
      );

      if (!reducedMotion && !document.hidden) {
        rafId = window.requestAnimationFrame(draw);
      }
    };

    const handleVisibility = () => {
      if (!document.hidden && !reducedMotion) {
        window.cancelAnimationFrame(rafId);
        rafId = window.requestAnimationFrame(draw);
      }
    };

    resize();
    draw(0);

    window.addEventListener('resize', resize, { passive: true });
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="horizon-canvas"
      aria-hidden="true"
    />
  );
}
