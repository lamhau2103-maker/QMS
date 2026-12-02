import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useMotionValue, useSpring, useTransform } from 'motion/react';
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

  // Pull cord spring physics
  const dragY = useMotionValue(0);
  const springY = useSpring(dragY, { stiffness: 360, damping: 16, mass: 0.9 });
  const cordScaleY = useTransform(springY, [0, 90], [1, 1.48]);
  const shadeTilt = useTransform(springY, [0, 90], [0, -2]);

  const isDraggingRef = useRef(false);
  const startYRef = useRef(0);
  const pulledEnoughRef = useRef(false);

  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      if (!isDraggingRef.current) return;
      const delta = Math.max(0, Math.min(90, e.clientY - startYRef.current));
      dragY.set(delta);
      if (delta >= 34) {
        pulledEnoughRef.current = true;
      }
    };

    const handlePointerUp = () => {
      if (!isDraggingRef.current) return;
      isDraggingRef.current = false;
      const currentPull = dragY.get();
      dragY.set(0);
      if (pulledEnoughRef.current || currentPull < 6) {
        if (currentPull < 6) {
          dragY.set(34);
          setTimeout(() => dragY.set(0), 115);
        }
        setIsLightOn((prev) => !prev);
      }
      pulledEnoughRef.current = false;
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [dragY]);

  const handleCordPointerDown = (e: React.PointerEvent) => {
    e.preventDefault();
    isDraggingRef.current = true;
    startYRef.current = e.clientY;
    pulledEnoughRef.current = false;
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

      {/* Subtle floating dust motes illuminated inside the spotlight cone when Light is ON */}
      <div
        className="pointer-events-none fixed inset-0 overflow-hidden z-10"
        style={{ opacity: isLightOn ? 1 : 0, transition: 'opacity 0.6s ease' }}
      >
        <div
          className="bokeh-orb absolute top-[34%] left-[42%] h-36 w-36 rounded-full bg-amber-200/15 blur-2xl"
          style={{ animationDelay: '0s' }}
        />
        <div
          className="bokeh-orb absolute top-[52%] right-[36%] h-44 w-44 rounded-full bg-indigo-400/20 blur-3xl"
          style={{ animationDelay: '-2.5s' }}
        />
        <div
          className="bokeh-orb absolute top-[66%] left-[38%] h-40 w-40 rounded-full bg-pink-400/15 blur-3xl"
          style={{ animationDelay: '-5s' }}
        />
      </div>

      {/* Luxury Ceiling Pendant Lamp & Mechanically Accurate Pull Cord (in top flow) */}
      <div className="relative z-10 flex flex-col items-center shrink-0">
        {/* Woven dark charcoal silk ceiling cable */}
        <div
          className="relative z-30 w-[3px] h-8 sm:h-10 shadow-sm"
          style={{
            background:
              'repeating-linear-gradient(180deg, #1F2937 0px, #1F2937 2px, #0F172A 2px, #0F172A 4px)',
          }}
        />

        {/* Lamp Shade Assembly with gentle spring tilt */}
        <motion.div
          style={{ rotate: shadeTilt, transformOrigin: '50% 0%' }}
          className="relative flex flex-col items-center"
        >
          {/* LAYER 1: Concentrated Warm Golden Bulb Center Bloom */}
          <div
            className="pointer-events-none absolute top-[88px] left-1/2 -translate-x-1/2 w-56 h-36 rounded-full"
            style={{
              opacity: isLightOn ? 0.92 : 0,
              transition: 'opacity 0.6s ease',
              mixBlendMode: 'screen',
              background:
                'radial-gradient(circle at 50% 25%, rgba(254, 240, 138, 0.95) 0%, rgba(245, 158, 11, 0.55) 45%, transparent 75%)',
              filter: 'blur(18px)',
            }}
          />

          {/* LAYER 2: Realistic 45-degree Volumetric Light Cone radiating from lampshade mouth over the Login Form */}
          <div
            className="pointer-events-none absolute top-[102px] left-1/2 -translate-x-1/2 origin-top"
            style={{
              width: '860px',
              height: '740px',
              opacity: isLightOn ? 0.9 : 0,
              transform: isLightOn ? 'scale(1)' : 'scale(0.86)',
              transition: 'opacity 0.6s ease, transform 0.6s ease',
              mixBlendMode: 'screen',
              background:
                'conic-gradient(from 180deg at 50% 0%, transparent 155deg, rgba(254, 240, 138, 0.16) 166deg, rgba(254, 249, 195, 0.36) 180deg, rgba(245, 158, 11, 0.16) 194deg, transparent 205deg)',
              filter: 'blur(28px)',
              maskImage:
                'linear-gradient(to bottom, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.6) 65%, transparent 100%)',
              WebkitMaskImage:
                'linear-gradient(to bottom, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.6) 65%, transparent 100%)',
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
              <linearGradient id="brassCap" x1="88" y1="0" x2="122" y2="0" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#8A6619" />
                <stop offset="32%" stopColor="#F0D27A" />
                <stop offset="55%" stopColor="#D4AF37" />
                <stop offset="82%" stopColor="#AA8220" />
                <stop offset="100%" stopColor="#705110" />
              </linearGradient>

              {/* Matte Deep Navy Velvet Lampshade Exterior */}
              <linearGradient id="navyVelvet" x1="22" y1="30" x2="188" y2="112" gradientUnits="userSpaceOnUse">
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
            <path
              d="M86 10 C86 6 124 6 124 10 L127 24 L83 24 Z"
              fill="url(#brassCap)"
            />
            <rect x="81" y="21" width="48" height="4" rx="2" fill="#E6C767" opacity="0.85" />

            {/* 2. Inner Warm Gold Cavity Opening (seen from below the bell rim) */}
            <path
              d="M22 108 Q105 78 188 108 Q105 136 22 108 Z"
              fill="url(#goldInterior)"
            />

            {/* Soft warm inner glow when ON */}
            {isLightOn && (
              <ellipse
                cx="105"
                cy="108"
                rx="64"
                ry="16"
                fill="#FDE68A"
                opacity="0.48"
              />
            )}

            {/* 3. Inside Socket Base & Frosted Edison Bulb (nestled inside bell opening) */}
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

            {/* 4. Inner-Right Brass Pull-Switch Bracket & Eyelet (attachment point inside dome to the right of bulb) */}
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

            {/* 5. Outer Bell Lampshade Dome (matte navy velvet + 1.5px gold rim, sits ABOVE/BEHIND the open mouth so cord exits cleanly below rim) */}
            <path
              d="M83 24 C66 32 42 62 22 108 Q105 78 188 108 C168 62 144 32 127 24 Z"
              fill="url(#navyVelvet)"
              stroke="#334155"
              strokeWidth="0.8"
            />
            {/* Subtle velvet specular highlight on left shoulder */}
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

          {/* Interactive Beaded Brass Pull Chain & Carved Teardrop Tassel */}
          {/* Positioned accurately at x=132/210 (right=78px from right edge of 210px SVG, i.e. 27px right of center!) and top=101px (inside socket eyelet) */}
          <div
            onPointerDown={handleCordPointerDown}
            role="button"
            tabIndex={0}
            aria-label={isLightOn ? t.pullToTurnOff : t.pullToTurnOn}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setIsLightOn((prev) => !prev);
              }
            }}
            style={{ left: '132px', top: '101px', transform: 'translateX(-50%)' }}
            className="absolute z-30 flex flex-col items-center cursor-grab active:cursor-grabbing group px-4 pb-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 rounded-full"
          >
            {/* Fine Metallic Brass Beaded Chain */}
            <motion.div
              style={{ scaleY: cordScaleY, originY: 0 }}
              className="flex flex-col items-center gap-[2.5px] pt-0.5 pb-0.5"
            >
              {Array.from({ length: 16 }).map((_, idx) => (
                <span
                  key={idx}
                  className="block w-[3.5px] h-[3.5px] rounded-full shadow-[0_0_5px_rgba(212,175,55,0.6)] transition-transform group-hover:scale-110"
                  style={{
                    background: 'radial-gradient(circle at 30% 30%, #FEF08A, #D4AF37 60%, #8A6619)',
                  }}
                />
              ))}
            </motion.div>

            {/* Carved Brass Teardrop Tassel */}
            <motion.div style={{ y: springY }} className="flex flex-col items-center -mt-0.5">
              <svg
                width="18"
                height="28"
                viewBox="0 0 18 28"
                fill="none"
                className="drop-shadow-[0_4px_10px_rgba(212,175,55,0.55)] group-hover:scale-110 transition-transform"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="tasselGrad" x1="2" y1="2" x2="16" y2="26" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#FEF08A" />
                    <stop offset="45%" stopColor="#D4AF37" />
                    <stop offset="100%" stopColor="#78530E" />
                  </linearGradient>
                </defs>
                {/* Top collar ring */}
                <circle cx="9" cy="3" r="2.2" fill="#D4AF37" stroke="#FEF08A" strokeWidth="0.6" />
                {/* Carved teardrop pendant */}
                <path
                  d="M9 5 C12 9 15.5 14.5 15.5 19.2 C15.5 23.2 12.6 26.5 9 26.5 C5.4 26.5 2.5 23.2 2.5 19.2 C2.5 14.5 6 9 9 5 Z"
                  fill="url(#tasselGrad)"
                  stroke="#FDE68A"
                  strokeWidth="0.6"
                />
                {/* Etched mid-band detail */}
                <path d="M3.5 18 Q9 20.5 14.5 18" stroke="#78530E" strokeWidth="0.8" opacity="0.65" />
                <circle cx="7" cy="17" r="1.4" fill="#FFFBEB" opacity="0.55" />
              </svg>
            </motion.div>

            {/* Bilingual Hint Text cleanly beneath tassel */}
            <motion.span
              animate={{ y: [0, 3, 0] }}
              transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
              className={`mt-1.5 text-xs font-semibold tracking-wide whitespace-nowrap transition-colors duration-300 ${
                isLightOn
                  ? 'text-white/90 group-hover:text-white drop-shadow'
                  : 'text-[#F5D061] group-hover:text-[#FEF08A]'
              }`}
            >
              {isLightOn ? t.pullToTurnOff : t.pullToTurnOn}
            </motion.span>
          </div>
        </motion.div>
      </div>

      {/* Organic Blob Glass Sign In Form — Guaranteed 44px+ clearance below pull-cord hint */}
      <AnimatePresence>
        {isLightOn && (
          <motion.div
            key="login-card-wrapper"
            initial={{ opacity: 0, y: 24, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: isLoggingIn ? 1.03 : 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.94 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-20 mt-[198px] sm:mt-[204px] w-full max-w-[440px] flex items-center justify-center"
          >
            {/* LAYER 3A: Indigo-Blue-Pink Neon Spotlight Halo directly behind Form */}
            <div
              className="pointer-events-none absolute -inset-12 rounded-full blur-3xl"
              style={{
                background:
                  'radial-gradient(circle at 50% 45%, rgba(99, 102, 241, 0.72) 0%, rgba(59, 130, 246, 0.56) 42%, rgba(236, 72, 153, 0.52) 72%, transparent 95%)',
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
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="w-4 h-4 rounded accent-cyan-400 cursor-pointer"
                    />
                    <span>{t.rememberMe}</span>
                  </label>
                </div>

                {/* Error Message */}
                <AnimatePresence>
                  {errorMsg && (
                    <motion.div
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className="flex items-start gap-2 rounded-2xl bg-rose-950/70 border border-rose-300/45 px-4 py-2.5 text-xs text-rose-100 shadow-md"
                    >
                      <AlertCircle className="w-4 h-4 shrink-0 text-rose-300 mt-0.5" />
                      <span>{errorMsg}</span>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Pill Submit Button */}
                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={isLoggingIn}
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
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
