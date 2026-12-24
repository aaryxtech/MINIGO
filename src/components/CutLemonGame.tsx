import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Play, RotateCcw, Star, Volume2, VolumeX } from 'lucide-react';
import { CutLemonScene } from './CutLemonScene';

interface Vec2 {
  x: number;
  y: number;
}

interface CutLemonGameProps {
  onExit: () => void;
  initialSoundEnabled?: boolean;
}

type ScreenMode = 'TITLE' | 'PLAYING' | 'FLY_FALLING' | 'WIN' | 'FAIL';

interface JuiceDissolve {
  verts: Vec2[];
  alpha: number;
}

interface JuiceDrop {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  value: number;
  inGlass: boolean;
  settled: boolean;
  age: number;
}

interface Fly {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  r: number;
  state: 'moving' | 'paused';
  timer: number; // Counts down to next pause or resume
  wingPhase: number;
  hit: boolean;
  falling?: boolean;
  fallVx?: number;
  fallVy?: number;
  fallSpin?: number;
  inGlass?: boolean;
}

interface SplashParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
  maxLife: number;
  color: string;
}

// Virtual reference coordinate space matching the attached 756x1344 portrait image
const VW = 756;
const VH = 1344;
const LEMON_CX = 378;
const LEMON_CY = 516;
const LEMON_R = 196;

// Two angled red-and-white candy-striped straws funneling toward the glass rim
const LEFT_STRAW = { ax: -14, ay: 874, bx: 286, by: 970, halfW: 17 };
const RIGHT_STRAW = { ax: 770, ay: 874, bx: 470, by: 970, halfW: 17 };

// Tapered clear glass sitting on the wooden countertop
const GLASS = {
  topY: 966,
  botY: 1234,
  topLeft: 266,
  topRight: 490,
  botLeft: 300,
  botRight: 456,
};

const LEVEL_BEST_KEY = 'cut_the_lemon_best_level_v1';
const REMAINING_FOR_FULL = 0.053; // Glass cannot reach 100% until <= 5.3% of fruit remains

// === Geometry helpers (Sutherland-Hodgman polygon slicing) ===
function makeCirclePolygon(cx: number, cy: number, r: number, segs = 64): Vec2[] {
  const pts: Vec2[] = [];
  for (let i = 0; i < segs; i++) {
    const a = (Math.PI * 2 * i) / segs;
    pts.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r });
  }
  return pts;
}

function signedSide(p: Vec2, a: Vec2, b: Vec2): number {
  return (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x);
}

function lineIntersect(p1: Vec2, p2: Vec2, a: Vec2, b: Vec2): Vec2 {
  const d1 = signedSide(p1, a, b);
  const d2 = signedSide(p2, a, b);
  const denom = d1 - d2;
  if (Math.abs(denom) < 1e-6) return { x: (p1.x + p2.x) * 0.5, y: (p1.y + p2.y) * 0.5 };
  const t = d1 / denom;
  return { x: p1.x + (p2.x - p1.x) * t, y: p1.y + (p2.y - p1.y) * t };
}

function clipPolygonHalfPlane(poly: Vec2[], a: Vec2, b: Vec2, keepPositive: boolean): Vec2[] {
  if (poly.length < 3) return [];
  const out: Vec2[] = [];
  const sign = keepPositive ? 1 : -1;
  for (let i = 0; i < poly.length; i++) {
    const cur = poly[i];
    const prev = poly[(i + poly.length - 1) % poly.length];
    const dc = signedSide(cur, a, b) * sign;
    const dp = signedSide(prev, a, b) * sign;
    if (dc >= 0) {
      if (dp < 0) out.push(lineIntersect(prev, cur, a, b));
      out.push(cur);
    } else if (dp >= 0) {
      out.push(lineIntersect(prev, cur, a, b));
    }
  }
  return out;
}

function polygonArea(poly: Vec2[]): number {
  if (poly.length < 3) return 0;
  let sum = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    sum += a.x * b.y - b.x * a.y;
  }
  return Math.abs(sum) * 0.5;
}

function polygonCentroid(poly: Vec2[]): Vec2 {
  if (poly.length === 0) return { x: LEMON_CX, y: LEMON_CY };
  let x = 0;
  let y = 0;
  for (const p of poly) {
    x += p.x;
    y += p.y;
  }
  return { x: x / poly.length, y: y / poly.length };
}

function pointInPolygon(p: Vec2, poly: Vec2[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x;
    const yi = poly[i].y;
    const xj = poly[j].x;
    const yj = poly[j].y;
    const intersect = yi > p.y !== yj > p.y && p.x < ((xj - xi) * (p.y - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function pointToSegmentDist(p: Vec2, a: Vec2, b: Vec2): number {
  const vx = b.x - a.x;
  const vy = b.y - a.y;
  const lenSq = vx * vx + vy * vy;
  if (lenSq < 1e-6) return Math.hypot(p.x - a.x, p.y - a.y);
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * vx + (p.y - a.y) * vy) / lenSq));
  return Math.hypot(p.x - (a.x + t * vx), p.y - (a.y + t * vy));
}

function closestPointOnSegment(px: number, py: number, ax: number, ay: number, bx: number, by: number) {
  const vx = bx - ax;
  const vy = by - ay;
  const lenSq = vx * vx + vy * vy || 1;
  const t = Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / lenSq));
  return { x: ax + t * vx, y: ay + t * vy, t };
}

function getGlassBoundsAtY(y: number) {
  const t = Math.max(0, Math.min(1, (y - GLASS.topY) / (GLASS.botY - GLASS.topY)));
  return {
    left: GLASS.topLeft + (GLASS.botLeft - GLASS.topLeft) * t + 8,
    right: GLASS.topRight + (GLASS.botRight - GLASS.topRight) * t - 8,
  };
}

function samplePointsInPolygon(poly: Vec2[], count: number): Vec2[] {
  if (poly.length < 3 || count <= 0) return [];
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of poly) {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }
  const centroid = polygonCentroid(poly);
  const pts: Vec2[] = [];
  for (let i = 0; i < count; i++) {
    let found: Vec2 | null = null;
    for (let attempt = 0; attempt < 28; attempt++) {
      const candidate = {
        x: minX + Math.random() * (maxX - minX),
        y: minY + Math.random() * (maxY - minY),
      };
      if (pointInPolygon(candidate, poly)) {
        found = candidate;
        break;
      }
    }
    pts.push(found ?? { x: centroid.x, y: centroid.y });
  }
  return pts;
}

// === Synthesized Sound Effects ===
class LemonSound {
  private ctx: AudioContext | null = null;
  enabled = true;

  private ensure() {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  playSlice() {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(980, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.14);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  playDrop(fillRatio: number) {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const base = 420 + fillRatio * 340 + (Math.random() - 0.5) * 40;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.45, now + 0.055);
    gain.gain.setValueAtTime(0.032, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  playBuzzFail() {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.linearRampToValueAtTime(115, now + 0.34);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.38);
  }

  playWin() {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.08);
      gain.gain.setValueAtTime(0.075, now + i * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.36);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.08);
      osc.stop(now + i * 0.08 + 0.38);
    });
  }
}

/** Cute smiling kawaii lemon mascot perched atop the "Cut the lemon" title */
function TitleMascot({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 90 88" className={className} aria-hidden="true">
      {/* Green leaf */}
      <path
        d="M54 20 Q72 2 84 18 Q70 30 54 20 Z"
        fill="#6DA357"
        stroke="#1C140A"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <path d="M56 18 Q68 15 76 18" stroke="#3F6B2E" strokeWidth="2.5" strokeLinecap="round" fill="none" />
      {/* Plump smiling lemon body */}
      <ellipse cx="42" cy="48" rx="34" ry="33" fill="#FDE03B" stroke="#1C140A" strokeWidth="5" />
      {/* Top shine */}
      <ellipse cx="28" cy="30" rx="8" ry="5" fill="#FFF8B8" opacity="0.8" transform="rotate(-28 28 30)" />
      {/* Eyes */}
      <circle cx="30" cy="46" r="4.8" fill="#1C140A" />
      <circle cx="54" cy="46" r="4.8" fill="#1C140A" />
      <circle cx="28.5" cy="44" r="1.6" fill="#FFFFFF" />
      <circle cx="52.5" cy="44" r="1.6" fill="#FFFFFF" />
      {/* Rosy cheeks */}
      <ellipse cx="21" cy="54" rx="5.5" ry="3.2" fill="#F7987A" opacity="0.72" />
      <ellipse cx="63" cy="54" rx="5.5" ry="3.2" fill="#F7987A" opacity="0.72" />
      {/* Sweet happy smile */}
      <path
        d="M34 54 Q42 63 50 54"
        fill="none"
        stroke="#1C140A"
        strokeWidth="4.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Exact puffy white-with-black-outline "Cut the lemon" title lockup with mascot */
function CutLemonLogo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="relative inline-flex items-center select-none">
      {/* Peeking smiling lemon mascot right above "on" */}
      <TitleMascot
        className={`pointer-events-none absolute z-0 ${
          compact
            ? '-top-[22px] right-[10px] w-[40px] min-[390px]:-top-[24px] min-[390px]:w-[44px] sm:-top-[32px] sm:right-[16px] sm:w-[56px]'
            : '-top-[42px] right-[16px] w-[72px] sm:-top-[48px] sm:right-[20px] sm:w-[82px]'
        }`}
      />
      <h1
        className={`relative z-10 font-bold leading-none tracking-[-0.01em] text-white whitespace-nowrap ${
          compact
            ? 'text-[23px] min-[390px]:text-[27px] sm:text-[40px]'
            : 'text-[44px] min-[390px]:text-[50px] sm:text-[62px]'
        }`}
        style={{
          fontFamily: "'Fredoka', system-ui, sans-serif",
          WebkitTextStroke: compact ? '5px #18130B' : '8px #18130B',
          paintOrder: 'stroke fill',
          textShadow: '0 4px 0 rgba(24, 19, 11, 0.25)',
        }}
      >
        Cut the lemon
      </h1>
    </div>
  );
}

