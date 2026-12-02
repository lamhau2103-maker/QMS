import React from 'react';
import { Language } from '../i18n/translations';

export const THAI_VIET_LOGO_PATH =
  '/assets/aistudio/23-logo-thai-viet-corporation-removebg-preview__1__370dbc13.png';

/**
 * Uploaded Thai Viet Corporation Logo Image (Blue Lotus + Red Wordmark)
 */
export const ThaiVietLotusSvg: React.FC<{ className?: string }> = ({
  className = 'w-10 h-8',
}) => (
  <img
    src={THAI_VIET_LOGO_PATH}
    alt="Thai Viet Corporation"
    className={`object-contain select-none ${className}`}
    draggable={false}
  />
);

/**
 * Full Thai Viet Corporation Logo Lockup using the uploaded brand PNG
 */
export const ThaiVietLogo: React.FC<{
  variant?: 'stacked' | 'horizontal';
  className?: string;
}> = ({ variant = 'horizontal', className = '' }) => {
  if (variant === 'stacked') {
    return (
      <div className={`flex items-center justify-center w-full h-full ${className}`}>
        <img
          src={THAI_VIET_LOGO_PATH}
          alt="Thai Viet Corporation"
          className="w-[88%] h-[88%] object-contain drop-shadow-[0_2px_4px_rgba(15,23,42,0.12)] select-none"
          draggable={false}
        />
      </div>
    );
  }

  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <div className="w-14 h-11 rounded-2xl bg-gradient-to-b from-white to-slate-50 shadow-[0_10px_22px_-6px_rgba(30,64,175,0.22),inset_0_2px_2px_rgba(255,255,255,1),inset_0_-2px_4px_rgba(148,163,184,0.18)] border border-white flex items-center justify-center shrink-0 p-1.5">
        <img
          src={THAI_VIET_LOGO_PATH}
          alt="Thai Viet Corporation"
          className="w-full h-full object-contain select-none"
          draggable={false}
        />
      </div>
      <div className="min-w-0 leading-tight">
        <div className="text-[11px] font-extrabold tracking-tight text-[#E1251B] truncate">
          Thai Viet Corporation
        </div>
        <div className="font-display text-sm font-extrabold text-slate-900 truncate">
          QMS VN 2027
        </div>
      </div>
    </div>
  );
};

export const VietnamFlagSvg: React.FC<{ className?: string }> = ({ className = 'w-5 h-3.5' }) => (
  <svg viewBox="0 0 30 20" className={`${className} rounded-[3px] shadow-xs shrink-0`} aria-hidden="true">
    <rect width="30" height="20" fill="#DA251D" />
    <polygon
      points="15,3.8 16.55,8.55 21.55,8.55 17.5,11.5 19.05,16.25 15,13.3 10.95,16.25 12.5,11.5 8.45,8.55 13.45,8.55"
      fill="#FFFF00"
    />
  </svg>
);

export const ThailandFlagSvg: React.FC<{ className?: string }> = ({ className = 'w-5 h-3.5' }) => (
  <svg viewBox="0 0 30 20" className={`${className} rounded-[3px] shadow-xs shrink-0`} aria-hidden="true">
    <rect width="30" height="3.33" y="0" fill="#A51931" />
    <rect width="30" height="3.33" y="3.33" fill="#F4F5F8" />
    <rect width="30" height="6.68" y="6.66" fill="#2D2A4A" />
    <rect width="30" height="3.33" y="13.34" fill="#F4F5F8" />
    <rect width="30" height="3.33" y="16.67" fill="#A51931" />
  </svg>
);

export const LanguageSwitcher: React.FC<{
  lang: Language;
  onChangeLang: (lang: Language) => void;
  theme?: 'dark' | 'light';
  compact?: boolean;
}> = ({ lang, onChangeLang, theme = 'light', compact = false }) => {
  const isDark = theme === 'dark';

  return (
    <div
      role="group"
      aria-label="Language switcher"
      className={`inline-flex items-center rounded-full border backdrop-blur-md transition-all ${
        compact ? 'gap-0.5 p-0.5' : 'gap-1 p-1'
      } ${
        isDark
          ? 'bg-slate-900/70 border-white/25 shadow-[0_12px_28px_rgba(0,0,0,0.5),inset_0_1px_1px_rgba(255,255,255,0.2)]'
          : 'bg-gradient-to-b from-white/95 to-slate-100/80 border-white shadow-[0_10px_22px_-6px_rgba(30,64,175,0.16),inset_0_1.5px_1px_rgba(255,255,255,1)]'
      }`}
    >
      <button
        type="button"
        onClick={() => onChangeLang('vi')}
        title="Tiếng Việt"
        className={`inline-flex items-center rounded-full font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
          compact ? 'gap-1 px-2 py-1 text-[11px]' : 'gap-1.5 px-3 py-1.5 text-xs'
        } ${
          lang === 'vi'
            ? isDark
              ? 'bg-gradient-to-b from-cyan-400 to-blue-600 text-white shadow-[0_6px_18px_rgba(56,189,248,0.55),inset_0_1.5px_1px_rgba(255,255,255,0.6)]'
              : 'juicy-btn-blue text-white'
            : isDark
            ? 'text-white/75 hover:text-white hover:bg-white/10'
            : 'text-slate-600 hover:text-slate-900 hover:bg-white/70'
        }`}
      >
        <VietnamFlagSvg className={compact ? 'w-3.5 h-2.5' : 'w-4 h-3'} />
        <span>{compact ? 'VN' : 'Tiếng Việt'}</span>
      </button>

      <button
        type="button"
        onClick={() => onChangeLang('th')}
        title="ภาษาไทย"
        className={`inline-flex items-center rounded-full font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
          compact ? 'gap-1 px-2 py-1 text-[11px]' : 'gap-1.5 px-3 py-1.5 text-xs'
        } ${
          lang === 'th'
            ? isDark
              ? 'bg-gradient-to-b from-cyan-400 to-blue-600 text-white shadow-[0_6px_18px_rgba(56,189,248,0.55),inset_0_1.5px_1px_rgba(255,255,255,0.6)]'
              : 'juicy-btn-blue text-white'
            : isDark
            ? 'text-white/75 hover:text-white hover:bg-white/10'
            : 'text-slate-600 hover:text-slate-900 hover:bg-white/70'
        }`}
      >
        <ThailandFlagSvg className={compact ? 'w-3.5 h-2.5' : 'w-4 h-3'} />
        <span>{compact ? 'TH' : 'ไทย'}</span>
      </button>
    </div>
  );
};
