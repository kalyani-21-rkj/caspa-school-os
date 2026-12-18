import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  X,
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  RotateCcw,
  SkipBack,
  SkipForward,
  Download,
  Captions,
  BookOpen,
  Clock,
  CheckCircle2,
  Video,
} from 'lucide-react';
import { StudyMaterialChapter, StudyMaterialItem } from '../../types';
import { downloadStudyMaterialPdf } from '../../utils/downloadHelper';

interface VideoLecturePlayerModalProps {
  material: StudyMaterialItem | null;
  allVideoMaterials: StudyMaterialItem[];
  studentName: string;
  onClose: () => void;
  onSelectVideo: (item: StudyMaterialItem) => void;
  onNotify?: (msg: string) => void;
}

function parseDurationSeconds(durationStr: string): number {
  const parts = durationStr.trim().split(':').map((p) => parseInt(p, 10));
  if (parts.length === 2 && !Number.isNaN(parts[0]) && !Number.isNaN(parts[1])) {
    return Math.max(60, parts[0] * 60 + parts[1]);
  }
  if (parts.length === 3 && parts.every((n) => !Number.isNaN(n))) {
    return Math.max(60, parts[0] * 3600 + parts[1] * 60 + parts[2]);
  }
  return 720;
}

function formatSeconds(totalSec: number): string {
  const clamped = Math.max(0, Math.floor(totalSec));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function getDefaultChapters(item: StudyMaterialItem, totalSeconds: number): StudyMaterialChapter[] {
  if (item.chapters && item.chapters.length > 0) {
    return item.chapters;
  }
  return [
    {
      time: '00:00',
      seconds: 0,
      title: 'Concept Introduction & Objectives',
      caption: `Welcome to ${item.title} with ${item.teacher}. Let us outline the core learning outcomes.`,
    },
    {
      time: formatSeconds(Math.floor(totalSeconds * 0.3)),
      seconds: Math.floor(totalSeconds * 0.3),
      title: 'Core Principle & Visual Model',
      caption: 'Examine how key variables interact across the diagram and governing equations.',
    },
    {
      time: formatSeconds(Math.floor(totalSeconds * 0.65)),
      seconds: Math.floor(totalSeconds * 0.65),
      title: 'Worked Example & Key Takeaways',
      caption: 'Apply the formula step-by-step and verify units before exam problem practice.',
    },
  ];
}

export const VideoLecturePlayerModal: React.FC<VideoLecturePlayerModalProps> = ({
  material,
  allVideoMaterials,
  studentName,
  onClose,
  onSelectVideo,
  onNotify,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [showCaptions, setShowCaptions] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [useCanvasFallback, setUseCanvasFallback] = useState(false);

  const totalSeconds = useMemo(
    () => (material ? parseDurationSeconds(material.fileSizeOrDuration) : 720),
    [material]
  );

  const chapters = useMemo(
    () => (material ? getDefaultChapters(material, totalSeconds) : []),
    [material, totalSeconds]
  );

  const activeChapter = useMemo(() => {
    let found = chapters[0];
    for (const ch of chapters) {
      if (currentTime >= ch.seconds) {
        found = ch;
      }
    }
    return found;
  }, [chapters, currentTime]);

  // Reset playback state whenever selected lecture changes
  useEffect(() => {
    if (!material) return;
    setCurrentTime(0);
    setIsPlaying(true);
  }, [material?.id]);

  // Play subtle Web Audio lecture cue on user-triggered start/chapter jump when unmuted
  const playLectureCue = (freq = 523.25) => {
    if (isMuted) return;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') {
        void ctx.resume();
      }
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.035, ctx.currentTime + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.24);
    } catch {
      // Ignore audio restrictions silently
    }
  };

  // Attach canvas stream to the real HTML5 <video> element when no external videoUrl is supplied
  useEffect(() => {
    if (!material || material.videoUrl) return;
    const canvas = canvasRef.current;
    const video = videoRef.current;
    if (!canvas || !video) return;

    const captureFn = (canvas as HTMLCanvasElement & { captureStream?: (fps?: number) => MediaStream }).captureStream;
    if (typeof captureFn !== 'function') {
      setUseCanvasFallback(true);
      return;
    }

    try {
      const stream = captureFn.call(canvas, 30);
      video.srcObject = stream;
      video.muted = true;
      const playPromise = video.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          setUseCanvasFallback(true);
        });
      }
      setUseCanvasFallback(false);
    } catch {
      setUseCanvasFallback(true);
    }

    return () => {
      if (video.srcObject) {
        const tracks = (video.srcObject as MediaStream).getTracks?.() || [];
        tracks.forEach((t) => t.stop());
        video.srcObject = null;
      }
    };
  }, [material?.id, material?.videoUrl]);

  // Sync external videoUrl if one is explicitly provided
  useEffect(() => {
    const video = videoRef.current;
    if (!material?.videoUrl || !video) return;
    video.playbackRate = playbackRate;
    video.muted = isMuted;
    if (isPlaying) {
      void video.play().catch(() => {});
    } else {
      video.pause();
    }
  }, [isPlaying, isMuted, playbackRate, material?.videoUrl]);

  // Advance simulated/streamed lecture timer cleanly
  useEffect(() => {
    if (!material || material.videoUrl || !isPlaying) return;
    let lastTs = performance.now();
    const interval = window.setInterval(() => {
      const now = performance.now();
      const dt = ((now - lastTs) / 1000) * playbackRate;
      lastTs = now;
      setCurrentTime((prev) => {
        const next = prev + dt;
        if (next >= totalSeconds) {
          setIsPlaying(false);
          return totalSeconds;
        }
        return next;
      });
    }, 100);
    return () => window.clearInterval(interval);
  }, [material, isPlaying, playbackRate, totalSeconds]);

  // Render high-DPI educational video frames onto the lecture canvas
  useEffect(() => {
    if (!material || material.videoUrl) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let animPhase = 0;

    const drawFrame = () => {
      if (isPlaying) {
        animPhase += 0.03 * playbackRate;
      }
      const w = canvas.width;
      const h = canvas.height;

      // Studio chalkboard background gradient
      const bgGrad = ctx.createLinearGradient(0, 0, w, h);
      bgGrad.addColorStop(0, '#0B1E33');
      bgGrad.addColorStop(0.55, '#122E4D');
      bgGrad.addColorStop(1, '#0A2239');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      // Subtle blueprint grid
      ctx.strokeStyle = 'rgba(148, 197, 235, 0.07)';
      ctx.lineWidth = 1;
      for (let gx = 0; gx < w; gx += 40) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, h);
        ctx.stroke();
      }
      for (let gy = 0; gy < h; gy += 40) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(w, gy);
        ctx.stroke();
      }

      // Top studio header bar
      ctx.fillStyle = 'rgba(15, 23, 42, 0.62)';
      ctx.fillRect(0, 0, w, 58);
      ctx.fillStyle = '#38BDF8';
      ctx.font = 'bold 13px Inter, system-ui, sans-serif';
      ctx.fillText(`CASPA LECTURE STUDIO  •  ${material.subject.toUpperCase()}`, 28, 24);
      ctx.fillStyle = '#F8FAFC';
      ctx.font = 'bold 17px Inter, system-ui, sans-serif';
      ctx.fillText(material.title, 28, 46);

      // Live / Chapter badge top-right
      ctx.fillStyle = 'rgba(23, 107, 135, 0.9)';
      ctx.fillRect(w - 235, 14, 210, 30);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 12px Inter, system-ui, sans-serif';
      ctx.fillText(`Instructor: ${material.teacher}`, w - 222, 33);

      const t = currentTime;
      const pulse = Math.sin(animPhase + t * 0.4);
      const isChem = material.id === 'sm-2' || material.title.toLowerCase().includes('chem');
      const isThermo = material.id === 'sm-5' || material.title.toLowerCase().includes('thermo');

      // Left Lecture Board Card (Animated Diagram)
      ctx.fillStyle = 'rgba(15, 34, 58, 0.85)';
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
      ctx.lineWidth = 1.5;
      ctx.fillRect(28, 76, 515, 340);
      ctx.strokeRect(28, 76, 515, 340);

      if (isChem) {
        // Chemistry: Burette + Erlenmeyer Flask Titration + Benzene Ring
        ctx.fillStyle = '#7DD3FC';
        ctx.font = 'bold 14px Inter, system-ui, sans-serif';
        ctx.fillText('LABORATORY EXPERIMENT: ACID-BASE TITRATION & AROMATIC RING', 46, 102);

        // Stand & Burette
        ctx.strokeStyle = '#94A3B8';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(110, 125);
        ctx.lineTo(110, 375);
        ctx.moveTo(82, 375);
        ctx.lineTo(175, 375);
        ctx.stroke();

        // Burette tube
        ctx.strokeStyle = '#E2E8F0';
        ctx.lineWidth = 2;
        ctx.strokeRect(142, 130, 18, 120);
        const levelOffset = ((t * 4) % 70);
        ctx.fillStyle = 'rgba(56, 189, 248, 0.55)';
        ctx.fillRect(144, 140 + levelOffset * 0.5, 14, 108 - levelOffset * 0.5);

        // Falling droplet
        const dropY = 258 + ((animPhase * 45) % 44);
        ctx.fillStyle = '#38BDF8';
        ctx.beginPath();
        ctx.arc(151, dropY, 3.2, 0, Math.PI * 2);
        ctx.fill();

        // Erlenmeyer flask
        ctx.strokeStyle = '#E2E8F0';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(140, 298);
        ctx.lineTo(140, 316);
        ctx.lineTo(114, 368);
        ctx.lineTo(188, 368);
        ctx.lineTo(162, 316);
        ctx.lineTo(162, 298);
        ctx.stroke();

        // Titration liquid shifts from clear-blue to phenolphthalein pink near equivalence
        const pinkFactor = Math.max(0, Math.min(1, (Math.sin(animPhase * 0.45) + 1) / 2));
        ctx.fillStyle = `rgba(${Math.round(56 + 188 * pinkFactor)}, ${Math.round(189 - 85 * pinkFactor)}, ${Math.round(248 - 65 * pinkFactor)}, 0.65)`;
        ctx.beginPath();
        ctx.moveTo(123, 350);
        ctx.lineTo(116, 366);
        ctx.lineTo(186, 366);
        ctx.lineTo(179, 350);
        ctx.closePath();
        ctx.fill();

        // Animated Benzene Ring on right side of diagram box
        const cx = 390;
        const cy = 225;
        const radius = 58;
        ctx.strokeStyle = '#34D399';
        ctx.lineWidth = 3;
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const angle = (Math.PI / 3) * i + animPhase * 0.15;
          const vx = cx + radius * Math.cos(angle);
          const vy = cy + radius * Math.sin(angle);
          if (i === 0) ctx.moveTo(vx, vy);
          else ctx.lineTo(vx, vy);
        }
        ctx.closePath();
        ctx.stroke();

        // Inner resonance circle
        ctx.setLineDash([7, 5]);
        ctx.strokeStyle = '#FBBF24';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(cx, cy, 34, animPhase * 0.5, animPhase * 0.5 + Math.PI * 1.85);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = '#E2E8F0';
        ctx.font = 'bold 13px monospace';
        ctx.fillText('M1 · V1  =  M2 · V2', 318, 325);
        ctx.fillStyle = '#94A3B8';
        ctx.font = '12px Inter, system-ui, sans-serif';
        ctx.fillText('CH3COOH + C2H5OH  <=>  Ester + H2O', 282, 350);
        ctx.fillStyle = pinkFactor > 0.55 ? '#F472B6' : '#38BDF8';
        ctx.font = 'bold 12px Inter, system-ui, sans-serif';
        ctx.fillText(
          pinkFactor > 0.55 ? 'Equivalence Point Reached (pH 8.3)' : 'Titrating NaOH (0.10 M)...',
          282,
          376
        );
      } else if (isThermo) {
        // Thermodynamics: Carnot P-V Diagram + Heat Engine Piston
        ctx.fillStyle = '#FBBF24';
        ctx.font = 'bold 14px Inter, system-ui, sans-serif';
        ctx.fillText('CARNOT HEAT ENGINE & P-V INDICATOR CYCLE', 46, 102);

        // Axes
        ctx.strokeStyle = '#94A3B8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(76, 130);
        ctx.lineTo(76, 350);
        ctx.lineTo(316, 350);
        ctx.stroke();
        ctx.fillStyle = '#CBD5E1';
        ctx.font = 'bold 12px Inter, system-ui, sans-serif';
        ctx.fillText('P (atm)', 46, 145);
        ctx.fillText('Volume (V)', 245, 372);

        // Closed Carnot loop
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 3;
        ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
        ctx.beginPath();
        ctx.moveTo(110, 165);
        ctx.quadraticCurveTo(160, 195, 225, 210);
        ctx.quadraticCurveTo(255, 265, 282, 305);
        ctx.quadraticCurveTo(215, 295, 148, 268);
        ctx.quadraticCurveTo(126, 220, 110, 165);
        ctx.fill();
        ctx.stroke();

        // Moving state point along loop
        const loopU = (animPhase * 0.35) % 4;
        let px = 110;
        let py = 165;
        let stageName = '1. Isothermal Expansion (QH)';
        if (loopU < 1) {
          px = 110 + (225 - 110) * loopU;
          py = 165 + (210 - 165) * loopU + Math.sin(loopU * Math.PI) * 10;
          stageName = '1. Isothermal Expansion (QH in)';
        } else if (loopU < 2) {
          const u = loopU - 1;
          px = 225 + (282 - 225) * u;
          py = 210 + (305 - 210) * u;
          stageName = '2. Adiabatic Expansion (Q = 0)';
        } else if (loopU < 3) {
          const u = loopU - 2;
          px = 282 + (148 - 282) * u;
          py = 305 + (268 - 305) * u;
          stageName = '3. Isothermal Compression (QC out)';
        } else {
          const u = loopU - 3;
          px = 148 + (110 - 148) * u;
          py = 268 + (165 - 268) * u;
          stageName = '4. Adiabatic Compression';
        }

        ctx.fillStyle = '#F59E0B';
        ctx.beginPath();
        ctx.arc(px, py, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Right side: Thermal Reservoirs & Animated Piston
        ctx.fillStyle = 'rgba(239, 68, 68, 0.25)';
        ctx.strokeStyle = '#F87171';
        ctx.fillRect(355, 130, 155, 42);
        ctx.strokeRect(355, 130, 155, 42);
        ctx.fillStyle = '#FCA5A5';
        ctx.font = 'bold 12px Inter, system-ui, sans-serif';
        ctx.fillText('Hot Source TH = 600 K', 368, 155);

        // Engine Cylinder
        ctx.strokeStyle = '#E2E8F0';
        ctx.strokeRect(395, 198, 75, 84);
        const pistonY = 215 + ((pulse + 1) / 2) * 28;
        ctx.fillStyle = '#38BDF8';
        ctx.fillRect(397, pistonY, 71, 14);

        // Cold Sink
        ctx.fillStyle = 'rgba(56, 189, 248, 0.2)';
        ctx.strokeStyle = '#38BDF8';
        ctx.fillRect(355, 306, 155, 42);
        ctx.strokeRect(355, 306, 155, 42);
        ctx.fillStyle = '#BAE6FD';
        ctx.fillText('Cold Sink TC = 300 K', 370, 331);

        ctx.fillStyle = '#FDE68A';
        ctx.font = 'bold 12px Inter, system-ui, sans-serif';
        ctx.fillText(stageName, 76, 398);
        ctx.fillStyle = '#34D399';
        ctx.fillText('η = 1 - TC/TH = 50.0%', 356, 398);
      } else {
        // Mathematics / General STEM Interactive Coordinate Board
        ctx.fillStyle = '#38BDF8';
        ctx.font = 'bold 14px Inter, system-ui, sans-serif';
        ctx.fillText('CARTESIAN GRAPHING & FUNCTION ANALYSIS', 46, 102);

        const ox = 285;
        const oy = 275;
        // Axes
        ctx.strokeStyle = '#94A3B8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(65, oy);
        ctx.lineTo(505, oy);
        ctx.moveTo(ox, 130);
        ctx.lineTo(ox, 385);
        ctx.stroke();

        // Parabola y = a(x-h)^2 + k
        ctx.strokeStyle = '#34D399';
        ctx.lineWidth = 3;
        ctx.beginPath();
        for (let sx = -180; sx <= 180; sx += 4) {
          const xNorm = sx / 48;
          const yVal = 0.7 * xNorm * xNorm - 1.8;
          const canvasX = ox + sx;
          const canvasY = oy - yVal * 32;
          if (canvasY >= 125 && canvasY <= 390) {
            if (sx === -180) ctx.moveTo(canvasX, canvasY);
            else ctx.lineTo(canvasX, canvasY);
          }
        }
        ctx.stroke();

        // Animated point sweeping along parabola
        const sweepX = Math.sin(animPhase * 0.65) * 2.2;
        const sweepY = 0.7 * sweepX * sweepX - 1.8;
        const dotX = ox + sweepX * 48;
        const dotY = oy - sweepY * 32;

        ctx.fillStyle = '#FBBF24';
        ctx.beginPath();
        ctx.arc(dotX, dotY, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Roots highlight
        const rootOffset = Math.sqrt(1.8 / 0.7) * 48;
        ctx.fillStyle = '#F472B6';
        ctx.beginPath();
        ctx.arc(ox - rootOffset, oy, 5, 0, Math.PI * 2);
        ctx.arc(ox + rootOffset, oy, 5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#E2E8F0';
        ctx.font = 'bold 13px monospace';
        ctx.fillText('y = 0.7x² - 1.8   |   Δ = b² - 4ac > 0', 48, 396);
      }

      // Right Lecture Panel: Key Notes & Progress
      ctx.fillStyle = 'rgba(15, 34, 58, 0.85)';
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
      ctx.fillRect(560, 76, 372, 340);
      ctx.strokeRect(560, 76, 372, 340);

      ctx.fillStyle = '#38BDF8';
      ctx.font = 'bold 12px Inter, system-ui, sans-serif';
      ctx.fillText('CURRENT LECTURE SEGMENT', 580, 104);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 17px Inter, system-ui, sans-serif';
      const chTitle = activeChapter?.title || material.title;
      ctx.fillText(chTitle.slice(0, 34), 580, 134);

      // Animated audio voiceover waveform bars
      ctx.fillStyle = '#94A3B8';
      ctx.font = '11px Inter, system-ui, sans-serif';
      ctx.fillText(isPlaying ? 'Audio Lecture Active' : 'Lecture Paused', 580, 165);

      for (let b = 0; b < 24; b++) {
        const barH = isPlaying
          ? 6 + Math.abs(Math.sin(animPhase * 2.2 + b * 0.6)) * 22
          : 5;
        ctx.fillStyle = b < 14 ? '#38BDF8' : '#34D399';
        ctx.fillRect(580 + b * 13, 198 - barH / 2, 7, barH);
      }

      // Bullet summary inside right card
      ctx.fillStyle = '#CBD5E1';
      ctx.font = 'bold 12px Inter, system-ui, sans-serif';
      ctx.fillText('Key Concepts on Board:', 580, 244);

      const bullets = isChem
        ? [
            '• Standardize titrant molarity accurately',
            '• Watch meniscus at eye level (25.0 mL)',
            '• Esterification yields fruity aroma + H2O',
            '• Record endpoint volume to ±0.05 mL',
          ]
        : isThermo
        ? [
            '• Reversible cycle maximizes work output',
            '• Isothermal steps occur at constant T',
            '• Adiabatic steps have Q = 0 heat flow',
            '• Efficiency strictly bounded below 100%',
          ]
        : [
            '• Vertex lies on axis x = -b / (2a)',
            '• Discriminant determines real roots',
            '• Substitute intercepts to verify curve',
            '• Practice 5 exam problems after video',
          ];

      ctx.font = '13px Inter, system-ui, sans-serif';
      bullets.forEach((line, idx) => {
        ctx.fillStyle = idx === Math.floor(t / 6) % bullets.length ? '#38BDF8' : '#E2E8F0';
        ctx.fillText(line, 580, 274 + idx * 28);
      });

      // Live Lecture Timecode Pill in bottom-right of board
      ctx.fillStyle = 'rgba(2, 6, 23, 0.72)';
      ctx.fillRect(790, 380, 126, 26);
      ctx.fillStyle = '#38BDF8';
      ctx.font = 'bold 12px monospace';
      ctx.fillText(`${formatSeconds(currentTime)} / ${formatSeconds(totalSeconds)}`, 800, 397);

      // Bottom Caption Strip on canvas when enabled
      if (showCaptions && activeChapter?.caption) {
        ctx.fillStyle = 'rgba(2, 6, 23, 0.84)';
        ctx.fillRect(28, 434, 904, 72);
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
        ctx.strokeRect(28, 434, 904, 72);
        ctx.fillStyle = '#38BDF8';
        ctx.font = 'bold 11px Inter, system-ui, sans-serif';
        ctx.fillText(`CAPTIONS • ${activeChapter.time}`, 44, 456);
        ctx.fillStyle = '#F8FAFC';
        ctx.font = '14px Inter, system-ui, sans-serif';
        ctx.fillText(activeChapter.caption.slice(0, 96), 44, 484);
      }

      rafId = requestAnimationFrame(drawFrame);
    };

    rafId = requestAnimationFrame(drawFrame);
    return () => cancelAnimationFrame(rafId);
  }, [material, isPlaying, playbackRate, currentTime, totalSeconds, showCaptions, activeChapter]);

  // Listen for browser fullscreen exit
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  if (!material) return null;

  const progressPct = Math.min(100, Math.max(0, (currentTime / totalSeconds) * 100));

  const togglePlay = () => {
    if (material.videoUrl && videoRef.current) {
      if (isPlaying) videoRef.current.pause();
      else void videoRef.current.play();
    }
    if (!isPlaying && currentTime >= totalSeconds) {
      setCurrentTime(0);
    }
    if (!isPlaying) playLectureCue(587.33);
    setIsPlaying((prev) => !prev);
  };

  const handleSeek = (seconds: number) => {
    const clamped = Math.max(0, Math.min(totalSeconds, seconds));
    setCurrentTime(clamped);
    if (material.videoUrl && videoRef.current) {
      videoRef.current.currentTime = clamped;
    }
    playLectureCue(523.25);
  };

  const toggleFullscreen = () => {
    const el = containerRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      void el.requestFullscreen?.().catch(() => {});
    } else {
      void document.exitFullscreen?.().catch(() => {});
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={`Video Lecture: ${material.title}`}
    >
      <div
        ref={containerRef}
        className="bg-slate-900 text-white w-full max-w-6xl rounded-2xl border border-slate-700/80 shadow-2xl overflow-hidden flex flex-col max-h-[94vh]"
      >
        {/* Top Modal Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 bg-slate-950 border-b border-slate-800 shrink-0">
          <div className="flex items-center space-x-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-red-600/20 border border-red-500/40 text-red-400 flex items-center justify-center shrink-0">
              <Video className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center space-x-2">
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-sky-500/20 text-sky-300">
                  {material.subject}
                </span>
                <span className="text-[11px] text-slate-400 truncate">
                  {material.teacher} • {material.fileSizeOrDuration}
                </span>
              </div>
              <h2 className="text-sm sm:text-base font-extrabold text-white truncate mt-0.5">
                {material.title}
              </h2>
            </div>
          </div>

          <div className="flex items-center space-x-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                downloadStudyMaterialPdf({
                  title: `${material.title} — Lecture Notes`,
                  subject: material.subject,
                  teacher: material.teacher,
                  format: 'PDF',
                  studentName,
                });
                onNotify?.(`Downloaded lecture notes for ${material.title}`);
              }}
              className="hidden sm:inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-[#176B87] hover:bg-[#12586e] text-white text-xs font-bold transition cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Lecture Notes PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition cursor-pointer"
              aria-label="Close video player"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Main Player + Sidebar */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-3">
          {/* Video Stage & Controls (2 cols) */}
          <div className="lg:col-span-2 flex flex-col bg-black">
            <div className="relative w-full aspect-video bg-[#0B1E33] flex items-center justify-center overflow-hidden">
              {/* Hidden/streamed canvas source when no external MP4 URL is provided */}
              {!material.videoUrl && (
                <canvas
                  ref={canvasRef}
                  width={960}
                  height={540}
                  onClick={togglePlay}
                  className={
                    useCanvasFallback
                      ? 'w-full h-full object-contain cursor-pointer'
                      : 'sr-only'
                  }
                />
              )}

              {/* Real HTML5 Video Element */}
              {(!useCanvasFallback || material.videoUrl) && (
                <video
                  ref={videoRef}
                  src={material.videoUrl || undefined}
                  autoPlay
                  playsInline
                  muted={material.videoUrl ? isMuted : true}
                  onClick={togglePlay}
                  onTimeUpdate={() => {
                    if (material.videoUrl && videoRef.current) {
                      setCurrentTime(videoRef.current.currentTime);
                    }
                  }}
                  onEnded={() => setIsPlaying(false)}
                  className="w-full h-full object-contain cursor-pointer bg-[#0B1E33]"
                />
              )}

              {/* Center Play Overlay when Paused */}
              {!isPlaying && (
                <button
                  type="button"
                  onClick={togglePlay}
                  className="absolute inset-0 flex items-center justify-center bg-black/35 hover:bg-black/45 transition cursor-pointer group"
                  aria-label="Play video lecture"
                >
                  <div className="w-16 h-16 rounded-full bg-red-600 group-hover:bg-red-500 text-white flex items-center justify-center shadow-xl transition transform group-hover:scale-105">
                    {currentTime >= totalSeconds ? (
                      <RotateCcw className="w-7 h-7" />
                    ) : (
                      <Play className="w-7 h-7 fill-current ml-0.5" />
                    )}
                  </div>
                </button>
              )}
            </div>

            {/* Custom Video Control Bar */}
            <div className="bg-slate-950 px-4 py-3 border-t border-slate-800 space-y-2.5">
              {/* Interactive Seek Bar */}
              <div className="flex items-center space-x-3">
                <span className="text-[11px] font-mono text-slate-300 w-11 text-right">
                  {formatSeconds(currentTime)}
                </span>
                <div className="relative flex-1 flex items-center">
                  <input
                    type="range"
                    min={0}
                    max={totalSeconds}
                    step={1}
                    value={Math.floor(currentTime)}
                    onChange={(e) => handleSeek(Number(e.target.value))}
                    aria-label="Seek video timeline"
                    className="w-full accent-red-500 h-1.5 bg-slate-700 rounded-lg cursor-pointer"
                  />
                </div>
                <span className="text-[11px] font-mono text-slate-400 w-11">
                  {formatSeconds(totalSeconds)}
                </span>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center space-x-1.5 sm:space-x-2">
                  <button
                    type="button"
                    onClick={togglePlay}
                    className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold flex items-center space-x-1.5 transition cursor-pointer"
                  >
                    {isPlaying ? (
                      <>
                        <Pause className="w-3.5 h-3.5 fill-current" />
                        <span>Pause</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>{currentTime >= totalSeconds ? 'Replay' : 'Play'}</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSeek(currentTime - 15)}
                    title="Rewind 15 seconds"
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition cursor-pointer"
                  >
                    <SkipBack className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSeek(currentTime + 15)}
                    title="Forward 15 seconds"
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition cursor-pointer"
                  >
                    <SkipForward className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsMuted((m) => !m)}
                    title={isMuted ? 'Unmute audio cues' : 'Mute audio cues'}
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition cursor-pointer"
                  >
                    {isMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4" />}
                  </button>

                  <span className="hidden md:inline-block text-[11px] text-slate-400 ml-1">
                    {Math.round(progressPct)}% watched
                  </span>
                </div>

                <div className="flex items-center space-x-1.5">
                  <button
                    type="button"
                    onClick={() => setShowCaptions((c) => !c)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center space-x-1 transition cursor-pointer ${
                      showCaptions
                        ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
                        : 'bg-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    <Captions className="w-3.5 h-3.5" />
                    <span>CC</span>
                  </button>

                  <div className="flex items-center bg-slate-800 rounded-lg p-0.5">
                    {[1, 1.25, 1.5, 2].map((rate) => (
                      <button
                        key={rate}
                        type="button"
                        onClick={() => setPlaybackRate(rate)}
                        className={`px-2 py-1 rounded-md text-[11px] font-bold transition cursor-pointer ${
                          playbackRate === rate
                            ? 'bg-[#176B87] text-white'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        {rate}x
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={toggleFullscreen}
                    title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition cursor-pointer"
                  >
                    {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>

            {/* Lecture Summary Banner below video */}
            <div className="p-4 bg-slate-900 border-t border-slate-800 text-xs text-slate-300 space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-bold text-white flex items-center space-x-1.5">
                  <BookOpen className="w-3.5 h-3.5 text-sky-400" />
                  <span>Lecture Overview</span>
                </span>
                <span className="text-[11px] text-slate-400">Uploaded {material.uploadedDate}</span>
              </div>
              <p className="text-slate-400 leading-relaxed">
                {material.description ||
                  `Recorded classroom lecture on ${material.title} presented by ${material.teacher} for ${material.subject} students.`}
              </p>
            </div>
          </div>

          {/* Right Sidebar: Chapters & Up Next */}
          <div className="bg-slate-900 border-t lg:border-t-0 lg:border-l border-slate-800 p-4 flex flex-col justify-between space-y-5 overflow-y-auto">
            <div className="space-y-3">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-400 flex items-center space-x-1.5">
                <Clock className="w-3.5 h-3.5 text-sky-400" />
                <span>Lecture Chapters ({chapters.length})</span>
              </h3>

              <div className="space-y-2">
                {chapters.map((ch) => {
                  const isCurrent = activeChapter?.time === ch.time;
                  const isCompleted = currentTime > ch.seconds + 30;
                  return (
                    <button
                      key={ch.time}
                      type="button"
                      onClick={() => {
                        handleSeek(ch.seconds);
                        setIsPlaying(true);
                      }}
                      className={`w-full text-left p-3 rounded-xl border transition cursor-pointer ${
                        isCurrent
                          ? 'bg-sky-500/15 border-sky-400/50 text-white'
                          : 'bg-slate-800/70 border-slate-800 hover:border-slate-600 text-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-950 text-sky-300">
                          {ch.time}
                        </span>
                        {isCurrent ? (
                          <span className="text-[10px] font-bold text-sky-300">Playing</span>
                        ) : isCompleted ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                        ) : null}
                      </div>
                      <p className="text-xs font-bold mt-1.5 leading-snug">{ch.title}</p>
                      {ch.caption && (
                        <p className="text-[11px] text-slate-400 mt-1 line-clamp-2">{ch.caption}</p>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Other Video Lectures */}
            {allVideoMaterials.length > 1 && (
              <div className="space-y-2.5 pt-3 border-t border-slate-800">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                  More Video Lectures
                </h3>
                <div className="space-y-2">
                  {allVideoMaterials
                    .filter((v) => v.id !== material.id)
                    .map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => onSelectVideo(v)}
                        className="w-full text-left p-2.5 rounded-xl bg-slate-800/60 hover:bg-slate-800 border border-slate-800 hover:border-slate-600 flex items-center space-x-3 transition cursor-pointer"
                      >
                        <div className="w-8 h-8 rounded-lg bg-red-600/20 text-red-400 flex items-center justify-center shrink-0">
                          <Play className="w-3.5 h-3.5 fill-current" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-white truncate">{v.title}</p>
                          <p className="text-[11px] text-slate-400 truncate">
                            {v.subject} • {v.fileSizeOrDuration}
                          </p>
                        </div>
                      </button>
                    ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
