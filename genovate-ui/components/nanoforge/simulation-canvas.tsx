'use client';

import { useEffect, useRef } from 'react';

const WIDTH = 600;
const HEIGHT = 300;
const STRAND_COUNT = 10;
const MAX_PROGRESS = 0.8;

interface Strand {
  x: number;
  y: number;
  progress: number;
}

export function SimulationCanvas({ attractionStrength }: { attractionStrength: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // Read inside the rAF loop so slider changes don't restart the animation.
  const attractionRef = useRef(attractionStrength);

  useEffect(() => {
    attractionRef.current = attractionStrength;
  }, [attractionStrength]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    canvas.width = WIDTH;
    canvas.height = HEIGHT;

    const strands: Strand[] = Array.from({ length: STRAND_COUNT }, () => ({
      x: Math.random() * WIDTH,
      y: Math.random() * HEIGHT,
      progress: 0,
    }));

    let frameId = 0;
    const render = () => {
      ctx.clearRect(0, 0, WIDTH, HEIGHT);
      for (const strand of strands) {
        strand.progress = Math.min(strand.progress + 0.01 * attractionRef.current, MAX_PROGRESS);
        strand.x += (WIDTH / 2 - strand.x) * strand.progress * 0.05;
        strand.y += (HEIGHT / 2 - strand.y) * strand.progress * 0.05;

        ctx.beginPath();
        ctx.arc(strand.x, strand.y, 5, 0, Math.PI * 2);
        ctx.fillStyle = 'hsl(0 0% 75%)';
        ctx.fill();
      }
      frameId = requestAnimationFrame(render);
    };

    frameId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(frameId);
  }, []);

  return (
    <div className="rounded-lg border bg-card p-4">
      <canvas ref={canvasRef} className="w-full rounded" aria-label="DNA self-assembly simulation" />
      <p className="mt-2 text-center text-xs text-muted-foreground">
        Live DNA Self-Assembly Simulation
      </p>
    </div>
  );
}
