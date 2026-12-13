import { useEffect, useRef, useState } from 'react';
import { useSiteTheme } from '../../theme/SiteThemeContext';

interface Particle {
  x: number;
  y: number;
  size: number;
  speedY: number;
  speedX: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
  angle: number;
  spin: number;
  opacity: number;
  kind: 'snow-dot' | 'snowflake' | 'mai' | 'dao' | 'spark';
}

interface FireworkSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

function traceCrystalArms(ctx: CanvasRenderingContext2D, size: number) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    ctx.rotate(Math.PI / 3);
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -size);
    ctx.moveTo(0, -size * 0.42);
    ctx.lineTo(-size * 0.24, -size * 0.6);
    ctx.moveTo(0, -size * 0.42);
    ctx.lineTo(size * 0.24, -size * 0.6);
    ctx.moveTo(0, -size * 0.72);
    ctx.lineTo(-size * 0.16, -size * 0.86);
    ctx.moveTo(0, -size * 0.72);
    ctx.lineTo(size * 0.16, -size * 0.86);
  }
}

function drawCrystalSnowflake(
  ctx: CanvasRenderingContext2D,
  size: number,
  opacity: number,
) {
  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  traceCrystalArms(ctx, size);

  // Icy-blue halo keeps crystals visible across both the dark sidebar and light content cards.
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.58)';
  ctx.lineWidth = 1.3;
  ctx.stroke();

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 0.75;
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, 0, 0.65, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawBlossom(
  ctx: CanvasRenderingContext2D,
  size: number,
  opacity: number,
  variant: 'mai' | 'dao',
) {
  ctx.save();
  ctx.globalAlpha = opacity;
  const petalFill = variant === 'mai' ? '#facc15' : '#f472b6';
  const petalEdge = variant === 'mai' ? '#fef08a' : '#fbcfe8';
  const petalStroke =
    variant === 'mai' ? 'rgba(217, 119, 6, 0.35)' : 'rgba(219, 39, 119, 0.28)';

  for (let i = 0; i < 5; i++) {
    ctx.rotate((Math.PI * 2) / 5);
    const grad = ctx.createRadialGradient(0, -size * 0.55, 0.5, 0, -size * 0.55, size * 0.45);
    grad.addColorStop(0, petalEdge);
    grad.addColorStop(1, petalFill);
    ctx.fillStyle = grad;
    ctx.strokeStyle = petalStroke;
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.ellipse(0, -size * 0.58, size * 0.34, size * 0.46, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.fillStyle = variant === 'mai' ? '#b45309' : '#fde047';
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(1.4, size * 0.2), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function getZoneCount(width: number): number {
  return Math.max(4, Math.round(width / 200));
}

function createParticle(
  width: number,
  height: number,
  preset: 'noel' | 'tet',
  randomY: boolean,
  slotIndex: number,
  totalCount: number,
): Particle {
  const zoneCount = getZoneCount(width);
  const zone = slotIndex % zoneCount;
  const rankInZone = Math.floor(slotIndex / zoneCount);
  const itemsInZone = Math.max(1, Math.ceil((totalCount - zone) / zoneCount));
  const zoneWidth = width / zoneCount;

  let kind: Particle['kind'];
  if (preset === 'noel') {
    kind = slotIndex % 13 === 0 ? 'snowflake' : 'snow-dot';
  } else {
    const mod = rankInZone % 5;
    kind = mod === 0 || mod === 2 ? 'mai' : mod === 1 || mod === 3 ? 'dao' : 'spark';
  }

  const isCrystal = kind === 'snowflake';
  const isBlossom = kind === 'mai' || kind === 'dao';

  return {
    x: (zone + Math.random()) * zoneWidth,
    y: randomY
      ? ((rankInZone + Math.random()) / itemsInZone) * height
      : -24 - Math.random() * 44,
    size: isCrystal
      ? 2.5 + Math.random() * 1.8
      : isBlossom
        ? 5.5 + Math.random() * 5
        : kind === 'spark'
          ? 1.6 + Math.random() * 2.2
          : 0.65 + Math.random() * 1.15,
    speedY: isCrystal
      ? 0.55 + Math.random() * 0.75
      : isBlossom
        ? 0.65 + Math.random() * 0.85
        : 0.45 + Math.random() * 0.9,
    speedX: (Math.random() - 0.5) * 0.28,
    swayAmp: 0.35 + Math.random() * 0.85,
    swayFreq: 0.008 + Math.random() * 0.014,
    phase: Math.random() * Math.PI * 2,
    angle: Math.random() * Math.PI * 2,
    spin: (Math.random() - 0.5) * 0.025,
    opacity: isCrystal
      ? 0.65 + Math.random() * 0.3
      : isBlossom
        ? 0.68 + Math.random() * 0.28
        : 0.55 + Math.random() * 0.4,
    kind,
  };
}

export function SeasonalEffectsOverlay({ showGarland = true }: { showGarland?: boolean } = {}) {
  const { effectivePreset, effectiveAnimation } = useSiteTheme();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [mounted, setMounted] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    setMounted(true);
    const media = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!media) return;
    setReducedMotion(media.matches);
    const onChange = (event: MediaQueryListEvent) => {
      setReducedMotion(event.matches);
    };
    media.addEventListener?.('change', onChange);
    return () => {
      media.removeEventListener?.('change', onChange);
    };
  }, []);

  useEffect(() => {
    if (!mounted || reducedMotion) return;
    if (effectivePreset === 'default' || effectiveAnimation === 'off') return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = canvas.clientWidth || window.innerWidth || 1280;
    let height = canvas.clientHeight || window.innerHeight || 720;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const applyCanvasSize = () => {
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    applyCanvasSize();

    const density =
      effectiveAnimation === 'light'
        ? Math.min(48, Math.max(14, Math.round(width / 36)))
        : Math.min(96, Math.max(24, Math.round(width / 18)));
    const particleCount = () => {
      if (effectivePreset !== 'noel') return density;
      const light = effectiveAnimation === 'light';
      return Math.min(light ? 100 : 220, Math.max(light ? 25 : 48,
        Math.round(width * height / (light ? 16000 : 8000))));
    };
    const particles: Particle[] = [];
    const populate = () => {
      const total = particleCount();
      particles.length = 0;
      for (let i = 0; i < total; i++) {
        particles.push(createParticle(width, height, effectivePreset, true, i, total));
      }
    };
    populate();

    const onResize = () => {
      const nextWidth = canvas.clientWidth || window.innerWidth || 1280;
      const nextHeight = canvas.clientHeight || window.innerHeight || 720;
      const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
      if (width > 0 && nextWidth !== width) {
        const scaleX = nextWidth / width;
        for (const p of particles) {
          p.x *= scaleX;
        }
      }
      width = nextWidth;
      height = nextHeight;
      dpr = nextDpr;
      if (particleCount() !== particles.length) populate();
      applyCanvasSize();
    };

    window.addEventListener('resize', onResize, { passive: true });
    const fireworkSparks: FireworkSpark[] = [];
    let tick = 0;
    let rafId = 0;
    let lastFireworkTick = 0;

    const spawnFirework = () => {
      const cx = width * (0.14 + Math.random() * 0.72);
      const cy = height * (0.12 + Math.random() * 0.24);
      const palette = ['#facc15', '#fb7185', '#fde047', '#f97316'];
      const color = palette[Math.floor(Math.random() * palette.length)];
      const count = 14;
      for (let i = 0; i < count; i++) {
        const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.2;
        const speed = 1.1 + Math.random() * 1.8;
        fireworkSparks.push({
          x: cx,
          y: cy,
          vx: Math.cos(a) * speed,
          vy: Math.sin(a) * speed,
          life: 0,
          maxLife: 42 + Math.random() * 20,
          color,
          size: 1.6 + Math.random() * 1.4,
        });
      }
    };

    const frame = () => {
      if (document.hidden) {
        rafId = window.requestAnimationFrame(frame);
        return;
      }

      tick += 1;
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.y += p.speedY;
        p.x += p.speedX + Math.sin(tick * p.swayFreq + p.phase) * p.swayAmp;
        p.angle += p.spin;

        if (p.y > height + 28 || p.x < -36 || p.x > width + 36) {
          particles[i] = createParticle(
            width,
            height,
            effectivePreset,
            false,
            i,
            particles.length,
          );
          continue;
        }

        ctx.save();
        ctx.translate(p.x, p.y);
        if (p.kind === 'snowflake') {
          ctx.rotate(p.angle);
          drawCrystalSnowflake(ctx, p.size, p.opacity);
        } else if (p.kind === 'snow-dot') {
          ctx.globalAlpha = p.opacity;
          ctx.fillStyle = '#f1faff';
          ctx.beginPath();
          ctx.arc(0, 0, p.size, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.kind === 'mai' || p.kind === 'dao') {
          ctx.rotate(p.angle);
          drawBlossom(ctx, p.size, p.opacity, p.kind);
        } else {
          ctx.globalAlpha = p.opacity * (0.5 + 0.5 * Math.sin(tick * 0.08 + p.phase));
          ctx.fillStyle = '#facc15';
          ctx.beginPath();
          ctx.arc(0, 0, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      if (effectivePreset === 'tet' && effectiveAnimation === 'rich') {
        if (tick - lastFireworkTick > 165) {
          lastFireworkTick = tick;
          spawnFirework();
        }
        for (let i = fireworkSparks.length - 1; i >= 0; i--) {
          const s = fireworkSparks[i];
          s.life += 1;
          s.x += s.vx;
          s.y += s.vy;
          s.vy += 0.024;
          s.vx *= 0.985;
          if (s.life >= s.maxLife) {
            fireworkSparks.splice(i, 1);
            continue;
          }
          const alpha = (1 - s.life / s.maxLife) * 0.65;
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.fillStyle = s.color;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
    };
  }, [mounted, reducedMotion, effectivePreset, effectiveAnimation]);

  if (!mounted || effectivePreset === 'default' || effectiveAnimation === 'off') {
    return null;
  }

  return (
    <>
      {!reducedMotion && (
        <canvas
          ref={canvasRef}
          className="hl-seasonal-canvas"
          aria-hidden="true"
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100vw',
            height: '100vh',
            pointerEvents: 'none',
            zIndex: 120,
          }}
        />
      )}
      {showGarland && effectivePreset === 'noel' && (
        <div className="hl-noel-garland" aria-hidden="true">
          {Array.from({ length: 18 }, (_, idx) => (
            <span
              key={idx}
              className={`hl-garland-bulb b-${idx % 4}`}
              style={{ animationDelay: `${(idx % 5) * 0.35}s` }}
            />
          ))}
        </div>
      )}
    </>
  );
}