function getLevelConfig(level: number) {
  return {
    flies: Math.min(4, 2 + Math.floor((level - 1) / 2)),
    flySpeed: 98 + Math.min(90, (level - 1) * 18),
  };
}

function loadBestLevel(): number {
  try {
    return Math.max(1, parseInt(localStorage.getItem(LEVEL_BEST_KEY) || '1', 10) || 1);
  } catch {
    return 1;
  }
}

export function CutLemonGame({
  onExit,
  initialSoundEnabled = true,
}: CutLemonGameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const soundRef = useRef<LemonSound | null>(null);
  if (!soundRef.current) {
    soundRef.current = new LemonSound();
    soundRef.current.enabled = initialSoundEnabled;
  }

  const [screen, setScreen] = useState<ScreenMode>('TITLE');
  const [level, setLevel] = useState(1);
  const [bestLevel, setBestLevel] = useState(loadBestLevel);
  const [cutsMade, setCutsMade] = useState(0);
  const [juicePct, setJuicePct] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(initialSoundEnabled);
  const [starsEarned, setStarsEarned] = useState(0);
  const [failCause, setFailCause] = useState<'hit' | 'fell'>('hit');

  const screenRef = useRef<ScreenMode>('TITLE');
  const levelRef = useRef(1);
  const bestLevelRef = useRef(bestLevel);
  const cutsMadeRef = useRef(0);
  const fillRef = useRef(0);
  const targetFillRef = useRef(0);
  const collectedJuiceRef = useRef(0);
  const remainingRatioRef = useRef(1);
  const lemonClearedRef = useRef(false);
  const contaminatedRef = useRef(false);
  const glassContaminatedRef = useRef(0);
  const flyFailTimerRef = useRef(0);
  const dropSoundCooldownRef = useRef(0);

  // Offscreen high-detail lemon texture (drawn once!)
  const lemonTexRef = useRef<HTMLCanvasElement | null>(null);

  const simRef = useRef({
    time: 0,
    shake: 0,
    staticPoly: makeCirclePolygon(LEMON_CX, LEMON_CY, LEMON_R, 64),
    initialArea: polygonArea(makeCirclePolygon(LEMON_CX, LEMON_CY, LEMON_R, 64)),
    dissolves: [] as JuiceDissolve[],
    drops: [] as JuiceDrop[],
    flies: [] as Fly[],
    splashes: [] as SplashParticle[],
    dripQueue: [] as { x: number; y: number; value: number; delay: number }[],
    dragging: false,
    dragStart: null as Vec2 | null,
    dragEnd: null as Vec2 | null,
    cutFlash: 0,
    cutLineFade: null as { a: Vec2; b: Vec2; alpha: number } | null,
    settleTimer: 0,
    evaluated: false,
    wavePhase: 0,
    // Transform metrics for accurate pointer -> virtual coordinate mapping
    scale: 1,
    offsetX: 0,
    offsetY: 0,
  });

  useEffect(() => {
    screenRef.current = screen;
  }, [screen]);

  useEffect(() => {
    bestLevelRef.current = bestLevel;
  }, [bestLevel]);

  useEffect(() => {
    if (soundRef.current) soundRef.current.enabled = soundEnabled;
  }, [soundEnabled]);

  // Build crisp juicy lemon cross-section offscreen sprite matching the attached image
  const ensureLemonTexture = useCallback(() => {
    if (lemonTexRef.current) return lemonTexRef.current;
    const size = Math.ceil(LEMON_R * 2 + 24);
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const g = c.getContext('2d');
    if (!g) return c;
    const cx = size / 2;
    const cy = size / 2;

    // Outer rind
    const rindGrad = g.createRadialGradient(cx - 40, cy - 50, 20, cx, cy, LEMON_R);
    rindGrad.addColorStop(0, '#FFF176');
    rindGrad.addColorStop(0.75, '#FDD835');
    rindGrad.addColorStop(1, '#E5AE1D');
    g.fillStyle = rindGrad;
    g.beginPath();
    g.arc(cx, cy, LEMON_R, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#C99110';
    g.lineWidth = 7;
    g.stroke();

    // Inner bright rind highlight ring
    g.fillStyle = '#FFE97D';
    g.beginPath();
    g.arc(cx, cy, LEMON_R - 11, 0, Math.PI * 2);
    g.fill();

    // Soft creamy white pith
    g.fillStyle = '#FFF9E2';
    g.beginPath();
    g.arc(cx, cy, LEMON_R - 19, 0, Math.PI * 2);
    g.fill();

    // 9 Juicy golden lemon segments with glossy pulp texture & pale seeds
    const segCount = 9;
    const innerR = LEMON_R - 26;
    for (let i = 0; i < segCount; i++) {
      const a0 = (i / segCount) * Math.PI * 2 + 0.065;
      const a1 = ((i + 1) / segCount) * Math.PI * 2 - 0.065;
      const amid = (a0 + a1) * 0.5;

      const sg = g.createRadialGradient(cx, cy, 18, cx, cy, innerR);
      sg.addColorStop(0, '#FFF199');
      sg.addColorStop(0.55, '#FDE058');
      sg.addColorStop(1, '#F6CA36');
      g.fillStyle = sg;
      g.beginPath();
      g.moveTo(cx + Math.cos(amid) * 20, cy + Math.sin(amid) * 20);
      g.arc(cx, cy, innerR, a0, a1);
      g.closePath();
      g.fill();

      // Glossy inner wedge stroke
      g.strokeStyle = '#FFF6C8';
      g.lineWidth = 2.5;
      g.stroke();

      // Subtle darker juicy rim inside segment
      g.strokeStyle = '#EBB92B';
      g.lineWidth = 1.6;
      g.beginPath();
      g.arc(cx, cy, innerR - 6, a0 + 0.08, a1 - 0.08);
      g.stroke();

      // Juicy pulp highlight sheen
      g.fillStyle = 'rgba(255, 252, 224, 0.42)';
      g.beginPath();
      g.arc(cx, cy, innerR * 0.68, amid - 0.14, amid + 0.14);
      g.arc(cx, cy, innerR * 0.48, amid + 0.14, amid - 0.14, true);
      g.closePath();
      g.fill();

      // Cute pale lemon seed in alternate segments
      if (i % 2 === 0 || i === 5) {
        const sx = cx + Math.cos(amid + 0.04) * 52;
        const sy = cy + Math.sin(amid + 0.04) * 52;
        g.save();
        g.translate(sx, sy);
        g.rotate(amid + Math.PI / 2);
        g.fillStyle = '#FFFDF0';
        g.strokeStyle = '#E2C062';
        g.lineWidth = 2;
        g.beginPath();
        g.ellipse(0, 0, 5.5, 9.5, 0, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.restore();
      }
    }

    // Center white core
    g.fillStyle = '#FFF8DE';
    g.beginPath();
    g.arc(cx, cy, 17, 0, Math.PI * 2);
    g.fill();

    lemonTexRef.current = c;
    return c;
  }, []);

  const spawnFliesForLevel = useCallback((lvl: number) => {
    const cfg = getLevelConfig(lvl);
    const flies: Fly[] = [];
    // Positions modeled after the exact screenshot on Level 1 (upper-left & lower-right)
    const presetAngles = [-2.28, 0.68, 2.3, -0.75];
    for (let i = 0; i < cfg.flies; i++) {
      const ang = presetAngles[i % presetAngles.length] + (Math.random() - 0.5) * 0.35;
      const dist = 78 + (i % 2) * 28;
      const moveAng = Math.random() * Math.PI * 2;
      flies.push({
        x: LEMON_CX + Math.cos(ang) * dist,
        y: LEMON_CY + Math.sin(ang) * dist,
        vx: Math.cos(moveAng) * cfg.flySpeed,
        vy: Math.sin(moveAng) * cfg.flySpeed,
        angle: moveAng,
        r: 20,
        state: 'moving',
        timer: 1 + Math.random(), // Moves 1–2s then pauses 0.5s
        wingPhase: Math.random() * Math.PI * 2,
        hit: false,
      });
    }
    return flies;
  }, []);

  const startLevel = useCallback(
    (lvl: number) => {
      levelRef.current = lvl;
      setLevel(lvl);
      cutsMadeRef.current = 0;
      setCutsMade(0);
      fillRef.current = 0;
      targetFillRef.current = 0;
      collectedJuiceRef.current = 0;
      remainingRatioRef.current = 1;
      lemonClearedRef.current = false;
      contaminatedRef.current = false;
      glassContaminatedRef.current = 0;
      flyFailTimerRef.current = 0;
      setJuicePct(0);
      setStarsEarned(0);
      setFailCause('hit');

      const sim = simRef.current;
      sim.staticPoly = makeCirclePolygon(LEMON_CX, LEMON_CY, LEMON_R, 64);
      sim.initialArea = polygonArea(sim.staticPoly);
      sim.dissolves = [];
      sim.drops = [];
      sim.splashes = [];
      sim.dripQueue = [];
      sim.dragging = false;
      sim.dragStart = null;
      sim.dragEnd = null;
      sim.cutFlash = 0;
      sim.cutLineFade = null;
      sim.settleTimer = 0;
      sim.evaluated = false;
      sim.shake = 0;
      sim.flies = spawnFliesForLevel(lvl);

      screenRef.current = 'PLAYING';
      setScreen('PLAYING');
    },
    [spawnFliesForLevel],
  );

  // Initialize title ambient flies once
  useEffect(() => {
    simRef.current.flies = spawnFliesForLevel(1);
    ensureLemonTexture();
  }, [ensureLemonTexture, spawnFliesForLevel]);

  const toVirtual = (clientX: number, clientY: number): Vec2 => {
    const sim = simRef.current;
    return {
      x: (clientX - sim.offsetX) / sim.scale,
      y: (clientY - sim.offsetY) / sim.scale,
    };
  };

  const performSlice = useCallback((a: Vec2, b: Vec2) => {
    const sim = simRef.current;
    if (screenRef.current !== 'PLAYING' || lemonClearedRef.current) return;

    const sliceLen = Math.hypot(b.x - a.x, b.y - a.y);
    if (sliceLen < 45) return;

    // 1. Check if slice line directly hits any fly!
    const hitFly = sim.flies.find((f) => pointToSegmentDist({ x: f.x, y: f.y }, a, b) < f.r + 7);
    if (hitFly) {
      hitFly.hit = true;
      hitFly.falling = true;
      hitFly.fallVx = (378 - hitFly.x) * 0.52;
      hitFly.fallVy = -110;
      hitFly.fallSpin = (hitFly.x < 378 ? 1 : -1) * 7.2;
      hitFly.inGlass = false;
      sim.shake = 12;
      sim.cutLineFade = { a, b, alpha: 1 };
      flyFailTimerRef.current = 0;
      setFailCause('hit');
      cutsMadeRef.current += 1;
      setCutsMade(cutsMadeRef.current);
      soundRef.current?.playSlice();
      soundRef.current?.playBuzzFail();
      screenRef.current = 'FLY_FALLING';
      setScreen('FLY_FALLING');
      return;
    }

    // 2. Extend line to infinite half-plane cut across lemon polygon
    const dx = (b.x - a.x) / sliceLen;
    const dy = (b.y - a.y) / sliceLen;
    const extA = { x: a.x - dx * 900, y: a.y - dy * 900 };
    const extB = { x: b.x + dx * 900, y: b.y + dy * 900 };

    const polyA = clipPolygonHalfPlane(sim.staticPoly, extA, extB, true);
    const polyB = clipPolygonHalfPlane(sim.staticPoly, extA, extB, false);

    const areaA = polygonArea(polyA);
    const areaB = polygonArea(polyB);
    const minPieceArea = sim.initialArea * 0.004;

    // Ignore cuts that completely miss the lemon
    if (areaA < minPieceArea || areaB < minPieceArea) return;

    // Keep the larger piece; extract ONLY juice from the sliced-off region (no falling solid fruit!)
    const kept = areaA >= areaB ? polyA : polyB;
    const cutAway = areaA >= areaB ? polyB : polyA;
    const cutAwayArea = Math.min(areaA, areaB);
    const cutAwayRatio = cutAwayArea / sim.initialArea;
    const remainingRatio = polygonArea(kept) / sim.initialArea;

    // 3. Check if any fly is trapped INSIDE the cut-away portion!
    const caughtFlies = sim.flies.filter((f) => pointInPolygon({ x: f.x, y: f.y }, cutAway));
    const hasCaughtFly = caughtFlies.length > 0;

    // Check if <= 5.3% remains — if so (and no fly was caught), fully juice the final sliver too!
    const reachedFull = !hasCaughtFly && remainingRatio <= REMAINING_FOR_FULL;
    const totalJuiceRatio = reachedFull
      ? (cutAwayArea + polygonArea(kept)) / sim.initialArea
      : cutAwayRatio;
    const sliceJuiceValue = totalJuiceRatio / (1 - REMAINING_FOR_FULL);

    const c = polygonCentroid(cutAway);
    const kCent = polygonCentroid(kept);

    // Stationary golden dissolve flash right where the sliced section squeezed into juice
    sim.dissolves.push({ verts: cutAway, alpha: 0.85 });

    if (reachedFull) {
      lemonClearedRef.current = true;
      remainingRatioRef.current = 0;
      sim.dissolves.push({ verts: kept, alpha: 0.75 });
      sim.staticPoly = [];
      sim.flies = [];
    } else {
      remainingRatioRef.current = remainingRatio;
      sim.staticPoly = kept;

      // Keep un-caught flies safely inside the newly clipped lemon polygon at their original constant size
      for (const f of sim.flies) {
        if (caughtFlies.includes(f)) {
          f.hit = true;
          f.falling = true;
          f.fallVx = (378 - f.x) * 0.56 + (Math.random() - 0.5) * 40;
          f.fallVy = -60 + Math.random() * 50;
          f.fallSpin = (f.x < 378 ? 1 : -1) * (6.2 + Math.random() * 2.5);
          f.inGlass = false;
          continue;
        }
        if (!pointInPolygon({ x: f.x, y: f.y }, kept)) {
          let tries = 0;
          while (!pointInPolygon({ x: f.x, y: f.y }, kept) && tries < 8) {
            f.x = lerpNum(f.x, kCent.x, 0.5);
            f.y = lerpNum(f.y, kCent.y, 0.5);
            tries += 1;
          }
          if (!pointInPolygon({ x: f.x, y: f.y }, kept)) {
            f.x = kCent.x;
            f.y = kCent.y;
          }
        }
      }
    }

    if (hasCaughtFly) {
      flyFailTimerRef.current = 0;
      setFailCause('fell');
      soundRef.current?.playBuzzFail();
      screenRef.current = 'FLY_FALLING';
      setScreen('FLY_FALLING');
    }

    // Spawn juice droplets purely from interior points of the cut-away region (zero solid piece falling!)
    const totalDrops = Math.max(10, Math.min(48, Math.round(cutAwayRatio * 120)));
    const valuePerDrop = sliceJuiceValue / totalDrops;
    const burstCount = Math.ceil(totalDrops * 0.55);
    const dripCount = totalDrops - burstCount;
    const sourcePoly = reachedFull ? [...cutAway] : cutAway;
    const spawnPts = samplePointsInPolygon(sourcePoly, totalDrops);

    for (let i = 0; i < burstCount; i++) {
      const pt = spawnPts[i];
      const aimBiasX = (LEMON_CX - pt.x) * 0.42;
      sim.drops.push({
        x: pt.x,
        y: pt.y,
        vx: (Math.random() - 0.5) * 85 + aimBiasX,
        vy: 30 + Math.random() * 145,
        r: 9 + Math.random() * 3.5,
        value: valuePerDrop,
        inGlass: false,
        settled: false,
        age: 0,
      });
    }

    for (let i = 0; i < dripCount; i++) {
      const pt = spawnPts[burstCount + i];
      sim.dripQueue.push({
        x: pt.x,
        y: pt.y,
        value: valuePerDrop,
        delay: 0.02 + i * 0.028 + Math.random() * 0.015,
      });
    }

    // Juicy golden sparkle burst inside the extracted area
    const sparklePts = samplePointsInPolygon(sourcePoly, 16);
    for (let i = 0; i < sparklePts.length; i++) {
      const pt = sparklePts[i];
      sim.splashes.push({
        x: pt.x,
        y: pt.y,
        vx: (Math.random() - 0.5) * 180,
        vy: (Math.random() - 0.5) * 150,
        r: 4 + Math.random() * 4.5,
        life: 0,
        maxLife: 0.4 + Math.random() * 0.22,
        color: i % 2 === 0 ? '#FFFDF0' : '#FFE04A',
      });
    }

    // Compute cut line flash span
    const cutMid = { x: (c.x + kCent.x) * 0.5, y: (c.y + kCent.y) * 0.5 };
    const halfSpan = Math.max(45, Math.min(165, cutAwayRatio * 420));
    const edgeA = { x: cutMid.x - dx * halfSpan, y: cutMid.y - dy * halfSpan };
    const edgeB = { x: cutMid.x + dx * halfSpan, y: cutMid.y + dy * halfSpan };

    sim.cutFlash = 1;
    sim.shake = 5;
    sim.cutLineFade = { a: edgeA, b: edgeB, alpha: 1 };
    soundRef.current?.playSlice();

    cutsMadeRef.current += 1;
    setCutsMade(cutsMadeRef.current);
    sim.settleTimer = 0;
    sim.evaluated = false;
  }, []);

  // Main Canvas Physics & Rendering Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Fit virtual 756x1344 portrait playfield cleanly inside ANY viewport
      const scale = Math.min(w / VW, h / VH);
      simRef.current.scale = scale;
      simRef.current.offsetX = (w - VW * scale) * 0.5;
      simRef.current.offsetY = (h - VH * scale) * 0.5;
    };

    resize();
    window.addEventListener('resize', resize);

    let rafId = 0;
    let last = performance.now();

    const drawStraw = (s: typeof LEFT_STRAW, isRight: boolean) => {
      const dx = s.bx - s.ax;
      const dy = s.by - s.ay;
      const len = Math.hypot(dx, dy);
      const ang = Math.atan2(dy, dx);

      ctx.save();
      ctx.translate(s.ax, s.ay);
      ctx.rotate(ang);

      // Subtle shadow underneath straw
      ctx.fillStyle = 'rgba(92, 54, 18, 0.16)';
      ctx.fillRect(0, -s.halfW + 6, len, s.halfW * 2);

      // Clip straw cylinder
      ctx.beginPath();
      ctx.roundRect(0, -s.halfW, len, s.halfW * 2, 6);
      ctx.save();
      ctx.clip();

      // White base
      ctx.fillStyle = '#FFF9F6';
      ctx.fillRect(0, -s.halfW, len, s.halfW * 2);

      // Red diagonal candy stripes
      ctx.fillStyle = '#DC4C44';
      const stripeStep = 56;
      for (let sx = -40; sx < len + 60; sx += stripeStep) {
        ctx.beginPath();
        ctx.moveTo(sx, -s.halfW - 2);
        ctx.lineTo(sx + 26, -s.halfW - 2);
        ctx.lineTo(sx + (isRight ? 6 : 44), s.halfW + 2);
        ctx.lineTo(sx + (isRight ? -20 : 18), s.halfW + 2);
        ctx.closePath();
        ctx.fill();
      }

      // Glossy cylindrical shading
      const sheen = ctx.createLinearGradient(0, -s.halfW, 0, s.halfW);
      sheen.addColorStop(0, 'rgba(255,255,255,0.45)');
      sheen.addColorStop(0.28, 'rgba(255,255,255,0.08)');
      sheen.addColorStop(0.8, 'rgba(110,28,22,0.12)');
      sheen.addColorStop(1, 'rgba(110,28,22,0.28)');
      ctx.fillStyle = sheen;
      ctx.fillRect(0, -s.halfW, len, s.halfW * 2);
      ctx.restore();

      // Crisp dark brown-red outline
      ctx.strokeStyle = '#6E2A26';
      ctx.lineWidth = 3.6;
      ctx.beginPath();
      ctx.roundRect(0, -s.halfW, len, s.halfW * 2, 6);
      ctx.stroke();

      // Inner dark mouth opening at tip near glass rim
      ctx.fillStyle = '#7D2824';
      ctx.beginPath();
      ctx.ellipse(len - 2, 0, 5.5, s.halfW - 3, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    };

    const drawFly = (f: Fly, time: number) => {
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.angle + Math.PI / 2);

      // Soft contact shadow directly under fly on lemon
      ctx.fillStyle = 'rgba(130, 88, 6, 0.25)';
      ctx.beginPath();
      ctx.ellipse(3, 5, 16, 12, 0, 0, Math.PI * 2);
      ctx.fill();

      // Tiny legs
      ctx.strokeStyle = '#1E242D';
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(side * 6, -4);
        ctx.lineTo(side * 16, -10);
        ctx.moveTo(side * 7, 2);
        ctx.lineTo(side * 18, 2);
        ctx.moveTo(side * 6, 9);
        ctx.lineTo(side * 15, 15);
        ctx.stroke();
      }

      // Segmented dark navy-blue body
      ctx.fillStyle = '#334659';
      ctx.strokeStyle = '#17202B';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(0, 7, 10, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Body stripes
      ctx.strokeStyle = 'rgba(148, 178, 204, 0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-8, 6);
      ctx.lineTo(8, 6);
      ctx.moveTo(-7, 12);
      ctx.lineTo(7, 12);
      ctx.stroke();

      // Thorax
      ctx.fillStyle = '#253342';
      ctx.strokeStyle = '#17202B';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, -4, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Head
      ctx.fillStyle = '#1E2936';
      ctx.beginPath();
      ctx.arc(0, -13, 7, 0, Math.PI * 2);
      ctx.fill();

      // Bright red compound eyes matching the reference image!
      ctx.fillStyle = '#E0423A';
      ctx.strokeStyle = '#17202B';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(-5.5, -14.5, 4.4, 5.2, -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(5.5, -14.5, 4.4, 5.2, 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Eye shine dots
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(-6.6, -16, 1.3, 0, Math.PI * 2);
      ctx.arc(4.4, -16, 1.3, 0, Math.PI * 2);
      ctx.fill();

      // Translucent veined flapping wings
      const flutter =
        f.state === 'moving'
          ? Math.sin(f.wingPhase) * 0.28
          : Math.sin(time * 5 + f.wingPhase) * 0.05;
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(side * 4, -2);
        ctx.rotate(side * (0.58 + flutter));
        ctx.fillStyle = 'rgba(232, 246, 255, 0.8)';
        ctx.strokeStyle = '#334659';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(side * 10, 6, 8.5, 16, side * -0.18, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Wing vein
        ctx.strokeStyle = 'rgba(84, 108, 132, 0.45)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(side * 6, -4);
        ctx.lineTo(side * 11, 14);
        ctx.stroke();
        ctx.restore();
      }

      // Dizzy stars if sliced!
      if (f.hit) {
        ctx.restore();
        ctx.save();
        ctx.translate(f.x, f.y - 26);
        for (let s = 0; s < 3; s++) {
          const sa = time * 8 + (s * Math.PI * 2) / 3;
          ctx.fillStyle = '#FFE047';
          ctx.strokeStyle = '#7C5006';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(Math.cos(sa) * 18, Math.sin(sa) * 6, 5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
        return;
      }

      ctx.restore();
    };

    const drawDroplet = (d: JuiceDrop) => {
      ctx.fillStyle = '#FCE14F';
      ctx.strokeStyle = '#B8840E';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Glossy highlight dot
      ctx.fillStyle = 'rgba(255, 255, 232, 0.85)';
      ctx.beginPath();
      ctx.arc(d.x - d.r * 0.3, d.y - d.r * 0.3, d.r * 0.28, 0, Math.PI * 2);
      ctx.fill();
    };

    const tick = (now: number) => {
      const dt = Math.min(0.04, Math.max(0.001, (now - last) / 1000));
      last = now;
      const sim = simRef.current;
      sim.time += dt;
      sim.wavePhase += dt * 4.2;
      if (dropSoundCooldownRef.current > 0) dropSoundCooldownRef.current -= dt;
      if (sim.cutFlash > 0) sim.cutFlash = Math.max(0, sim.cutFlash - dt * 5);
      if (sim.shake > 0) sim.shake = Math.max(0, sim.shake - dt * 36);
      if (sim.cutLineFade) {
        sim.cutLineFade.alpha = Math.max(0, sim.cutLineFade.alpha - dt * 2.4);
        if (sim.cutLineFade.alpha <= 0) sim.cutLineFade = null;
      }

      // Smoothly tint glass/juice murky green once a fly splashes into the glass
      if (contaminatedRef.current) {
        glassContaminatedRef.current = Math.min(1, glassContaminatedRef.current + dt * 3.8);
      }

      // === 1. Update Flies (move 1-2s → pause 0.5s; plus falling-into-glass physics on fail!) ===
      const cfg = getLevelConfig(levelRef.current);
      if (screenRef.current === 'TITLE' || screenRef.current === 'PLAYING' || screenRef.current === 'FLY_FALLING' || screenRef.current === 'FAIL') {
        const polyCentroid = sim.staticPoly.length >= 3 ? polygonCentroid(sim.staticPoly) : { x: LEMON_CX, y: LEMON_CY };
        const liquidSurfaceY = GLASS.botY - 12 - fillRef.current * (GLASS.botY - GLASS.topY - 26);
        for (const f of sim.flies) {
          if (f.falling) {
            f.wingPhase += dt * 18;
            if (!f.inGlass) {
              f.fallVy = (f.fallVy ?? 0) + 1050 * dt;
              f.fallVx = (f.fallVx ?? 0) * 0.992;
              // Guide gently toward the glass mouth so the fly always splashes inside visibly
              if (f.y < GLASS.topY) {
                f.fallVx += (378 - f.x) * 3.4 * dt;
              }
              f.x += f.fallVx * dt;
              f.y += f.fallVy * dt;
              f.angle += (f.fallSpin ?? 6) * dt;

              // Slide off angled red-and-white straws into the glass
              for (const s of [LEFT_STRAW, RIGHT_STRAW]) {
                const cp = closestPointOnSegment(f.x, f.y, s.ax, s.ay, s.bx, s.by);
                const dx = f.x - cp.x;
                const dy = f.y - cp.y;
                const dist = Math.hypot(dx, dy);
                const minDist = f.r + s.halfW * 0.85;
                if (dist < minDist) {
                  const nx = dx / (dist || 1);
                  const ny = dy / (dist || 1);
                  f.x = cp.x + nx * minDist;
                  f.y = cp.y + ny * minDist;
                  f.fallVx = (s === LEFT_STRAW ? 120 : -120);
                  f.fallVy = Math.max(80, (f.fallVy ?? 0) * 0.45);
                }
              }

              // Splash directly into the glass!
              if (f.y >= Math.max(GLASS.topY + 18, Math.min(GLASS.botY - 36, liquidSurfaceY + 6))) {
                f.inGlass = true;
                f.x = Math.max(GLASS.botLeft + 26, Math.min(GLASS.botRight - 26, f.x));
                f.y = Math.min(GLASS.botY - 26, Math.max(GLASS.topY + 34, liquidSurfaceY + 10));
                f.fallVx = 0;
                f.fallVy = 0;
                contaminatedRef.current = true;
                sim.shake = 9;
                soundRef.current?.playDrop(0.25);
                // Gross murky splash particles
                for (let k = 0; k < 18; k++) {
                  sim.splashes.push({
                    x: f.x + (Math.random() - 0.5) * 28,
                    y: f.y - 6,
                    vx: (Math.random() - 0.5) * 190,
                    vy: -110 - Math.random() * 140,
                    r: 4 + Math.random() * 5,
                    life: 0,
                    maxLife: 0.48 + Math.random() * 0.2,
                    color: k % 2 === 0 ? '#8FB032' : '#5F751E',
                  });
                }
              }
            } else {
              // Bob gently floating inside the contaminated glass liquid
              const bobTarget = Math.min(GLASS.botY - 28, Math.max(GLASS.topY + 38, liquidSurfaceY + 10));
              f.y = bobTarget + Math.sin(sim.time * 4.5 + f.wingPhase) * 3.5;
            }
            continue;
          }

          if (screenRef.current !== 'TITLE' && screenRef.current !== 'PLAYING') continue;

          f.timer -= dt;
          if (f.state === 'moving') {
            f.wingPhase += dt * 48;
            // Gentle buzzing curve jitter
            const jitter = (Math.random() - 0.5) * 3.8 * dt;
            const curA = Math.atan2(f.vy, f.vx) + jitter;
            const spd = cfg.flySpeed;
            f.vx = Math.cos(curA) * spd;
            f.vy = Math.sin(curA) * spd;

            const nx = f.x + f.vx * dt;
            const ny = f.y + f.vy * dt;
            // Check boundary slightly inset from polygon edge so flies stay comfortably on lemon
            const probeX = lerpNum(nx, polyCentroid.x, -0.1);
            const probeY = lerpNum(ny, polyCentroid.y, -0.1);
            if (pointInPolygon({ x: probeX, y: probeY }, sim.staticPoly) && pointInPolygon({ x: nx, y: ny }, sim.staticPoly)) {
              f.x = nx;
              f.y = ny;
              f.angle = curA;
            } else {
              // Steer smoothly back inward toward lemon center
              const inward = Math.atan2(polyCentroid.y - f.y, polyCentroid.x - f.x) + (Math.random() - 0.5) * 0.9;
              f.vx = Math.cos(inward) * spd;
              f.vy = Math.sin(inward) * spd;
              f.angle = inward;
            }

            if (f.timer <= 0) {
              // Pause for exact 0.5 seconds!
              f.state = 'paused';
              f.timer = 0.5;
            }
          } else {
            // Stopped / resting for 0.5 sec
            if (f.timer <= 0) {
              f.state = 'moving';
              f.timer = 1.0 + Math.random() * 1.0; // Move continuously 1–2 seconds
              const newA = Math.random() * Math.PI * 2;
              f.vx = Math.cos(newA) * cfg.flySpeed;
              f.vy = Math.sin(newA) * cfg.flySpeed;
            }
          }
        }
      }

      // === 2. Release queued droplets directly from the extracted zone ===
      for (let i = sim.dripQueue.length - 1; i >= 0; i--) {
        const q = sim.dripQueue[i];
        q.delay -= dt;
        if (q.delay <= 0) {
          const aimBiasX = (LEMON_CX - q.x) * 0.35;
          sim.drops.push({
            x: q.x,
            y: q.y,
            vx: (Math.random() - 0.5) * 48 + aimBiasX,
            vy: 42 + Math.random() * 92,
            r: 9 + Math.random() * 3.2,
            value: q.value,
            inGlass: false,
            settled: false,
            age: 0,
          });
          sim.dripQueue.splice(i, 1);
        }
      }

      // Fade stationary juice dissolve shimmers (never falling chunks!)
      for (let i = sim.dissolves.length - 1; i >= 0; i--) {
        sim.dissolves[i].alpha -= dt * 4.5;
        if (sim.dissolves[i].alpha <= 0) sim.dissolves.splice(i, 1);
      }

      // === 3. Sub-stepped physics for pure golden juice droplets ===
      const subSteps = 2;
      const sdt = dt / subSteps;
      const gravity = 1140;

      for (let step = 0; step < subSteps; step++) {
        // Juice droplets physics
        for (let i = sim.drops.length - 1; i >= 0; i--) {
          const d = sim.drops[i];
          d.age += sdt;
          d.vy += gravity * sdt;
          d.vx *= 0.996;
          // Gentle funneling pull above the glass rim so extracted droplets stream cleanly into glass
          if (!d.inGlass && d.y > LEMON_CY && d.y < GLASS.topY) {
            d.vx += (378 - d.x) * 0.42 * sdt;
          }
          d.x += d.vx * sdt;
          d.y += d.vy * sdt;

          // Collision against both red-and-white diagonal straws (funneling drops into the glass!)
          for (const s of [LEFT_STRAW, RIGHT_STRAW]) {
            const cp = closestPointOnSegment(d.x, d.y, s.ax, s.ay, s.bx, s.by);
            const dx = d.x - cp.x;
            const dy = d.y - cp.y;
            const dist = Math.hypot(dx, dy);
            const minDist = d.r + s.halfW;
            if (dist < minDist) {
              const nx = dx / (dist || 1);
              const ny = dy / (dist || 1);
              d.x = cp.x + nx * minDist;
              d.y = cp.y + ny * minDist;
              const vn = d.vx * nx + d.vy * ny;
              if (vn < 0) {
                // Smooth low-bounce slide right along the straw into the glass
                d.vx -= 1.32 * vn * nx;
                d.vy -= 1.32 * vn * ny;
                d.vx += (s === LEFT_STRAW ? 26 : -26) * sdt * 8;
              }
            }
          }

          // Check inside tapered clear glass
          if (d.y > GLASS.topY + 4 && d.y < GLASS.botY + 8) {
            const gb = getGlassBoundsAtY(d.y);
            if (d.x > gb.left - 8 && d.x < gb.right + 8) {
              if (!d.inGlass && d.x > gb.left + 2 && d.x < gb.right - 2) {
                d.inGlass = true;
                collectedJuiceRef.current = Math.min(1, collectedJuiceRef.current + d.value);
                // Strictly cap below 100% while more than 2% of the lemon remains!
                const cappedFill = lemonClearedRef.current
                  ? Math.min(1, collectedJuiceRef.current)
                  : Math.min(0.99, collectedJuiceRef.current);
                const nextPct = lemonClearedRef.current
                  ? Math.min(100, Math.round(cappedFill * 100))
                  : Math.min(99, Math.floor(cappedFill * 100));
                targetFillRef.current = cappedFill;
                setJuicePct(nextPct);
                if (dropSoundCooldownRef.current <= 0) {
                  soundRef.current?.playDrop(targetFillRef.current);
                  dropSoundCooldownRef.current = 0.065;
                }
              }

              // Inner slanted glass walls bounce
              if (d.inGlass) {
                if (d.x - d.r < gb.left) {
                  d.x = gb.left + d.r;
                  d.vx = Math.abs(d.vx) * 0.45;
                }
                if (d.x + d.r > gb.right) {
                  d.x = gb.right - d.r;
                  d.vx = -Math.abs(d.vx) * 0.45;
                }
              }
            }
          }

          // Splash / settle on glass bottom or rising liquid surface
          const liquidSurfaceY = GLASS.botY - 12 - fillRef.current * (GLASS.botY - GLASS.topY - 26);
          if (d.inGlass && d.y + d.r >= Math.min(GLASS.botY - 10, liquidSurfaceY + 14)) {
            if (Math.random() < 0.45) {
              sim.splashes.push({
                x: d.x,
                y: Math.min(GLASS.botY - 16, liquidSurfaceY),
                vx: (Math.random() - 0.5) * 90,
                vy: -60 - Math.random() * 80,
                r: 3 + Math.random() * 2.5,
                life: 0,
                maxLife: 0.28,
                color: '#FFE875',
              });
            }
            sim.drops.splice(i, 1);
            continue;
          }

          // Countertop bounce if a stray drop misses the glass
          if (!d.inGlass && d.y + d.r > 1236) {
            d.y = 1236 - d.r;
            d.vy = -Math.abs(d.vy) * 0.25;
            d.vx *= 0.8;
          }

          if (d.y > VH + 80 || d.age > 5.5) {
            sim.drops.splice(i, 1);
          }
        }

        // Droplet-to-droplet soft repulsion so juice bubbles tumble naturally
        for (let i = 0; i < sim.drops.length; i++) {
          const a = sim.drops[i];
          for (let j = i + 1; j < sim.drops.length; j++) {
            const b = sim.drops[j];
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const distSq = dx * dx + dy * dy;
            const minD = a.r + b.r;
            if (distSq > 0.001 && distSq < minD * minD) {
              const dist = Math.sqrt(distSq);
              const overlap = (minD - dist) * 0.42;
              const nx = dx / dist;
              const ny = dy / dist;
              a.x -= nx * overlap;
              a.y -= ny * overlap;
              b.x += nx * overlap;
              b.y += ny * overlap;
            }
          }
        }
      }

      // Smoothly ease visual liquid fill level toward target
      fillRef.current = lerpNum(fillRef.current, targetFillRef.current, Math.min(1, dt * 6));

      // Splash particles update
      for (let i = sim.splashes.length - 1; i >= 0; i--) {
        const sp = sim.splashes[i];
        sp.life += dt;
        sp.vy += 420 * dt;
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        if (sp.life >= sp.maxLife) sim.splashes.splice(i, 1);
      }

      // Advance Try Again modal after the fly splashes into the glass and turns its color
      if (screenRef.current === 'FLY_FALLING' && contaminatedRef.current) {
        flyFailTimerRef.current += dt;
        if (flyFailTimerRef.current >= 0.72) {
          screenRef.current = 'FAIL';
          setScreen('FAIL');
        }
      }

      // Evaluate Win strictly when <= 2% lemon remains and droplets finish pouring (unlimited time & cuts!)
      if (
        screenRef.current === 'PLAYING' &&
        !sim.evaluated &&
        sim.dripQueue.length === 0 &&
        lemonClearedRef.current
      ) {
        const hasActiveFallingDrops = sim.drops.some((d) => d.y < GLASS.botY);
        if (!hasActiveFallingDrops) {
          sim.settleTimer += dt;
        }
        if (sim.settleTimer > 0.45) {
          sim.evaluated = true;
          targetFillRef.current = 1;
          fillRef.current = 1;
          setJuicePct(100);
          const stars = cutsMadeRef.current <= 6 ? 3 : cutsMadeRef.current <= 10 ? 2 : 1;
          setStarsEarned(stars);
          if (levelRef.current + 1 > bestLevelRef.current) {
            const nextBest = levelRef.current + 1;
            bestLevelRef.current = nextBest;
            setBestLevel(nextBest);
            try {
              localStorage.setItem(LEVEL_BEST_KEY, String(nextBest));
            } catch {
              // Ignore
            }
          }
          soundRef.current?.playWin();
          screenRef.current = 'WIN';
          setScreen('WIN');
        }
      }

      // === RENDER ===
      const w = window.innerWidth;
      const h = window.innerHeight;
      ctx.clearRect(0, 0, w, h);

      ctx.save();
      ctx.translate(sim.offsetX, sim.offsetY);
      ctx.scale(sim.scale, sim.scale);
      if (sim.shake > 0) {
        ctx.translate((Math.random() - 0.5) * sim.shake, (Math.random() - 0.5) * sim.shake);
      }

      const tex = ensureLemonTexture();
      const texHalf = tex.width / 2;

      // Helper to render any clipped polygon filled with the exact juicy lemon texture
      const drawLemonPolygon = (poly: Vec2[]) => {
        if (poly.length < 3) return;
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(poly[0].x, poly[0].y);
        for (let i = 1; i < poly.length; i++) ctx.lineTo(poly[i].x, poly[i].y);
        ctx.closePath();
        ctx.save();
        ctx.clip();
        ctx.drawImage(tex, LEMON_CX - texHalf, LEMON_CY - texHalf);
        ctx.restore();
        // Crisp warm golden rim around the freshly cut silhouette
        ctx.strokeStyle = '#C99110';
        ctx.lineWidth = 5;
        ctx.lineJoin = 'round';
        ctx.stroke();
        ctx.restore();
      };

      // 1. Gently floating intact lemon slice on Title, or real clipped polygon on Play
      if (screenRef.current === 'TITLE') {
        const bob = Math.sin(sim.time * 2.1) * 10;
        ctx.save();
        ctx.translate(0, bob);
        // Soft drop shadow
        ctx.fillStyle = 'rgba(182, 134, 34, 0.16)';
        ctx.beginPath();
        ctx.ellipse(LEMON_CX, LEMON_CY + LEMON_R + 20, 128, 18, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.drawImage(tex, LEMON_CX - texHalf, LEMON_CY - texHalf);
        for (const f of sim.flies) drawFly(f, sim.time);
        ctx.restore();
      } else {
        // Dynamic soft shadow under remaining lemon slice
        if (sim.staticPoly.length >= 3) {
          const cent = polygonCentroid(sim.staticPoly);
          const approxR = Math.max(24, Math.sqrt(Math.max(0, remainingRatioRef.current)) * LEMON_R);
          ctx.fillStyle = 'rgba(182, 134, 34, 0.14)';
          ctx.beginPath();
          ctx.ellipse(cent.x, cent.y + 12, approxR * 0.94, approxR * 0.94, 0, 0, Math.PI * 2);
          ctx.fill();
        }

        // Stationary golden dissolve shimmer where sliced piece turned purely into juice
        for (const dis of sim.dissolves) {
          if (dis.verts.length < 3) continue;
          ctx.save();
          ctx.globalAlpha = Math.max(0, dis.alpha * 0.65);
          ctx.fillStyle = '#FFE85E';
          ctx.beginPath();
          ctx.moveTo(dis.verts[0].x, dis.verts[0].y);
          for (let i = 1; i < dis.verts.length; i++) ctx.lineTo(dis.verts[i].x, dis.verts[i].y);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }

        // Remaining main lemon polygon
        drawLemonPolygon(sim.staticPoly);

        // Only non-falling flies sit on the lemon
        for (const f of sim.flies) {
          if (!f.falling) drawFly(f, sim.time);
        }

        // Active slice blade flash
        if (sim.cutLineFade) {
          ctx.save();
          ctx.globalAlpha = sim.cutLineFade.alpha;
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 10 * sim.cutLineFade.alpha;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(sim.cutLineFade.a.x, sim.cutLineFade.a.y);
          ctx.lineTo(sim.cutLineFade.b.x, sim.cutLineFade.b.y);
          ctx.stroke();
          ctx.restore();
        }

        // Glass contact shadow on countertop
        ctx.fillStyle = 'rgba(104, 68, 22, 0.25)';
        ctx.beginPath();
        ctx.ellipse(378, 1238, 108, 20, 0, 0, Math.PI * 2);
        ctx.fill();

        const contam = glassContaminatedRef.current;

        // Clear tapered glass BACK layer (tints sickly olive-green if a fly falls in!)
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(GLASS.topLeft, GLASS.topY);
        ctx.lineTo(GLASS.topRight, GLASS.topY);
        ctx.lineTo(GLASS.botRight, GLASS.botY);
        ctx.quadraticCurveTo(378, GLASS.botY + 20, GLASS.botLeft, GLASS.botY);
        ctx.closePath();

        // Translucent glass interior (clean aqua-white → contaminated murky green-brown)
        const glassBg = ctx.createLinearGradient(GLASS.topLeft, 0, GLASS.topRight, 0);
        glassBg.addColorStop(0, lerpRgba([202, 232, 238, 0.56], [134, 158, 72, 0.72], contam));
        glassBg.addColorStop(0.5, lerpRgba([232, 246, 249, 0.36], [164, 186, 98, 0.6], contam));
        glassBg.addColorStop(1, lerpRgba([190, 222, 232, 0.56], [116, 138, 58, 0.74], contam));
        ctx.fillStyle = glassBg;
        ctx.fill();

        // Clip inside glass for golden sloshing lemon juice liquid (turns murky green when fly lands inside!)
        ctx.save();
        ctx.clip();
        const visualFill = contam > 0.01 ? Math.max(fillRef.current, 0.16 * contam) : fillRef.current;
        if (visualFill > 0.005) {
          const topY = GLASS.botY - 12 - visualFill * (GLASS.botY - GLASS.topY - 26);
          const liquidGrad = ctx.createLinearGradient(0, topY, 0, GLASS.botY + 18);
          liquidGrad.addColorStop(0, lerpRgba([255, 235, 104, 1], [157, 179, 71, 1], contam));
          liquidGrad.addColorStop(0.45, lerpRgba([253, 214, 53, 1], [115, 133, 40, 1], contam));
          liquidGrad.addColorStop(1, lerpRgba([240, 182, 27, 1], [76, 89, 24, 1], contam));
          ctx.fillStyle = liquidGrad;
          ctx.beginPath();
          ctx.moveTo(GLASS.topLeft - 10, GLASS.botY + 30);
          ctx.lineTo(GLASS.topLeft - 10, topY);
          for (let lx = GLASS.topLeft - 10; lx <= GLASS.topRight + 10; lx += 18) {
            const wy = topY + Math.sin(lx * 0.045 + sim.wavePhase) * (3 + visualFill * 2);
            ctx.lineTo(lx, wy);
          }
          ctx.lineTo(GLASS.topRight + 10, GLASS.botY + 30);
          ctx.closePath();
          ctx.fill();

          // Glossy surface rim line on juice
          ctx.fillStyle = lerpRgba([255, 252, 212, 0.72], [186, 206, 114, 0.65], contam);
          ctx.beginPath();
          ctx.ellipse(378, topY + 2, 92, 6, 0, 0, Math.PI * 2);
          ctx.fill();

          // Murky green fizz bubbles when contaminated by a fly
          if (contam > 0.25) {
            ctx.fillStyle = `rgba(202, 224, 116, ${0.55 * contam})`;
            for (let b = 0; b < 5; b++) {
              const bx = 328 + b * 24 + Math.sin(sim.time * 2.5 + b) * 6;
              const by = GLASS.botY - 22 - ((sim.time * 42 + b * 31) % Math.max(24, visualFill * 180));
              if (by > topY + 8) {
                ctx.beginPath();
                ctx.arc(bx, by, 4 + (b % 2) * 2.5, 0, Math.PI * 2);
                ctx.fill();
              }
            }
          }
        }
        // Submerged flies floating inside the glass
        for (const f of sim.flies) {
          if (f.inGlass) drawFly(f, sim.time);
        }
        ctx.restore();
        ctx.restore();

        // Draw falling & tumbling physics juice droplets!
        for (const d of sim.drops) drawDroplet(d);

        // Falling flies still tumbling in mid-air before splashing into glass
        for (const f of sim.flies) {
          if (f.falling && !f.inGlass) drawFly(f, sim.time);
        }

        // Two diagonal red-and-white candy-striped straws
        drawStraw(LEFT_STRAW, false);
        drawStraw(RIGHT_STRAW, true);

        // Clear tapered glass FRONT rim & glossy specular highlights
        const rimColor = lerpRgba([83, 109, 126, 1], [66, 82, 30, 1], contam);
        ctx.save();
        ctx.strokeStyle = rimColor;
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.moveTo(GLASS.topLeft, GLASS.topY);
        ctx.lineTo(GLASS.botLeft, GLASS.botY);
        ctx.quadraticCurveTo(378, GLASS.botY + 20, GLASS.botRight, GLASS.botY);
        ctx.lineTo(GLASS.topRight, GLASS.topY);
        ctx.stroke();

        // Thick bottom base refraction band
        ctx.fillStyle = lerpRgba([140, 178, 198, 0.36], [96, 114, 46, 0.48], contam);
        ctx.beginPath();
        ctx.ellipse(378, GLASS.botY - 8, 72, 13, 0, 0, Math.PI * 2);
        ctx.fill();

        // Top oval rim
        ctx.fillStyle = lerpRgba([232, 246, 250, 0.25], [148, 172, 86, 0.36], contam);
        ctx.strokeStyle = rimColor;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(378, GLASS.topY, 112, 16, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Crisp vertical white reflection streak on left side of glass
        ctx.fillStyle = 'rgba(255, 255, 255, 0.52)';
        ctx.beginPath();
        ctx.moveTo(GLASS.topLeft + 18, GLASS.topY + 24);
        ctx.lineTo(GLASS.topLeft + 34, GLASS.topY + 24);
        ctx.lineTo(GLASS.botLeft + 26, GLASS.botY - 26);
        ctx.lineTo(GLASS.botLeft + 14, GLASS.botY - 26);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        // Bold white-outlined percentage readout floating right above the glass (exact image position!)
        const displayedPct = lemonClearedRef.current
          ? Math.min(100, Math.round(targetFillRef.current * 100))
          : Math.min(99, Math.floor(targetFillRef.current * 100));
        const pctLabel = `${displayedPct}%`;
        ctx.save();
        ctx.font = "700 66px 'Fredoka', system-ui, sans-serif";
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 12;
        ctx.lineJoin = 'round';
        ctx.strokeStyle = '#18130B';
        ctx.strokeText(pctLabel, 378, 822);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(pctLabel, 378, 822);
        ctx.restore();

        // Splash sparkles
        for (const sp of sim.splashes) {
          ctx.save();
          ctx.globalAlpha = Math.max(0, 1 - sp.life / sp.maxLife);
          ctx.fillStyle = sp.color;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // Active user knife drag preview line!
        if (sim.dragging && sim.dragStart && sim.dragEnd) {
          const danger = sim.flies.some(
            (f) => pointToSegmentDist({ x: f.x, y: f.y }, sim.dragStart!, sim.dragEnd!) < f.r + 7,
          );
          ctx.save();
          // Outer soft glow
          ctx.strokeStyle = danger ? 'rgba(235, 64, 52, 0.38)' : 'rgba(255, 255, 255, 0.55)';
          ctx.lineWidth = 14;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(sim.dragStart.x, sim.dragStart.y);
          ctx.lineTo(sim.dragEnd.x, sim.dragEnd.y);
          ctx.stroke();

          // Crisp dashed slice line
          ctx.strokeStyle = danger ? '#E03C31' : '#1E160A';
          ctx.lineWidth = 5;
          ctx.setLineDash([16, 12]);
          ctx.beginPath();
          ctx.moveTo(sim.dragStart.x, sim.dragStart.y);
          ctx.lineTo(sim.dragEnd.x, sim.dragEnd.y);
          ctx.stroke();

          // Warning ring around any threatened fly
          if (danger) {
            for (const f of sim.flies) {
              if (pointToSegmentDist({ x: f.x, y: f.y }, sim.dragStart, sim.dragEnd) < f.r + 7) {
                ctx.setLineDash([]);
                ctx.strokeStyle = '#E03C31';
                ctx.lineWidth = 4;
                ctx.beginPath();
                ctx.arc(f.x, f.y, f.r + 12, 0, Math.PI * 2);
                ctx.stroke();
              }
            }
          }
          ctx.restore();
        }
      }

      ctx.restore();
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [ensureLemonTexture]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (screenRef.current !== 'PLAYING' || lemonClearedRef.current) return;
    const pt = toVirtual(e.clientX, e.clientY);
    simRef.current.dragging = true;
    simRef.current.dragStart = pt;
    simRef.current.dragEnd = pt;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!simRef.current.dragging) return;
    simRef.current.dragEnd = toVirtual(e.clientX, e.clientY);
  };

  const handlePointerUp = () => {
    const sim = simRef.current;
    if (!sim.dragging || !sim.dragStart || !sim.dragEnd) {
      sim.dragging = false;
      return;
    }
    const a = sim.dragStart;
    const b = sim.dragEnd;
    sim.dragging = false;
    sim.dragStart = null;
    sim.dragEnd = null;
    performSlice(a, b);
  };

  return (
    <div
      className="fixed inset-0 z-50 overflow-hidden select-none touch-none"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
      {/* Shared exact sunlit cream polka-dot kitchen background */}
      <CutLemonScene />

      {/* Live interactive physics canvas */}
      <canvas ref={canvasRef} className="pointer-events-none fixed inset-0 z-10 block" />

      {/* === TITLE / LANDING PAGE (Opens first when user clicks Play!) === */}
      {screen === 'TITLE' && (
        <div
          className="fixed inset-0 z-20 flex flex-col items-center justify-between px-6 pt-[max(34px,env(safe-area-inset-top))] pb-[max(42px,env(safe-area-inset-bottom))]"
          onPointerDown={(e) => e.stopPropagation()}
        >
          {/* Top-left back button */}
          <div className="flex w-full max-w-[440px] items-center justify-between">
            <button
              type="button"
              onClick={onExit}
              aria-label="Back to MINIGO Hub"
              className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-[#FFFDF5]/92 text-[#5E3A10] border-2 border-[#7A4E1A]/40 shadow-md transition-transform active:scale-95"
            >
              <ArrowLeft className="h-5 w-5" strokeWidth={2.6} />
            </button>

            <button
              type="button"
              onClick={() => setSoundEnabled((s) => !s)}
              aria-label={soundEnabled ? 'Mute sound' : 'Enable sound'}
              className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-[#FFFDF5]/92 text-[#5E3A10] border-2 border-[#7A4E1A]/40 shadow-md transition-transform active:scale-95"
            >
              {soundEnabled ? <Volume2 className="h-5 w-5" strokeWidth={2.4} /> : <VolumeX className="h-5 w-5" strokeWidth={2.4} />}
            </button>
          </div>

          {/* Exact "Cut the lemon" title + smiling lemon mascot */}
          <div className="mt-4 flex flex-col items-center text-center">
            <CutLemonLogo />
          </div>

          {/* Spacer so the live bouncing lemon slice shines right in the center! */}
          <div className="flex-1" />

          {/* Bottom PLAY CTA */}
          <div className="flex flex-col items-center gap-3.5">
            <button
              type="button"
              onClick={() => startLevel(1)}
              className="flex h-[62px] min-w-[216px] cursor-pointer items-center justify-center gap-3 rounded-full border-[4px] border-[#5E3709] bg-gradient-to-b from-[#FFE84D] to-[#F7BD22] px-10 text-[24px] font-bold tracking-wide text-[#422503] shadow-[0_7px_0_#7D4B0C,0_14px_26px_rgba(92,54,8,0.28)] transition-transform duration-150 hover:scale-[1.03] active:translate-y-[3px] active:shadow-[0_4px_0_#7D4B0C]"
              style={{ fontFamily: "'Fredoka', system-ui, sans-serif" }}
            >
              <Play className="h-6 w-6 fill-[#422503] text-[#422503]" />
              Play
            </button>

            <div className="rounded-full border-2 border-[#8A5A22]/35 bg-[#FFF9E4]/90 px-4 py-1 text-[13px] font-semibold text-[#663E10] shadow-xs">
              Level {level} · Best Level {bestLevel} · Avoid the flies!
            </div>
          </div>
        </div>
      )}

      {/* === ACTIVE GAMEPLAY HUD (Exact match to attached image!) === */}
      {screen !== 'TITLE' && (
        <div
          className="pointer-events-none fixed inset-x-0 top-0 z-20 flex flex-col items-center px-2.5 pt-[max(22px,env(safe-area-inset-top))] sm:px-5"
          onPointerDown={(e) => e.stopPropagation()}
        >
          {/* Compact top row: Back (left) · "Cut the lemon" + mascot (center) · Restart + Sound (right) */}
          <div className="flex w-full max-w-[460px] items-center justify-between gap-2">
            <div className="pointer-events-auto flex w-[72px] shrink-0 items-center justify-start sm:w-[84px]">
              <button
                type="button"
                onClick={onExit}
                aria-label="Back to MINIGO Hub"
                className="flex h-8 w-8 sm:h-9 sm:w-9 cursor-pointer items-center justify-center rounded-full border-2 border-[#7A4E1A]/45 bg-[#FFFDF5]/92 text-[#5E3A10] shadow-sm transition-transform active:scale-90"
              >
                <ArrowLeft className="h-4 w-4" strokeWidth={2.5} />
              </button>
            </div>

            <div className="flex min-w-0 justify-center">
              <CutLemonLogo compact />
            </div>

            <div className="pointer-events-auto flex w-[72px] shrink-0 items-center justify-end gap-1.5 sm:w-[84px]">
              <button
                type="button"
                onClick={() => startLevel(level)}
                aria-label="Restart level"
                className="flex h-8 w-8 sm:h-9 sm:w-9 cursor-pointer items-center justify-center rounded-full border-2 border-[#7A4E1A]/45 bg-[#FFFDF5]/92 text-[#5E3A10] shadow-sm transition-transform active:scale-90"
              >
                <RotateCcw className="h-3.5 w-3.5 sm:h-4 sm:w-4" strokeWidth={2.5} />
              </button>
              <button
                type="button"
                onClick={() => setSoundEnabled((s) => !s)}
                aria-label={soundEnabled ? 'Mute sound' : 'Enable sound'}
                className="flex h-8 w-8 sm:h-9 sm:w-9 cursor-pointer items-center justify-center rounded-full border-2 border-[#7A4E1A]/45 bg-[#FFFDF5]/92 text-[#5E3A10] shadow-sm transition-transform active:scale-90"
              >
                {soundEnabled ? <Volume2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" strokeWidth={2.5} /> : <VolumeX className="h-3.5 w-3.5 sm:h-4 sm:w-4" strokeWidth={2.5} />}
              </button>
            </div>
          </div>

          {/* Wooden Ribbon Medal Badge ("Cut: N") tucked tightly right below the title */}
          <div className="mt-1.5 flex w-full max-w-[460px] items-center justify-start">
            <div className="relative flex items-center pl-5">
              {/* Golden Rosette Medal with Red Ribbons */}
              <svg
                viewBox="0 0 60 72"
                className="absolute left-0 z-10 h-[48px] w-[40px] drop-shadow-sm"
                aria-hidden="true"
              >
                {/* Red ribbon tails */}
                <path d="M22 44 L14 68 L25 60 L30 68 L31 44 Z" fill="#D64C3F" stroke="#6B2019" strokeWidth="2.8" strokeLinejoin="round" />
                <path d="M38 44 L46 68 L35 60 L30 68 L29 44 Z" fill="#C43E32" stroke="#6B2019" strokeWidth="2.8" strokeLinejoin="round" />
                {/* Golden rosette scallop */}
                <circle cx="30" cy="28" r="21" fill="#E8A917" stroke="#6B4208" strokeWidth="3.5" />
                <circle cx="30" cy="28" r="15" fill="#FDE047" stroke="#C4880D" strokeWidth="2.2" />
                <circle cx="25" cy="23" r="4" fill="#FFF8B8" opacity="0.7" />
              </svg>

              {/* Wooden notch banner */}
              <div
                className="flex h-[34px] items-center rounded-r-[8px] border-[3px] border-[#663B04] bg-gradient-to-b from-[#D7A36B] to-[#BC844A] pl-7 pr-3.5 shadow-[0_3px_0_rgba(102,59,4,0.28)]"
                style={{ fontFamily: "'Fredoka', system-ui, sans-serif" }}
              >
                <span
                  className="text-[19px] font-bold leading-none text-[#FFF9E8] tabular-nums"
                  style={{
                    WebkitTextStroke: '3px #5A3204',
                    paintOrder: 'stroke fill',
                  }}
                >
                  Cut: {cutsMade}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* === WIN OVERLAY === */}
      {screen === 'WIN' && (
        <div
          className="fixed inset-0 z-30 flex items-center justify-center bg-[#3C2606]/35 px-6 backdrop-blur-[2px]"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <div className="w-full max-w-[310px] rounded-[28px] border-[4px] border-[#663B04] bg-[#FFF8E2] p-6 text-center shadow-[0_14px_38px_rgba(68,40,6,0.35)]">
            <p className="text-[12px] font-bold tracking-[0.14em] text-[#B86A0A] uppercase">
              Level {level} Complete
            </p>
            <h2
              className="mt-1 text-[34px] font-bold leading-none text-[#4A2A04]"
              style={{ fontFamily: "'Fredoka', system-ui, sans-serif" }}
            >
              Juicy Cut!
            </h2>

            <div className="my-4 flex items-center justify-center gap-2">
              {[1, 2, 3].map((s) => (
                <Star
                  key={s}
                  className={`h-10 w-10 transition-transform ${
                    s <= starsEarned
                      ? 'fill-[#FDE03B] text-[#7D4B0C] scale-110'
                      : 'fill-[#E6DEC3] text-[#AFA27C]'
                  }`}
                  strokeWidth={2.2}
                />
              ))}
            </div>

            <p className="text-[16px] font-bold text-[#6B420E]">
              Glass filled: {juicePct}% · Cuts: {cutsMade}
            </p>

            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => startLevel(level + 1)}
                className="flex h-12 cursor-pointer items-center justify-center gap-2 rounded-full border-[3px] border-[#5E3709] bg-gradient-to-b from-[#FFE84D] to-[#F7BD22] text-[17px] font-bold text-[#422503] shadow-[0_4px_0_#7D4B0C] transition-transform active:translate-y-[2px]"
                style={{ fontFamily: "'Fredoka', system-ui, sans-serif" }}
              >
                Next Level
              </button>
              <button
                type="button"
                onClick={() => startLevel(level)}
                className="flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#EFE4C3] text-[14px] font-bold text-[#5E3A10] hover:bg-[#E7D8B0]"
              >
                <RotateCcw className="h-4 w-4" />
                Replay
              </button>
            </div>
          </div>
        </div>
      )}

      {/* === FAIL OVERLAY === */}
      {screen === 'FAIL' && (
        <div
          className="fixed inset-0 z-30 flex items-center justify-center bg-[#3C2606]/35 px-6 backdrop-blur-[2px]"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <div className="w-full max-w-[310px] rounded-[28px] border-[4px] border-[#663B04] bg-[#FFF8E2] p-6 text-center shadow-[0_14px_38px_rgba(68,40,6,0.35)]">
            <p className="text-[12px] font-bold tracking-[0.14em] text-[#D14136] uppercase">
              Bzzt! Fly Hit
            </p>
            <h2
              className="mt-1 text-[32px] font-bold leading-tight text-[#4A2A04]"
              style={{ fontFamily: "'Fredoka', system-ui, sans-serif" }}
            >
              {failCause === 'fell' ? 'Fly Fell in Glass!' : 'Oops! Hit a fly!'}
            </h2>
            <p className="mt-2 text-[13.5px] font-medium text-[#6B420E]">
              {failCause === 'fell'
                ? 'Keep the flies on the lemon piece you keep so none fall into the juice!'
                : 'Take your time and slice when the flies pause for 0.5 seconds.'}
            </p>

            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => startLevel(level)}
                className="flex h-12 cursor-pointer items-center justify-center gap-2 rounded-full border-[3px] border-[#5E3709] bg-gradient-to-b from-[#FFE84D] to-[#F7BD22] text-[17px] font-bold text-[#422503] shadow-[0_4px_0_#7D4B0C] transition-transform active:translate-y-[2px]"
                style={{ fontFamily: "'Fredoka', system-ui, sans-serif" }}
              >
                <RotateCcw className="h-4 w-4" />
                Try Again
              </button>
              <button
                type="button"
                onClick={onExit}
                className="flex h-10 cursor-pointer items-center justify-center text-[13.5px] font-semibold text-[#7A5322] hover:text-[#4A2A04]"
              >
                Back to MINIGO
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function lerpNum(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function lerpRgba(
  c1: [number, number, number, number],
  c2: [number, number, number, number],
  t: number,
) {
  const k = Math.max(0, Math.min(1, t));
  const r = Math.round(lerpNum(c1[0], c2[0], k));
  const g = Math.round(lerpNum(c1[1], c2[1], k));
  const b = Math.round(lerpNum(c1[2], c2[2], k));
  const a = lerpNum(c1[3], c2[3], k).toFixed(2);
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}
