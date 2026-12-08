import React, { useEffect, useRef } from 'react';
import { SeasonId } from '../types';

interface Props {
  season: SeasonId;
  enabled: boolean;
}

interface Particle {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  angle: number;
  spin: number;
  alpha: number;
}

export const SeasonalCanvas: React.FC<Props> = ({ season, enabled }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (!enabled) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }

    let animId = 0;
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const count = Math.min(34, Math.max(18, Math.floor(window.innerWidth / 42)));
    const particles: Particle[] = Array.from({ length: count }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: 3 + Math.random() * 5.2,
      vx: (Math.random() - 0.5) * 0.7,
      vy: 0.35 + Math.random() * 1.0,
      angle: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.035,
      alpha: 0.25 + Math.random() * 0.45,
    }));

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (const p of particles) {
        if (season === 'summer') {
          p.y -= p.vy * 0.55;
          p.x += Math.sin(p.angle) * 0.55;
          p.angle += 0.025;
          if (p.y < -12) {
            p.y = canvas.height + 12;
            p.x = Math.random() * canvas.width;
          }
        } else {
          p.y += p.vy;
          p.x += p.vx + Math.sin(p.angle) * 0.4;
          p.angle += p.spin;
          if (p.y > canvas.height + 14) {
            p.y = -14;
            p.x = Math.random() * canvas.width;
          }
          if (p.x > canvas.width + 14) p.x = -14;
          if (p.x < -14) p.x = canvas.width + 14;
        }

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        ctx.globalAlpha = p.alpha;

        if (season === 'spring') {
          ctx.fillStyle = '#F472B6';
          ctx.beginPath();
          ctx.ellipse(0, 0, p.r * 1.15, p.r * 0.58, 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (season === 'summer') {
          const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, p.r * 1.5);
          glow.addColorStop(0, 'rgba(103, 232, 249, 0.95)');
          glow.addColorStop(1, 'rgba(103, 232, 249, 0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(0, 0, p.r * 1.5, 0, Math.PI * 2);
          ctx.fill();
        } else if (season === 'autumn') {
          ctx.fillStyle = p.r > 5.5 ? '#EA580C' : '#F59E0B';
          ctx.beginPath();
          ctx.moveTo(0, -p.r);
          ctx.quadraticCurveTo(p.r * 1.2, 0, 0, p.r * 1.1);
          ctx.quadraticCurveTo(-p.r * 1.2, 0, 0, -p.r);
          ctx.fill();
        } else {
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(0, 0, p.r * 0.55, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      animId = requestAnimationFrame(draw);
    };

    animId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, [season, enabled]);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 w-full h-full pointer-events-none z-0"
      aria-hidden="true"
    />
  );
};
