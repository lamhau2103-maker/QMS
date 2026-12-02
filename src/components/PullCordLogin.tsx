import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { AlertCircle, Eye, EyeOff, Lock, User } from 'lucide-react';
import { Language, TRANSLATIONS } from '../i18n/translations';
import { LanguageSwitcher, ThaiVietLogo } from './BrandAssets';

interface PullCordLoginProps {
  lang: Language;
  onChangeLang: (lang: Language) => void;
  onLoginSuccess: () => void;
  initialLightOn?: boolean;
}

const REMEMBER_STORAGE_KEY = 'qms_vn_2027_remember_id';
const MAX_PULL_OFFSET = 64;
const TRIGGER_PULL_THRESHOLD = 28;
const SPARE_BEAD_COUNT = 12;
const VISIBLE_BEAD_COUNT = 16;
const TOTAL_BEAD_COUNT = SPARE_BEAD_COUNT + VISIBLE_BEAD_COUNT;

const CHAIN_BEADS = Array.from({ length: TOTAL_BEAD_COUNT }, (_, idx) => idx);

export const PullCordLogin: React.FC<PullCordLoginProps> = ({
  lang,
  onChangeLang,
  onLoginSuccess,
  initialLightOn = false,
}) => {
  const t = TRANSLATIONS[lang].login;
  const [isLightOn, setIsLightOn] = useState<boolean>(initialLightOn);
  const [username, setUsername] = useState<string>(() => {
    try {
      return localStorage.getItem(REMEMBER_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });
  const [password, setPassword] = useState<string>('');
  const [rememberMe, setRememberMe] = useState<boolean>(() => {
    try {
      return Boolean(localStorage.getItem(REMEMBER_STORAGE_KEY));
    } catch {
      return false;
    }
  });
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [shakeKey, setShakeKey] = useState<number>(0);
  const [isLoggingIn, setIsLoggingIn] = useState<boolean>(false);

  // Zero-reflow GPU pull-cord physics state
  const [pullOffset, setPullOffset] = useState<number>(0);
  const [isDraggingCord, setIsDraggingCord] = useState<boolean>(false);

  const isDraggingRef = useRef(false);
  const startYRef = useRef(0);
  const currentPullRef = useRef(0);
  const clickReleaseTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const clearClickTimer = () => {
      if (clickReleaseTimerRef.current !== null) {
        window.clearTimeout(clickReleaseTimerRef.current);
        clickReleaseTimerRef.current = null;
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (!isDraggingRef.current) return;
      const delta = Math.max(0, Math.min(MAX_PULL_OFFSET, e.clientY - startYRef.current));
      currentPullRef.current = delta;
      setPullOffset(delta);
    };

    const handlePointerUp = () => {
      if (!isDraggingRef.current) return;
      isDraggingRef.current = false;
      const pulled = currentPullRef.current;
      currentPullRef.current = 0;

      if (pulled < 6) {
        // Quick click/tap: snappy pull pulse -> spring back with 500ms cubic-bezier
        setIsDraggingCord(false);
        setPullOffset(32);
        setIsLightOn((prev) => !prev);
        clearClickTimer();
        clickReleaseTimerRef.current = window.setTimeout(() => {
          setPullOffset(0);
        }, 90);
        return;
      }

      setIsDraggingCord(false);
      setPullOffset(0);
      if (pulled >= TRIGGER_PULL_THRESHOLD) {
        setIsLightOn((prev) => !prev);
      }
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    return () => {
      clearClickTimer();
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, []);

  const handleCordPointerDown = (e: React.PointerEvent) => {
    e.preventDefault();
    if (clickReleaseTimerRef.current !== null) {
      window.clearTimeout(clickReleaseTimerRef.current);
      clickReleaseTimerRef.current = null;
    }
    isDraggingRef.current = true;
    startYRef.current = e.clientY;
    currentPullRef.current = 0;
    setIsDraggingCord(true);
  };

  const handleToggleViaKeyboard = () => {
    setIsDraggingCord(false);
    setPullOffset(32);
    setIsLightOn((prev) => !prev);
    if (clickReleaseTimerRef.current !== null) {
      window.clearTimeout(clickReleaseTimerRef.current);
    }
    clickReleaseTimerRef.current = window.setTimeout(() => {
      setPullOffset(0);
    }, 90);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isLightOn) return;

    const cleanId = username.trim().toLowerCase();
    if (cleanId !== 'qms' || password !== 'qmstvc') {
      setErrorMsg(t.errorInvalid);
      setShakeKey((k) => k + 1);
      return;
    }

    setErrorMsg('');
    try {
      if (rememberMe) {
        localStorage.setItem(REMEMBER_STORAGE_KEY, username.trim());
      } else {
        localStorage.removeItem(REMEMBER_STORAGE_KEY);
      }
    } catch {
      // ignore storage errors
    }

    setIsLoggingIn(true);
    setTimeout(() => {
      onLoginSuccess();
    }, 450);
  };

  // Gentle lampshade tilt driven solely by pullOffset via GPU transform
  const shadeTiltDeg = -((pullOffset / MAX_PULL_OFFSET) * 2.2);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.03 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      className="relative min-h-screen w-full overflow-x-hidden select-none flex flex-col items-center justify-start px-4 pb-12"
      style={{
        background:
          'radial-gradient(ellipse 85% 65% at 50% 8%, #0F1629 0%, #090D18 52%, #060911 100%)',
      }}
    >
      {/* Subtle 4-corner atmospheric vignette so room edges stay deep dark */}
      <div
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background:
            'radial-gradient(circle at 50% 42%, transparent 32%, rgba(4, 6, 12, 0.72) 78%, rgba(2, 4, 9, 0.94) 100%)',
        }}
      />

      {/* Top-Right Bilingual Language Switcher */}
      <div className="fixed top-4 right-4 sm:top-6 sm:right-6 z-40">
        <LanguageSwitcher lang={lang} onChangeLang={onChangeLang} theme="dark" />
      </div>

      {/* Pre-rendered feathered dust motes (no live CSS blur filters) */}
      <div
        className="pointer-events-none fixed inset-0 overflow-hidden z-10"
        style={{
          opacity: isLightOn ? 1 : 0,
          transition: 'opacity 650ms cubic-bezier(0.16, 1, 0.3, 1)',
          willChange: 'opacity',
        }}
      >
        <div
          className="bokeh-orb absolute top-[32%] left-[38%] h-52 w-52 rounded-full"
          style={{
            animationDelay: '0s',
            background:
              'radial-gradient(circle, rgba(254, 240, 138, 0.16) 0%, rgba(254, 240, 138, 0.04) 48%, transparent 74%)',
          }}
        />
        <div
          className="bokeh-orb absolute top-[48%] right-[32%] h-64 w-64 rounded-full"
          style={{
            animationDelay: '-2.5s',
            background:
              'radial-gradient(circle, rgba(129, 140, 248, 0.2) 0%, rgba(129, 140, 248, 0.05) 48%, transparent 74%)',
          }}
        />
        <div
          className="bokeh-orb absolute top-[62%] left-[34%] h-56 w-56 rounded-full"
          style={{
            animationDelay: '-5s',
            background:
              'radial-gradient(circle, rgba(244, 114, 182, 0.16) 0%, rgba(244, 114, 182, 0.04) 48%, transparent 74%)',
          }}
        />
      </div>

      {/* Luxury Ceiling Pendant Lamp & Mechanically Accurate Pull Cord */}
      <div className="relative z-10 flex flex-col items-center shrink-0">
        {/* Woven dark charcoal silk ceiling cable */}
        <div
          className="relative z-30 w-[3px] h-8 sm:h-10 shadow-sm"
          style={{
            background:
              'repeating-linear-gradient(180deg, #1F2937 0px, #1F2937 2px, #0F172A 2px, #0F172A 4px)',
          }}
        />

        {/* Lamp Shade Assembly with GPU-accelerated spring tilt */}
        <div
          style={{
            transform: `rotate(${shadeTiltDeg}deg)`,
            transformOrigin: 'top center',
            willChange: 'transform',
            transition: isDraggingCord
              ? 'none'
              : 'transform 500ms cubic-bezier(0.34, 1.56, 0.64, 1)',
          }}
          className="relative flex flex-col items-center"
        >
          {/* PRE-RENDERED LAYER 1: Concentrated Warm Golden Bulb Center Bloom (no filter: blur) */}
          <div
            className="pointer-events-none absolute top-[82px] left-1/2 w-72 h-44 rounded-full"
            style={{
              opacity: isLightOn ? 0.95 : 0,
              transform: isLightOn
                ? 'translate3d(-50%, 0, 0) scale3d(1, 1, 1)'
                : 'translate3d(-50%, 0, 0) scale3d(0.92, 0.92, 1)',
              transformOrigin: 'top center',
              willChange: 'opacity, transform',
              transition:
                'opacity 650ms cubic-bezier(0.16, 1, 0.3, 1), transform 650ms cubic-bezier(0.16, 1, 0.3, 1)',
              mixBlendMode: 'screen',
              background:
                'radial-gradient(ellipse 52% 52% at 50% 34%, rgba(254, 249, 195, 0.88) 0%, rgba(253, 224, 71, 0.44) 36%, rgba(245, 158, 11, 0.16) 66%, transparent 94%)',
            }}
          />

          {/* PRE-RENDERED LAYER 2: Feathered 45-degree Volumetric Spotlight Cone (no dynamic blur) */}
          <div
            className="pointer-events-none absolute top-[102px] left-1/2"
            style={{
              width: '880px',
              height: '760px',
              opacity: isLightOn ? 1 : 0,
              transform: isLightOn
                ? 'translate3d(-50%, 0, 0) scale3d(1, 1, 1)'
                : 'translate3d(-50%, 0, 0) scale3d(0.92, 0.92, 1)',
              transformOrigin: 'top center',
              willChange: 'opacity, transform',
              transition:
                'opacity 650ms cubic-bezier(0.16, 1, 0.3, 1), transform 650ms cubic-bezier(0.16, 1, 0.3, 1)',
              mixBlendMode: 'screen',
              background: [
                'radial-gradient(ellipse 46% 52% at 50% 6%, rgba(254, 240, 138, 0.28) 0%, rgba(245, 158, 11, 0.11) 48%, transparent 86%)',
                'conic-gradient(from 180deg at 50% 0%, transparent 144deg, rgba(254, 240, 138, 0.05) 156deg, rgba(254, 249, 195, 0.22) 172deg, rgba(254, 249, 195, 0.3) 180deg, rgba(254, 249, 195, 0.22) 188deg, rgba(245, 158, 11, 0.05) 204deg, transparent 216deg)',
              ].join(', '),
              maskImage:
                'radial-gradient(ellipse 68% 92% at 50% 0%, rgba(0,0,0,0.98) 0%, rgba(0,0,0,0.62) 56%, transparent 98%)',
              WebkitMaskImage:
                'radial-gradient(ellipse 68% 92% at 50% 0%, rgba(0,0,0,0.98) 0%, rgba(0,0,0,0.62) 56%, transparent 98%)',
            }}
          />

          {/* Luxury SVG Pendant Lamp (210x138) */}
          <svg
            width="210"
            height="138"
            viewBox="0 0 210 138"
            fill="none"
            className="relative z-30 drop-shadow-[0_18px_32px_rgba(0,0,0,0.65)]"
            aria-hidden="true"
          >
            <defs>
              {/* Brushed Brass Hardware */}
              <linearGradient
                id="brassCap"
                x1="88"
                y1="0"
                x2="122"
                y2="0"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor="#8A6619" />
                <stop offset="32%" stopColor="#F0D27A" />
                <stop offset="55%" stopColor="#D4AF37" />
                <stop offset="82%" stopColor="#AA8220" />
                <stop offset="100%" stopColor="#705110" />
              </linearGradient>

              {/* Matte Deep Navy Velvet Lampshade Exterior */}
              <linearGradient
                id="navyVelvet"
                x1="22"
                y1="30"
                x2="188"
                y2="112"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor="#0F172A" />
                <stop offset="38%" stopColor="#1E293B" />
                <stop offset="72%" stopColor="#111827" />
                <stop offset="100%" stopColor="#090D16" />
              </linearGradient>

              {/* Warm Gold Interior Lining */}
              <radialGradient id="goldInterior" cx="50%" cy="38%" r="65%">
                <stop offset="0%" stopColor={isLightOn ? '#FEF3C7' : '#D97706'} />
                <stop offset="52%" stopColor={isLightOn ? '#F59E0B' : '#92400E'} />
                <stop offset="100%" stopColor={isLightOn ? '#B45309' : '#451A03'} />
              </radialGradient>

              {/* Frosted Edison Bulb Glow */}
              <radialGradient id="edisonBulb" cx="50%" cy="45%" r="55%">
                <stop offset="0%" stopColor={isLightOn ? '#FFFFFF' : '#475569'} />
                <stop offset="55%" stopColor={isLightOn ? '#FDE68A' : '#334155'} />
                <stop offset="100%" stopColor={isLightOn ? '#F59E0B' : '#1E293B'} />
              </radialGradient>
            </defs>

            {/* 1. Brushed Brass Cord Grip & Socket Cap */}
            <rect x="98" y="0" width="14" height="8" rx="3" fill="url(#brassCap)" />
            <path d="M86 10 C86 6 124 6 124 10 L127 24 L83 24 Z" fill="url(#brassCap)" />
            <rect x="81" y="21" width="48" height="4" rx="2" fill="#E6C767" opacity="0.85" />

            {/* 2. Inner Warm Gold Cavity Opening */}
            <path d="M22 108 Q105 78 188 108 Q105 136 22 108 Z" fill="url(#goldInterior)" />

            {/* Soft warm inner glow when ON */}
            <ellipse
              cx="105"
              cy="108"
              rx="64"
              ry="16"
              fill="#FDE68A"
              style={{
                opacity: isLightOn ? 0.48 : 0,
                transition: 'opacity 400ms ease',
              }}
            />

            {/* 3. Inside Socket Base & Frosted Edison Bulb */}
            <rect x="97" y="88" width="16" height="8" rx="2" fill="url(#brassCap)" />
            <path
              d="M99 95 C95 99 92 104 92 110 C92 118 98 123 105 123 C112 123 118 118 118 110 C118 104 115 99 111 95 Z"
              fill="url(#edisonBulb)"
              stroke={isLightOn ? '#FEF08A' : '#475569'}
              strokeWidth="1"
            />
            {/* Edison Filament */}
            <path
              d="M101 102 L103 111 L105 106 L107 111 L109 102"
              stroke={isLightOn ? '#FFFBEB' : '#64748B'}
              strokeWidth="1.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* 4. Inner-Right Brass Pull-Switch Bracket & Eyelet */}
            <path
              d="M113 92 L134 95 L134 100 L128 100"
              stroke="url(#brassCap)"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <circle
              cx="132"
              cy="101"
              r="3"
              fill="#D4AF37"
              stroke="#705110"
              strokeWidth="0.9"
            />

            {/* 5. Outer Bell Lampshade Dome */}
            <path
              d="M83 24 C66 32 42 62 22 108 Q105 78 188 108 C168 62 144 32 127 24 Z"
              fill="url(#navyVelvet)"
              stroke="#334155"
              strokeWidth="0.8"
            />
            {/* Subtle velvet specular highlight */}
            <path
              d="M84 30 C69 40 50 66 34 100"
              stroke="rgba(148,163,184,0.18)"
              strokeWidth="3"
              strokeLinecap="round"
            />
            {/* 1.5px Fine Brass Gold Trim along front bottom rim */}
            <path
              d="M22 108 Q105 78 188 108"
              stroke="#D4AF37"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            {/* Subtle gold trim along back bottom rim */}
            <path
              d="M22 108 Q105 136 188 108"
              stroke="#B48A26"
              strokeWidth="1.2"
              opacity="0.85"
            />
          </svg>

          {/* Zero-Reflow Beaded Brass Pull Chain & Tassel Clip Window anchored at eyelet (132px, 101px) */}
          <div
            style={{ left: '132px', top: '101px', transform: 'translateX(-50%)' }}
            className="absolute z-30 h-[220px] w-[220px] overflow-hidden pointer-events-none flex justify-center"
          >
            <div
              onPointerDown={handleCordPointerDown}
              role="button"
              tabIndex={0}
              aria-label={isLightOn ? t.pullToTurnOff : t.pullToTurnOn}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleToggleViaKeyboard();
                }
              }}
              style={{
                transform: `translate3d(0, ${pullOffset}px, 0)`,
                willChange: 'transform',
                transition: isDraggingCord
                  ? 'none'
                  : 'transform 500ms cubic-bezier(0.34, 1.56, 0.64, 1)',
              }}
              className="pointer-events-auto flex flex-col items-center cursor-grab active:cursor-grabbing group px-6 pb-4 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 rounded-full"
            >
              {/* Pre-built max-length brass beaded chain: top spare beads emerge smoothly from eyelet */}
              <div
                className="flex flex-col items-center gap-[2.5px] pb-0.5"
                style={{ marginTop: `${-(SPARE_BEAD_COUNT * 6)}px` }}
              >
                {CHAIN_BEADS.map((idx) => (
                  <span
                    key={idx}
                    className="block w-[3.5px] h-[3.5px] rounded-full shadow-[0_0_5px_rgba(212,175,55,0.6)] transition-transform group-hover:scale-110"
                    style={{
                      background:
                        'radial-gradient(circle at 30% 30%, #FEF08A, #D4AF37 60%, #8A6619)',
                    }}
                  />
                ))}
              </div>

              {/* Carved Brass Teardrop Tassel */}
              <div className="flex flex-col items-center -mt-0.5">
                <svg
                  width="18"
                  height="28"
                  viewBox="0 0 18 28"
                  fill="none"
                  className="drop-shadow-[0_4px_10px_rgba(212,175,55,0.55)] group-hover:scale-110 transition-transform"
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient
                      id="tasselGrad"
                      x1="2"
                      y1="2"
                      x2="16"
                      y2="26"
                      gradientUnits="userSpaceOnUse"
                    >
                      <stop offset="0%" stopColor="#FEF08A" />
                      <stop offset="45%" stopColor="#D4AF37" />
                      <stop offset="100%" stopColor="#78530E" />
                    </linearGradient>
                  </defs>
                  <circle
                    cx="9"
                    cy="3"
                    r="2.2"
                    fill="#D4AF37"
                    stroke="#FEF08A"
                    strokeWidth="0.6"
                  />
                  <path
                    d="M9 5 C12 9 15.5 14.5 15.5 19.2 C15.5 23.2 12.6 26.5 9 26.5 C5.4 26.5 2.5 23.2 2.5 19.2 C2.5 14.5 6 9 9 5 Z"
                    fill="url(#tasselGrad)"
                    stroke="#FDE68A"
                    strokeWidth="0.6"
                  />
                  <path
                    d="M3.5 18 Q9 20.5 14.5 18"
                    stroke="#78530E"
                    strokeWidth="0.8"
                    opacity="0.65"
                  />
                  <circle cx="7" cy="17" r="1.4" fill="#FFFBEB" opacity="0.55" />
                </svg>
              </div>

              {/* Bilingual Hint Text cleanly beneath tassel */}
              <span
                className={`cord-hint-float mt-1.5 text-xs font-semibold tracking-wide whitespace-nowrap transition-colors duration-300 ${
                  isLightOn
                    ? 'text-white/90 group-hover:text-white drop-shadow'
                    : 'text-[#F5D061] group-hover:text-[#FEF08A]'
                }`}
              >
                {isLightOn ? t.pullToTurnOff : t.pullToTurnOn}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Pre-mounted Organic Blob Glass Sign In Form (Zero DOM Mount Lag, 120ms Staggered Reveal) */}
      <div
        aria-hidden={!isLightOn}
        style={{
          opacity: isLightOn ? 1 : 0,
          transform: isLightOn
            ? isLoggingIn
              ? 'translate3d(0, 0, 0) scale(1.03)'
              : 'translate3d(0, 0, 0) scale(1)'
            : 'translate3d(0, 24px, 0) scale(0.96)',
          pointerEvents: isLightOn ? 'auto' : 'none',
          willChange: 'opacity, transform',
          transition: isLightOn
            ? 'opacity 600ms ease 120ms, transform 650ms cubic-bezier(0.16, 1, 0.3, 1) 120ms'
            : 'opacity 450ms ease 0ms, transform 500ms cubic-bezier(0.16, 1, 0.3, 1) 0ms',
        }}
        className="relative z-20 mt-[198px] sm:mt-[204px] w-full max-w-[440px] flex items-center justify-center"
      >
        {/* PRE-RENDERED LAYER 3A: Feathered Indigo-Blue-Pink Spotlight Halo (no blur-3xl) */}
        <div
          className="pointer-events-none absolute -inset-16 rounded-full"
          style={{
            background:
              'radial-gradient(ellipse 68% 64% at 50% 48%, rgba(99, 102, 241, 0.56) 0%, rgba(59, 130, 246, 0.42) 38%, rgba(236, 72, 153, 0.34) 64%, transparent 88%)',
          }}
        />

        {/* LAYER 3B: Organic Blob Purple/Pink Ambient Rim */}
        <div className="organic-blob-back absolute -inset-5 pointer-events-none" />

        {/* Layer 2 Glass Card with Warm Golden Top Spotlight Kiss */}
        <div
          key={shakeKey}
          className={`organic-blob-front relative w-full px-8 sm:px-11 pt-16 pb-10 text-white ${
            errorMsg ? 'animate-shake' : ''
          }`}
        >
          {/* Warm golden spotlight sheen kissing the top of the card & logo */}
          <div
            className="pointer-events-none absolute inset-0 rounded-[inherit]"
            style={{
              background:
                'radial-gradient(ellipse 75% 42% at 50% 0%, rgba(254, 240, 138, 0.34) 0%, rgba(245, 158, 11, 0.12) 45%, transparent 78%)',
            }}
          />

          {/* Protruding Top Pure White 3D Glossy Orb with Warm Spotlight Rim */}
          <div
            className="absolute -top-12 left-1/2 -translate-x-1/2 w-24 h-24 rounded-full flex items-center justify-center ring-4 ring-amber-100/75 p-2 z-10"
            style={{
              background: 'radial-gradient(circle at 42% 20%, #ffffff 0%, #fffbeb 48%, #e2e8f0 100%)',
              boxShadow:
                '0 0 36px rgba(254, 240, 138, 0.65), 0 18px 40px -6px rgba(15,23,42,0.55), inset 0 3px 4px rgba(255,255,255,1), inset 0 -4px 8px rgba(148,163,184,0.25)',
            }}
          >
            <ThaiVietLogo variant="stacked" />
          </div>

          {/* Heading */}
          <div className="relative text-center mb-6">
            <h1 className="font-display text-3xl font-extrabold tracking-tight text-white drop-shadow-md">
              {t.title}
            </h1>
            <p className="mt-1.5 text-xs font-medium text-white/90 tracking-wide">
              {t.subtitle}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* ID / Username Field */}
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 shrink-0 rounded-2xl bg-gradient-to-br from-cyan-300 via-blue-500 to-purple-600 flex items-center justify-center shadow-[0_10px_22px_-4px_rgba(37,99,235,0.55),inset_0_2px_2px_rgba(255,255,255,0.65)] border border-white/40">
                <User className="w-5 h-5 text-white drop-shadow-sm" />
              </div>
              <input
                type="text"
                value={username}
                disabled={!isLightOn || isLoggingIn}
                onChange={(e) => {
                  setUsername(e.target.value);
                  if (errorMsg) setErrorMsg('');
                }}
                placeholder={t.idPlaceholder}
                autoComplete="username"
                aria-label={t.idPlaceholder}
                className="w-full h-11 px-5 rounded-full bg-white/20 border border-white/75 text-white placeholder-white/80 text-sm font-medium focus:outline-none focus:bg-white/30 focus:border-white transition-all shadow-[inset_0_2px_6px_rgba(15,23,42,0.18),0_4px_14px_rgba(15,23,42,0.12)]"
              />
            </div>

            {/* Password Field */}
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 shrink-0 rounded-2xl bg-gradient-to-br from-blue-400 via-indigo-500 to-fuchsia-600 flex items-center justify-center shadow-[0_10px_22px_-4px_rgba(147,51,234,0.55),inset_0_2px_2px_rgba(255,255,255,0.65)] border border-white/40">
                <Lock className="w-5 h-5 text-white drop-shadow-sm" />
              </div>
              <div className="relative w-full">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  disabled={!isLightOn || isLoggingIn}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errorMsg) setErrorMsg('');
                  }}
                  placeholder={t.passwordPlaceholder}
                  autoComplete="current-password"
                  aria-label={t.passwordPlaceholder}
                  className="w-full h-11 pl-5 pr-11 rounded-full bg-white/15 border border-white/70 text-white placeholder-white/75 text-sm font-medium focus:outline-none focus:bg-white/25 focus:border-white transition-all shadow-inner"
                />
                <button
                  type="button"
                  disabled={!isLightOn || isLoggingIn}
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? t.hidePassword : t.showPassword}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-white/80 hover:text-white transition-colors rounded-full cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Remember Me */}
            <div className="flex items-center justify-between pt-1 px-1">
              <label className="inline-flex items-center gap-2.5 cursor-pointer text-xs font-medium text-white/90 hover:text-white">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  disabled={!isLightOn || isLoggingIn}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded accent-cyan-400 cursor-pointer"
                />
                <span>{t.rememberMe}</span>
              </label>
            </div>

            {/* Error Message */}
            {errorMsg && (
              <div className="flex items-start gap-2 rounded-2xl bg-rose-950/70 border border-rose-300/45 px-4 py-2.5 text-xs text-rose-100 shadow-md">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-300 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Pill Submit Button */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={!isLightOn || isLoggingIn}
                className="w-full h-12 rounded-full font-display font-bold text-sm tracking-widest text-white uppercase shadow-[0_12px_28px_rgba(217,70,239,0.42)] hover:shadow-[0_16px_36px_rgba(6,182,212,0.55)] hover:scale-[1.025] active:scale-[0.985] transition-all duration-200 cursor-pointer border border-white/35"
                style={{
                  background: 'linear-gradient(90deg, #06B6D4 0%, #6366F1 50%, #D946EF 100%)',
                }}
              >
                {isLoggingIn ? t.submittingBtn : t.submitBtn}
              </button>
            </div>
          </form>
        </div>
      </div>
    </motion.div>
  );
};
