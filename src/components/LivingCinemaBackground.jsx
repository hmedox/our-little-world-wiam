import React, { useEffect, useRef } from 'react';

export default function LivingCinemaBackground({ mode = 'digital' }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animId;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const mouse = { x: width * 0.5, y: height * 0.45, targetX: width * 0.5, targetY: height * 0.45 };
    let scrollY = window.scrollY || 0;

    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    const handleMouseMove = (e) => {
      mouse.targetX = e.clientX;
      mouse.targetY = e.clientY;
    };

    const handleScroll = () => {
      scrollY = window.scrollY || 0;
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    window.addEventListener('scroll', handleScroll, { passive: true });

    // Particules lumineuses subtiles
    const particles = Array.from({ length: 58 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 1 + Math.random() * 1.8,
      vx: (Math.random() - 0.5) * 0.25,
      vy: (Math.random() - 0.5) * 0.25,
      phase: Math.random() * Math.PI * 2,
    }));

    let t = 0;

    const render = () => {
      t += mode === 'digital' ? 0.014 : 0.006;
      mouse.x += (mouse.targetX - mouse.x) * 0.05;
      mouse.y += (mouse.targetY - mouse.y) * 0.05;

      // Dégradé profond romantique
      const bgGrad = ctx.createRadialGradient(
        mouse.x,
        mouse.y,
        40,
        width * 0.5,
        height * 0.5,
        Math.max(width, height) * 0.9
      );
      bgGrad.addColorStop(0, mode === 'digital' ? '#240b18' : '#1b0912');
      bgGrad.addColorStop(0.55, '#13060e');
      bgGrad.addColorStop(1, '#090308');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      const intensity = mode === 'digital' ? 1 : 0.45;

      // 1. Grille numérique pointillée à faible contraste
      const spacing = 46;
      const offsetX = (mouse.x - width * 0.5) * 0.02;
      const offsetY = ((mouse.y - height * 0.5) * 0.02 - scrollY * 0.08) % spacing;

      ctx.fillStyle = `rgba(253, 164, 182, ${0.07 * intensity})`;
      for (let gx = offsetX % spacing; gx < width; gx += spacing) {
        for (let gy = offsetY; gy < height; gy += spacing) {
          ctx.beginPath();
          ctx.arc(gx, gy, 0.9, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 2. Anneaux orbitaux reliant Casablanca & Lyon
      const cx = width * 0.5 + (mouse.x - width * 0.5) * 0.03;
      const cy = height * 0.46 + (mouse.y - height * 0.5) * 0.03;
      const baseRadius = Math.min(width, height) * 0.34;

      for (let i = 0; i < 3; i++) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(t * (0.15 + i * 0.08) * (i % 2 === 0 ? 1 : -1));
        ctx.strokeStyle = `rgba(244, 63, 103, ${(0.11 - i * 0.025) * intensity})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(0, 0, baseRadius + i * 52, (baseRadius + i * 52) * 0.52, 0.25 * i, 0, Math.PI * 2);
        ctx.stroke();

        // Point lumineux orbital
        const orbAngle = t * (0.7 - i * 0.15) + i * 2;
        const ox = Math.cos(orbAngle) * (baseRadius + i * 52);
        const oy = Math.sin(orbAngle) * (baseRadius + i * 52) * 0.52;
        ctx.fillStyle = `rgba(251, 191, 36, ${0.45 * intensity})`;
        ctx.beginPath();
        ctx.arc(ox, oy, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 3. Ondes harmoniques (battement de cœur digital)
      for (let w = 0; w < 2; w++) {
        ctx.beginPath();
        ctx.strokeStyle =
          w === 0
            ? `rgba(244, 63, 103, ${0.14 * intensity})`
            : `rgba(232, 121, 249, ${0.09 * intensity})`;
        ctx.lineWidth = 1.25;

        const baseY = height * (0.52 + w * 0.14);
        for (let x = 0; x <= width; x += 12) {
          const distMouse = Math.abs(x - mouse.x);
          const boost = Math.max(0, 1 - distMouse / 260) * 18;
          const y =
            baseY +
            Math.sin(x * 0.008 + t * 1.6 + w) * (14 + boost) +
            Math.cos(x * 0.02 - t * 2.1) * 6;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      // 4. Particules flottantes
      particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0) p.x = width;
        if (p.x > width) p.x = 0;
        if (p.y < 0) p.y = height;
        if (p.y > height) p.y = 0;

        const alpha = (0.2 + 0.25 * Math.sin(t * 2 + p.phase)) * intensity;
        ctx.fillStyle = `rgba(253, 164, 182, ${alpha})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      });

      animId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('scroll', handleScroll);
    };
  }, [mode]);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 z-0 pointer-events-none select-none"
    />
  );
}
