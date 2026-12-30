'use client';

import React, { useEffect, useRef } from 'react';

export default function LoomCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let width = (canvas.width = canvas.parentElement?.clientWidth || window.innerWidth);
    let height = (canvas.height = canvas.parentElement?.clientHeight || 600);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = canvas.parentElement?.clientWidth || window.innerWidth;
      height = canvas.height = canvas.parentElement?.clientHeight || 600;
    };

    window.addEventListener('resize', handleResize);

    let mouseX = width / 2;
    let mouseY = height / 2;

    const handleMouseMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouseX = e.clientX - rect.left;
      mouseY = e.clientY - rect.top;
    };

    window.addEventListener('mousemove', handleMouseMove);

    // Threads definition
    const threadCount = 36;
    let tick = 0;

    const render = () => {
      tick += 0.012;
      ctx.clearRect(0, 0, width, height);

      // Subtle gradient background
      ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
      ctx.fillRect(0, 0, width, height);

      // Vertical warp threads
      for (let i = 0; i <= threadCount; i++) {
        const x = (width / threadCount) * i;
        const wave = Math.sin(tick + i * 0.25) * 12;
        const distToMouse = Math.abs(x - mouseX);
        const mouseEffect = Math.max(0, 1 - distToMouse / 200) * 18;

        ctx.beginPath();
        ctx.strokeStyle = i % 4 === 0 ? 'rgba(255, 255, 255, 0.16)' : 'rgba(255, 255, 255, 0.04)';
        ctx.lineWidth = i % 8 === 0 ? 1.5 : 0.75;
        ctx.moveTo(x + wave * 0.4, 0);
        ctx.quadraticCurveTo(x + wave + mouseEffect, height / 2, x + wave * 0.4, height);
        ctx.stroke();
      }

      // Horizontal weft threads
      const weftCount = 20;
      for (let j = 0; j <= weftCount; j++) {
        const y = (height / weftCount) * j;
        const wave = Math.cos(tick + j * 0.3) * 10;
        const distToMouse = Math.abs(y - mouseY);
        const mouseEffect = Math.max(0, 1 - distToMouse / 150) * 12;

        ctx.beginPath();
        ctx.strokeStyle = j % 3 === 0 ? 'rgba(255, 255, 255, 0.14)' : 'rgba(255, 255, 255, 0.03)';
        ctx.lineWidth = 0.75;
        ctx.moveTo(0, y + wave * 0.3);
        ctx.quadraticCurveTo(width / 2, y + wave + mouseEffect, width, y + wave * 0.3);
        ctx.stroke();
      }

      // Golden shuttle pulse traveling across the loom
      const shuttleX = ((Math.sin(tick * 0.6) + 1) / 2) * width;
      const shuttleY = ((Math.cos(tick * 0.4) + 1) / 2) * (height * 0.7) + height * 0.15;

      const grad = ctx.createRadialGradient(shuttleX, shuttleY, 0, shuttleX, shuttleY, 80);
      grad.addColorStop(0, 'rgba(255, 255, 255, 0.3)');
      grad.addColorStop(0.5, 'rgba(212, 175, 55, 0.1)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(shuttleX, shuttleY, 80, 0, Math.PI * 2);
      ctx.fill();

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('mousemove', handleMouseMove);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 pointer-events-none opacity-80 z-0"
      aria-hidden="true"
    />
  );
}

