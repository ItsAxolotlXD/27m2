import React from "react";
import { resolveFolderPalette } from "../utils/folderColors";

export interface MacOSIconProps {
  className?: string;
  style?: React.CSSProperties;
}

const FULL_SQUARE_PATH = "M0 0H32V32H0Z";

const MacOSBevelOverlay: React.FC<{ id: string; dark?: boolean }> = ({ id, dark = false }) => (
  <>
    <path d="M0 0H32V16H0Z" fill={`url(#${id})`} opacity={dark ? 0.16 : 0.28} />
    <path
      d="M0.6 0.6H31.4V31.4H0.6Z"
      stroke={dark ? "#FFFFFF" : "#FFFFFF"}
      strokeOpacity={dark ? 0.16 : 0.34}
      strokeWidth="1.2"
    />
  </>
);

export const MacOSHomeIcon: React.FC<MacOSIconProps> = ({ className = "w-5 h-5", style }) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`fluent-3d-icon fluent-3d-app-icon fluent-3d-app-icon--full ${className} shrink-0`}
    style={style}
  >
    <defs>
      <linearGradient
        id="mac3d_home_bg"
        x1="0"
        y1="0"
        x2="32"
        y2="32"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#38BDF8" />
        <stop offset="55%" stopColor="#0284C7" />
        <stop offset="100%" stopColor="#1E3A8A" />
      </linearGradient>
      <linearGradient
        id="mac3d_home_sheen"
        x1="16"
        y1="0"
        x2="16"
        y2="16"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.9" />
        <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
      </linearGradient>
      <linearGradient
        id="mac3d_home_door"
        x1="13"
        y1="17"
        x2="19"
        y2="27"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#FDE047" />
        <stop offset="100%" stopColor="#F97316" />
      </linearGradient>
      <filter id="mac3d_home_shadow" x="-15%" y="-15%" width="130%" height="130%">
        <feDropShadow dx="0" dy="1.4" stdDeviation="1.1" floodColor="#082F49" floodOpacity="0.4" />
      </filter>
    </defs>
    <path d={FULL_SQUARE_PATH} fill="url(#mac3d_home_bg)" />
    <g filter="url(#mac3d_home_shadow)">
      <path
        d="M7.5 14.8L16 7.8L24.5 14.8V24.8C24.5 25.9 23.6 26.8 22.5 26.8H9.5C8.4 26.8 7.5 25.9 7.5 24.8V14.8Z"
        fill="#FFFFFF"
      />
      <path
        d="M4.8 14.8C4.1 15.38 4.4 16.5 5.35 16.5H26.65C27.6 16.5 27.9 15.38 27.2 14.8L16.95 6.2C16.4 5.74 15.6 5.74 15.05 6.2L4.8 14.8Z"
        fill="#E0F2FE"
      />
      <path
        d="M13.3 18.6C13.3 17.72 14.02 17 14.9 17H17.1C17.98 17 18.7 17.72 18.7 18.6V26.8H13.3V18.6Z"
        fill="url(#mac3d_home_door)"
      />
      <circle cx="17.2" cy="22.4" r="0.65" fill="#FEF9C3" />
    </g>
    <MacOSBevelOverlay id="mac3d_home_sheen" />
  </svg>
);

export const MacOSArticlesIcon: React.FC<MacOSIconProps> = ({ className = "w-5 h-5", style }) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`fluent-3d-icon fluent-3d-app-icon fluent-3d-app-icon--full ${className} shrink-0`}
    style={style}
  >
    <defs>
      <linearGradient
        id="mac3d_art_bg"
        x1="0"
        y1="0"
        x2="32"
        y2="32"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#FB7185" />
        <stop offset="52%" stopColor="#E11D48" />
        <stop offset="100%" stopColor="#881337" />
      </linearGradient>
      <linearGradient
        id="mac3d_art_sheen"
        x1="16"
        y1="0"
        x2="16"
        y2="16"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.9" />
        <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
      </linearGradient>
      <filter id="mac3d_art_shadow" x="-15%" y="-15%" width="130%" height="130%">
        <feDropShadow dx="0" dy="1.4" stdDeviation="1.1" floodColor="#4C0519" floodOpacity="0.4" />
      </filter>
    </defs>
    <path d={FULL_SQUARE_PATH} fill="url(#mac3d_art_bg)" />
    <g filter="url(#mac3d_art_shadow)">
      <path
        d="M9.6 17.5L11.8 24.4C12.1 25.3 13.05 25.8 13.95 25.48C14.8 25.18 15.25 24.25 14.96 23.4L13.1 17.8L9.6 17.5Z"
        fill="#1E293B"
      />
      <path
        d="M5 13.2C5 12.1 5.9 11.2 7 11.2H8.8V18.8H7C5.9 18.8 5 17.9 5 16.8V13.2Z"
        fill="#FFE4E6"
      />
      <path
        d="M8.4 11.6L21.8 6.4C22.8 6.02 23.85 6.75 23.85 7.82V22.18C23.85 23.25 22.8 23.98 21.8 23.6L8.4 18.4V11.6Z"
        fill="#FFFFFF"
      />
      <ellipse cx="23.4" cy="15" rx="2" ry="8.2" fill="#FFE4E6" />
      <path
        d="M26.8 11.4C27.9 12.6 28.3 13.8 28.3 15C28.3 16.2 27.9 17.4 26.8 18.6"
        stroke="#FFFFFF"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
    </g>
    <MacOSBevelOverlay id="mac3d_art_sheen" />
  </svg>
);

export const MacOSUpdatesIcon: React.FC<MacOSIconProps> = ({ className = "w-5 h-5", style }) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`fluent-3d-icon fluent-3d-app-icon fluent-3d-app-icon--full ${className} shrink-0`}
    style={style}
  >
    <defs>
      <linearGradient id="mac3d_up_bg" x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FBBF24" />
        <stop offset="52%" stopColor="#F59E0B" />
        <stop offset="100%" stopColor="#C2410C" />
      </linearGradient>
      <linearGradient
        id="mac3d_up_sheen"
        x1="16"
        y1="0"
        x2="16"
        y2="16"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.9" />
        <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
      </linearGradient>
      <filter id="mac3d_up_shadow" x="-15%" y="-15%" width="130%" height="130%">
        <feDropShadow dx="0" dy="1.3" stdDeviation="1" floodColor="#7C2D12" floodOpacity="0.35" />
      </filter>
    </defs>
    <path d={FULL_SQUARE_PATH} fill="url(#mac3d_up_bg)" />
    <g filter="url(#mac3d_up_shadow)">
      <path
        d="M7.5 16C7.5 11.3 11.3 7.5 16 7.5C19 7.5 21.6 9 23.1 11.3"
        stroke="#FFFFFF"
        strokeWidth="3.3"
        strokeLinecap="round"
      />
      <path
        d="M21.8 6.8L25.2 11.6L20 12.4Z"
        fill="#FFFFFF"
        stroke="#FFFFFF"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <path
        d="M24.5 16C24.5 20.7 20.7 24.5 16 24.5C13 24.5 10.4 23 8.9 20.7"
        stroke="#FEF3C7"
        strokeWidth="3.3"
        strokeLinecap="round"
      />
      <path
        d="M10.2 25.2L6.8 20.4L12 19.6Z"
        fill="#FEF3C7"
        stroke="#FEF3C7"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </g>
    <MacOSBevelOverlay id="mac3d_up_sheen" />
  </svg>
);

export const MacOSWatchIcon: React.FC<MacOSIconProps> = ({ className = "w-5 h-5", style }) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`fluent-3d-icon fluent-3d-app-icon fluent-3d-app-icon--full ${className} shrink-0`}
    style={style}
  >
    <defs>
      <linearGradient
        id="mac3d_watch_bg"
        x1="0"
        y1="0"
        x2="32"
        y2="32"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#1E293B" />
        <stop offset="48%" stopColor="#0F172A" />
        <stop offset="100%" stopColor="#0369A1" />
      </linearGradient>
      <radialGradient
        id="mac3d_watch_glow"
        cx="0"
        cy="0"
        r="1"
        gradientUnits="userSpaceOnUse"
        gradientTransform="translate(16 16) rotate(90) scale(13)"
      >
        <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.42" />
        <stop offset="100%" stopColor="#0F172A" stopOpacity="0" />
      </radialGradient>
      <linearGradient
        id="mac3d_watch_sheen"
        x1="16"
        y1="0"
        x2="16"
        y2="16"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.85" />
        <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
      </linearGradient>
      <linearGradient
        id="mac3d_watch_disc"
        x1="8"
        y1="8"
        x2="24"
        y2="24"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#38BDF8" />
        <stop offset="55%" stopColor="#6366F1" />
        <stop offset="100%" stopColor="#EC4899" />
      </linearGradient>
    </defs>
    <path d={FULL_SQUARE_PATH} fill="url(#mac3d_watch_bg)" />
    <circle cx="16" cy="16" r="13" fill="url(#mac3d_watch_glow)" />
    <circle cx="16" cy="16" r="9.6" fill="url(#mac3d_watch_disc)" />
    <circle cx="16" cy="16" r="9.2" stroke="#FFFFFF" strokeOpacity="0.35" strokeWidth="0.8" />
    <path
      d="M13.2 11.4C13.2 10.55 14.15 10.04 14.87 10.5L20.95 14.35C21.62 14.78 21.62 15.77 20.95 16.2L14.87 20.05C14.15 20.51 13.2 20 13.2 19.15V11.4Z"
      fill="#FFFFFF"
    />
    <MacOSBevelOverlay id="mac3d_watch_sheen" dark />
  </svg>
);

export const MacOSGalleryIcon: React.FC<MacOSIconProps> = ({ className = "w-5 h-5", style }) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`fluent-3d-icon fluent-3d-app-icon fluent-3d-app-icon--full ${className} shrink-0`}
    style={style}
  >
    <defs>
      <linearGradient
        id="mac3d_gal_bg"
        x1="0"
        y1="0"
        x2="32"
        y2="32"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="100%" stopColor="#E2E8F0" />
      </linearGradient>
      <linearGradient
        id="mac3d_gal_sky"
        x1="5"
        y1="5"
        x2="27"
        y2="27"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#38BDF8" />
        <stop offset="65%" stopColor="#0284C7" />
        <stop offset="100%" stopColor="#1E3A8A" />
      </linearGradient>
      <linearGradient
        id="mac3d_gal_mt"
        x1="5"
        y1="16"
        x2="27"
        y2="27"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#34D399" />
        <stop offset="100%" stopColor="#059669" />
      </linearGradient>
      <linearGradient
        id="mac3d_gal_sheen"
        x1="16"
        y1="0"
        x2="16"
        y2="16"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.9" />
        <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
      </linearGradient>
    </defs>
    <path d={FULL_SQUARE_PATH} fill="url(#mac3d_gal_bg)" />
    <path
      d="M4.8 7.6C4.8 6.05 6.05 4.8 7.6 4.8H24.4C25.95 4.8 27.2 6.05 27.2 7.6V24.4C27.2 25.95 25.95 27.2 24.4 27.2H7.6C6.05 27.2 4.8 25.95 4.8 24.4V7.6Z"
      fill="url(#mac3d_gal_sky)"
    />
    <circle cx="11.2" cy="11.4" r="2.6" fill="#FDE047" />
    <path
      d="M4.8 23.4L11.4 15.8L16.2 20.6L21.2 14.5L27.2 22.8V24.4C27.2 25.95 25.95 27.2 24.4 27.2H7.6C6.05 27.2 4.8 25.95 4.8 24.4V23.4Z"
      fill="url(#mac3d_gal_mt)"
    />
    <MacOSBevelOverlay id="mac3d_gal_sheen" />
  </svg>
);

export const MacOSDrawsIcon: React.FC<MacOSIconProps> = ({ className = "w-5 h-5", style }) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`fluent-3d-icon fluent-3d-app-icon fluent-3d-app-icon--full ${className} shrink-0`}
    style={style}
  >
    <defs>
      <linearGradient
        id="mac3d_draw_bg"
        x1="0"
        y1="0"
        x2="32"
        y2="32"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="65%" stopColor="#FFF7ED" />
        <stop offset="100%" stopColor="#FED7AA" />
      </linearGradient>
      <linearGradient
        id="mac3d_draw_pal"
        x1="4"
        y1="5"
        x2="25"
        y2="27"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#FDE68A" />
        <stop offset="55%" stopColor="#F59E0B" />
        <stop offset="100%" stopColor="#D97706" />
      </linearGradient>
      <linearGradient
        id="mac3d_draw_sheen"
        x1="16"
        y1="0"
        x2="16"
        y2="16"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.9" />
        <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
      </linearGradient>
      <filter id="mac3d_draw_shadow" x="-15%" y="-15%" width="130%" height="130%">
        <feDropShadow dx="0" dy="1.3" stdDeviation="1" floodColor="#78350F" floodOpacity="0.24" />
      </filter>
    </defs>
    <path d={FULL_SQUARE_PATH} fill="url(#mac3d_draw_bg)" />
    <g filter="url(#mac3d_draw_shadow)">
      <path
        d="M14.8 5.2C8.9 5.2 4.8 9.6 4.8 15.3C4.8 18.5 6.2 21.2 8.4 23C9.8 24.3 11.1 25.6 11.1 26.2C11.1 26.7 11.6 27 12.1 27H13.5C14.1 27 14.7 26.4 14.7 25.8C14.7 24.4 15.8 23 17.6 23C22.4 23 25.5 19.8 25.5 15.3C25.5 9.6 20.8 5.2 14.8 5.2Z"
        fill="url(#mac3d_draw_pal)"
      />
      <ellipse cx="19.8" cy="18" rx="1.9" ry="2.1" fill="#78350F" opacity="0.35" />
      <circle cx="9.4" cy="10.8" r="2" fill="#EF4444" />
      <circle cx="14.8" cy="8.6" r="2" fill="#3B82F6" />
      <circle cx="20.4" cy="11.2" r="2" fill="#10B981" />
      <circle cx="8.4" cy="16.8" r="1.9" fill="#A855F7" />
      <path
        d="M27.6 5.4L20.8 12.2L22.8 14.2L29.6 7.4C30.1 6.9 30.1 5.9 29.6 5.4C29.1 4.9 28.1 4.9 27.6 5.4Z"
        fill="#B45309"
      />
      <path d="M20.8 12.2L18.4 14.6L20.4 16.6L22.8 14.2L20.8 12.2Z" fill="#CBD5E1" />
      <path
        d="M18.4 14.6L14.8 18.2C14.3 18.7 14.3 19.7 14.8 20.2L15.3 20.7L17.4 18.7L20.4 16.6L18.4 14.6Z"
        fill="#0284C7"
      />
    </g>
    <MacOSBevelOverlay id="mac3d_draw_sheen" />
  </svg>
);

export const MacOSNotesIcon: React.FC<MacOSIconProps> = ({ className = "w-5 h-5", style }) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`fluent-3d-icon fluent-3d-app-icon fluent-3d-app-icon--full ${className} shrink-0`}
    style={style}
  >
    <defs>
      <linearGradient
        id="mac3d_notes_head"
        x1="16"
        y1="0"
        x2="16"
        y2="10"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#FDE047" />
        <stop offset="100%" stopColor="#EAB308" />
      </linearGradient>
      <linearGradient
        id="mac3d_notes_paper"
        x1="16"
        y1="10"
        x2="16"
        y2="32"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="100%" stopColor="#F1F5F9" />
      </linearGradient>
      <linearGradient
        id="mac3d_notes_sheen"
        x1="16"
        y1="0"
        x2="16"
        y2="16"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.9" />
        <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
      </linearGradient>
    </defs>
    <path d="M0 10H32V32H0Z" fill="url(#mac3d_notes_paper)" />
    <path d="M0 0H32V9.8H0Z" fill="url(#mac3d_notes_head)" />
    <path d="M0 10H32" stroke="#D1D5DB" strokeWidth="1" />
    <path d="M0 10.7H32" stroke="#CBD5E1" strokeWidth="0.6" strokeDasharray="1.8 1.4" />
    <path
      d="M4.5 15.8H27.5M4.5 20.8H27.5M4.5 25.8H21.5"
      stroke="#CBD5E1"
      strokeWidth="1.2"
      strokeLinecap="round"
    />
    <MacOSBevelOverlay id="mac3d_notes_sheen" />
  </svg>
);

export const MacOSScreenbugIcon: React.FC<MacOSIconProps> = ({ className = "w-5 h-5", style }) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`fluent-3d-icon fluent-3d-app-icon fluent-3d-app-icon--full ${className} shrink-0`}
    style={style}
  >
    <defs>
      <linearGradient
        id="mac3d_scb_bg"
        x1="0"
        y1="0"
        x2="32"
        y2="32"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#FB923C" />
        <stop offset="52%" stopColor="#EA580C" />
        <stop offset="100%" stopColor="#9A3412" />
      </linearGradient>
      <linearGradient
        id="mac3d_scb_disc"
        x1="7"
        y1="6"
        x2="25"
        y2="26"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#FDE047" />
        <stop offset="55%" stopColor="#F97316" />
        <stop offset="100%" stopColor="#DC2626" />
      </linearGradient>
      <linearGradient
        id="mac3d_scb_sheen"
        x1="16"
        y1="0"
        x2="16"
        y2="16"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.9" />
        <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
      </linearGradient>
    </defs>
    <path d={FULL_SQUARE_PATH} fill="url(#mac3d_scb_bg)" />
    <circle
      cx="16"
      cy="16"
      r="10.2"
      fill="url(#mac3d_scb_disc)"
      stroke="#FFFFFF"
      strokeOpacity="0.38"
      strokeWidth="1"
    />
    <path
      d="M13.2 11C13.2 10.1 14.2 9.55 14.95 10.02L21.95 14.42C22.65 14.86 22.65 15.9 21.95 16.34L14.95 20.74C14.2 21.21 13.2 20.66 13.2 19.76V11Z"
      fill="#FFFFFF"
    />
    <MacOSBevelOverlay id="mac3d_scb_sheen" />
  </svg>
);

export const MacOSCraftmineIcon: React.FC<MacOSIconProps> = ({ className = "w-5 h-5", style }) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`fluent-3d-icon fluent-3d-app-icon fluent-3d-app-icon--full ${className} shrink-0`}
    style={style}
  >
    <defs>
      <linearGradient
        id="mac3d_craft_bg"
        x1="0"
        y1="0"
        x2="32"
        y2="32"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#38BDF8" />
        <stop offset="52%" stopColor="#16A34A" />
        <stop offset="100%" stopColor="#14532D" />
      </linearGradient>
      <linearGradient
        id="mac3d_craft_top"
        x1="7"
        y1="5"
        x2="25"
        y2="16"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#86EFAC" />
        <stop offset="55%" stopColor="#22C55E" />
        <stop offset="100%" stopColor="#16A34A" />
      </linearGradient>
      <linearGradient
        id="mac3d_craft_sheen"
        x1="16"
        y1="0"
        x2="16"
        y2="16"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.88" />
        <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
      </linearGradient>
      <filter id="mac3d_craft_shadow" x="-15%" y="-15%" width="130%" height="130%">
        <feDropShadow dx="0" dy="1.4" stdDeviation="1.1" floodColor="#052E16" floodOpacity="0.45" />
      </filter>
    </defs>
    <path d={FULL_SQUARE_PATH} fill="url(#mac3d_craft_bg)" />
    <g filter="url(#mac3d_craft_shadow)">
      <path d="M6.5 11L16 16.4V26.8L6.5 21.4V11Z" fill="#92400E" />
      <path d="M25.5 11L16 16.4V26.8L25.5 21.4V11Z" fill="#78350F" />
      <path d="M6.5 11L16 16.4V19.6L13 17.8L11.2 18.6L8.8 15.5L6.5 14.3V11Z" fill="#16A34A" />
      <path d="M25.5 11L16 16.4V19.6L19 17.8L20.8 18.6L23.2 15.5L25.5 14.3V11Z" fill="#15803D" />
      <path d="M16 5.6L25.5 11L16 16.4L6.5 11L16 5.6Z" fill="url(#mac3d_craft_top)" />
    </g>
    <MacOSBevelOverlay id="mac3d_craft_sheen" />
  </svg>
);

export const MacOSPhotopeaIcon: React.FC<MacOSIconProps> = ({ className = "w-5 h-5", style }) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`fluent-3d-icon fluent-3d-app-icon fluent-3d-app-icon--full ${className} shrink-0`}
    style={style}
  >
    <defs>
      <linearGradient
        id="mac3d_pea_bg"
        x1="0"
        y1="0"
        x2="32"
        y2="32"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#2DD4BF" />
        <stop offset="52%" stopColor="#0D9488" />
        <stop offset="100%" stopColor="#115E59" />
      </linearGradient>
      <linearGradient
        id="mac3d_pea_sheen"
        x1="16"
        y1="0"
        x2="16"
        y2="16"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.9" />
        <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
      </linearGradient>
    </defs>
    <path d={FULL_SQUARE_PATH} fill="url(#mac3d_pea_bg)" />
    <path
      d="M10.4 24.4V14.8C10.4 10.6 13.8 7.5 18 7.5C21.6 7.5 24.4 10 24.4 13.4C24.4 16.8 21.5 19.4 18 19.4C15.7 19.4 14 18.2 14 16.1C14 14.3 15.4 13 17.2 13C18.7 13 19.9 14 19.9 15.4"
      stroke="#FFFFFF"
      strokeWidth="3.1"
      strokeLinecap="round"
    />
    <circle cx="17.2" cy="15.4" r="1.5" fill="#99F6E4" />
    <MacOSBevelOverlay id="mac3d_pea_sheen" />
  </svg>
);

export const MacOSDiscordIcon: React.FC<MacOSIconProps> = ({ className = "w-5 h-5", style }) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`fluent-3d-icon fluent-3d-app-icon fluent-3d-app-icon--full ${className} shrink-0`}
    style={style}
  >
    <defs>
      <linearGradient
        id="mac3d_disc_bg"
        x1="0"
        y1="0"
        x2="32"
        y2="32"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#818CF8" />
        <stop offset="52%" stopColor="#5865F2" />
        <stop offset="100%" stopColor="#3730A3" />
      </linearGradient>
      <linearGradient
        id="mac3d_disc_sheen"
        x1="16"
        y1="0"
        x2="16"
        y2="16"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.9" />
        <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
      </linearGradient>
    </defs>
    <path d={FULL_SQUARE_PATH} fill="url(#mac3d_disc_bg)" />
    <path
      d="M22.2 10.4C20.9 9.8 19.55 9.38 18.12 9.12C17.94 9.44 17.73 9.86 17.59 10.2C16.08 9.96 14.58 9.96 13.1 10.2C12.96 9.86 12.74 9.44 12.56 9.12C11.12 9.38 9.76 9.8 8.48 10.4C5.9 14.24 5.2 18 5.55 21.7C7.25 22.96 8.9 23.72 10.52 24.22C10.92 23.67 11.28 23.09 11.59 22.48C11 22.26 10.44 21.98 9.91 21.66C10.05 21.56 10.19 21.45 10.32 21.34C13.56 22.84 17.1 22.84 20.3 21.34C20.44 21.45 20.58 21.56 20.72 21.66C20.19 21.98 19.63 22.26 19.04 22.48C19.35 23.09 19.71 23.67 20.11 24.22C21.73 23.72 23.38 22.96 25.08 21.7C25.49 17.42 24.38 13.7 22.2 10.4ZM12.52 19.42C11.55 19.42 10.76 18.52 10.76 17.43C10.76 16.34 11.53 15.44 12.52 15.44C13.51 15.44 14.3 16.34 14.28 17.43C14.28 18.52 13.51 19.42 12.52 19.42ZM19.06 19.42C18.09 19.42 17.3 18.52 17.3 17.43C17.3 16.34 18.07 15.44 19.06 15.44C20.05 15.44 20.84 16.34 20.82 17.43C20.82 18.52 20.05 19.42 19.06 19.42Z"
      fill="#FFFFFF"
    />
    <MacOSBevelOverlay id="mac3d_disc_sheen" />
  </svg>
);

export const MacOSSettingsIcon: React.FC<MacOSIconProps> = ({ className = "w-5 h-5", style }) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`fluent-3d-icon fluent-3d-app-icon fluent-3d-app-icon--full ${className} shrink-0`}
    style={style}
  >
    <defs>
      <linearGradient
        id="mac3d_set_bg"
        x1="0"
        y1="0"
        x2="32"
        y2="32"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#F1F5F9" />
        <stop offset="55%" stopColor="#CBD5E1" />
        <stop offset="100%" stopColor="#94A3B8" />
      </linearGradient>
      <linearGradient
        id="mac3d_set_gear"
        x1="6"
        y1="5"
        x2="26"
        y2="27"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#64748B" />
        <stop offset="55%" stopColor="#334155" />
        <stop offset="100%" stopColor="#0F172A" />
      </linearGradient>
      <linearGradient
        id="mac3d_set_sheen"
        x1="16"
        y1="0"
        x2="16"
        y2="16"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
        <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
      </linearGradient>
    </defs>
    <path d={FULL_SQUARE_PATH} fill="url(#mac3d_set_bg)" />
    <path
      d="M14.4 5.2C14.5 4.8 14.85 4.55 15.25 4.55H16.75C17.15 4.55 17.5 4.8 17.6 5.2L18.1 7.2C18.88 7.38 19.6 7.68 20.28 8.08L22.02 7.02C22.36 6.82 22.8 6.87 23.08 7.15L24.14 8.21C24.42 8.49 24.47 8.93 24.27 9.27L23.21 11.01C23.61 11.69 23.91 12.41 24.09 13.19L26.09 13.69C26.49 13.79 26.74 14.14 26.74 14.54V16.04C26.74 16.44 26.49 16.79 26.09 16.89L24.09 17.39C23.91 18.17 23.61 18.89 23.21 19.57L24.27 21.31C24.47 21.65 24.42 22.09 24.14 22.37L23.08 23.43C22.8 23.71 22.36 23.76 22.02 23.56L20.28 22.5C19.6 22.9 18.88 23.2 18.1 23.38L17.6 25.38C17.5 25.78 17.15 26.03 16.75 26.03H15.25C14.85 26.03 14.5 25.78 14.4 25.38L13.9 23.38C13.12 23.2 12.4 22.9 11.72 22.5L9.98 23.56C9.64 23.76 9.2 23.71 8.92 23.43L7.86 22.37C7.58 22.09 7.53 21.65 7.73 21.31L8.79 19.57C8.39 18.89 8.09 18.17 7.91 17.39L5.91 16.89C5.51 16.79 5.26 16.44 5.26 16.04V14.54C5.26 14.14 5.51 13.79 5.91 13.69L7.91 13.19C8.09 12.41 8.39 11.69 8.79 11.01L7.73 9.27C7.53 8.93 7.58 8.49 7.86 8.21L8.92 7.15C9.2 6.87 9.64 6.82 9.98 7.02L11.72 8.08C12.4 7.68 13.12 7.38 13.9 7.2L14.4 5.2Z"
      transform="translate(0, 0.7)"
      fill="url(#mac3d_set_gear)"
    />
    <circle cx="16" cy="16" r="5.5" fill="#1D4ED8" />
    <circle cx="16" cy="16" r="3" fill="#E2E8F0" />
    <MacOSBevelOverlay id="mac3d_set_sheen" />
  </svg>
);

export const MacOSFolderSearchIcon: React.FC<MacOSIconProps> = ({
  className = "w-5 h-5",
  style,
}) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`fluent-3d-icon fluent-3d-app-icon fluent-3d-app-icon--full ${className} shrink-0`}
    style={style}
  >
    <defs>
      <linearGradient
        id="mac3d_fsearch_bg"
        x1="0"
        y1="0"
        x2="32"
        y2="32"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#FEF08A" />
        <stop offset="55%" stopColor="#F59E0B" />
        <stop offset="100%" stopColor="#B45309" />
      </linearGradient>
      <linearGradient
        id="mac3d_fsearch_sheen"
        x1="16"
        y1="0"
        x2="16"
        y2="16"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.9" />
        <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
      </linearGradient>
      <filter id="mac3d_fsearch_shadow" x="-15%" y="-15%" width="130%" height="130%">
        <feDropShadow dx="0" dy="1.4" stdDeviation="1" floodColor="#78350F" floodOpacity="0.35" />
      </filter>
    </defs>
    <path d={FULL_SQUARE_PATH} fill="url(#mac3d_fsearch_bg)" />
    <g filter="url(#mac3d_fsearch_shadow)">
      <path
        d="M5.5 8.8C5.5 7.7 6.4 6.8 7.5 6.8H12.5C13.2 6.8 13.9 7.15 14.3 7.7L15.4 9.2C15.7 9.6 16.2 9.8 16.7 9.8H24.5C25.6 9.8 26.5 10.7 26.5 11.8V21.5C26.5 22.6 25.6 23.5 24.5 23.5H7.5C6.4 23.5 5.5 22.6 5.5 21.5V8.8Z"
        fill="#FFFFFF"
        fillOpacity="0.92"
      />
      <path
        d="M19.8 19.6L25 24.8C25.6 25.4 25.6 26.3 25 26.9C24.4 27.5 23.5 27.5 22.9 26.9L17.7 21.7L19.8 19.6Z"
        fill="#1E293B"
      />
      <circle cx="15.2" cy="16.2" r="5.3" fill="#0284C7" />
      <circle cx="15.2" cy="16.2" r="3.4" fill="#BAE6FD" />
    </g>
    <MacOSBevelOverlay id="mac3d_fsearch_sheen" />
  </svg>
);

export const MacOSSearchIcon: React.FC<MacOSIconProps> = ({ className = "w-5 h-5", style }) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`fluent-3d-icon fluent-3d-app-icon fluent-3d-app-icon--full ${className} shrink-0`}
    style={style}
  >
    <defs>
      <linearGradient
        id="mac3d_search_bg"
        x1="0"
        y1="0"
        x2="32"
        y2="32"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#60CDFF" />
        <stop offset="52%" stopColor="#0284C7" />
        <stop offset="100%" stopColor="#1E3A8A" />
      </linearGradient>
      <linearGradient
        id="mac3d_search_sheen"
        x1="16"
        y1="0"
        x2="16"
        y2="16"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.9" />
        <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
      </linearGradient>
    </defs>
    <path d={FULL_SQUARE_PATH} fill="url(#mac3d_search_bg)" />
    <path d="M19 19L25.5 25.5" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" />
    <circle
      cx="13.8"
      cy="13.8"
      r="6.8"
      stroke="#FFFFFF"
      strokeWidth="2.8"
      fill="#BAE6FD"
      fillOpacity="0.28"
    />
    <path
      d="M10.8 11C11.7 10.1 12.8 9.7 14 9.7"
      stroke="#FFFFFF"
      strokeWidth="1.4"
      strokeLinecap="round"
    />
    <MacOSBevelOverlay id="mac3d_search_sheen" />
  </svg>
);

export const MacOSCalculatorIcon: React.FC<MacOSIconProps> = ({ className = "w-5 h-5", style }) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`fluent-3d-icon fluent-3d-app-icon fluent-3d-app-icon--full ${className} shrink-0`}
    style={style}
  >
    <defs>
      <linearGradient
        id="mac3d_calc_bg"
        x1="0"
        y1="0"
        x2="32"
        y2="32"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#374151" />
        <stop offset="100%" stopColor="#111827" />
      </linearGradient>
      <linearGradient
        id="mac3d_calc_orange"
        x1="20"
        y1="12"
        x2="28"
        y2="28"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#FB923C" />
        <stop offset="100%" stopColor="#EA580C" />
      </linearGradient>
      <linearGradient
        id="mac3d_calc_sheen"
        x1="16"
        y1="0"
        x2="16"
        y2="16"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.85" />
        <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
      </linearGradient>
    </defs>
    <path d={FULL_SQUARE_PATH} fill="url(#mac3d_calc_bg)" />
    <path
      d="M4.2 5.4C4.2 4.5 4.9 3.8 5.8 3.8H26.2C27.1 3.8 27.8 4.5 27.8 5.4V9.8C27.8 10.7 27.1 11.4 26.2 11.4H5.8C4.9 11.4 4.2 10.7 4.2 9.8V5.4Z"
      fill="#0F172A"
    />
    <path d="M18 7.5H25.2" stroke="#38BDF8" strokeWidth="2.1" strokeLinecap="round" />
    <circle cx="7.4" cy="15.8" r="2.2" fill="#9CA3AF" />
    <circle cx="13.2" cy="15.8" r="2.2" fill="#9CA3AF" />
    <circle cx="19" cy="15.8" r="2.2" fill="#9CA3AF" />
    <circle cx="7.4" cy="21" r="2.2" fill="#6B7280" />
    <circle cx="13.2" cy="21" r="2.2" fill="#6B7280" />
    <circle cx="19" cy="21" r="2.2" fill="#6B7280" />
    <path
      d="M5.2 26.2C5.2 25 6.2 24 7.4 24H19C20.2 24 21.2 25 21.2 26.2C21.2 27.4 20.2 28.4 19 28.4H7.4C6.2 28.4 5.2 27.4 5.2 26.2Z"
      fill="#6B7280"
    />
    <path
      d="M22.6 15.8C22.6 14.6 23.6 13.6 24.8 13.6C26 13.6 27 14.6 27 15.8V26.2C27 27.4 26 28.4 24.8 28.4C23.6 28.4 22.6 27.4 22.6 26.2V15.8Z"
      fill="url(#mac3d_calc_orange)"
    />
    <MacOSBevelOverlay id="mac3d_calc_sheen" dark />
  </svg>
);

export const MacOSMapsIcon: React.FC<MacOSIconProps> = ({ className = "w-5 h-5", style }) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`fluent-3d-icon fluent-3d-app-icon fluent-3d-app-icon--full ${className} shrink-0`}
    style={style}
  >
    <defs>
      <linearGradient
        id="mac3d_map_sheen"
        x1="16"
        y1="0"
        x2="16"
        y2="16"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.9" />
        <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
      </linearGradient>
    </defs>
    <path d={FULL_SQUARE_PATH} fill="#F8FAFC" />
    <path d="M0 0H14V14H0Z" fill="#86EFAC" />
    <path d="M18 16H32V32H18Z" fill="#FDE68A" />
    <path d="M0 18H16V32H0Z" fill="#E2E8F0" />
    <path d="M0 15H32" stroke="#FFFFFF" strokeWidth="4.2" />
    <path d="M15.5 0V32" stroke="#FFFFFF" strokeWidth="4.2" />
    <path d="M0 15H32" stroke="#38BDF8" strokeWidth="2.2" />
    <path d="M15.5 15V32" stroke="#3B82F6" strokeWidth="2.4" />
    <path
      d="M22.2 6.5C19.3 6.5 17 8.8 17 11.7C17 15.6 22.2 21.8 22.2 21.8C22.2 21.8 27.4 15.6 27.4 11.7C27.4 8.8 25.1 6.5 22.2 6.5Z"
      fill="#EF4444"
    />
    <circle cx="22.2" cy="11.5" r="2.1" fill="#FFFFFF" />
    <MacOSBevelOverlay id="mac3d_map_sheen" />
  </svg>
);

export const MacOSMailIcon: React.FC<MacOSIconProps> = ({ className = "w-5 h-5", style }) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`fluent-3d-icon fluent-3d-app-icon fluent-3d-app-icon--full ${className} shrink-0`}
    style={style}
  >
    <defs>
      <linearGradient
        id="mac3d_mail_bg"
        x1="0"
        y1="0"
        x2="32"
        y2="32"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#60A5FA" />
        <stop offset="52%" stopColor="#2563EB" />
        <stop offset="100%" stopColor="#1D4ED8" />
      </linearGradient>
      <linearGradient
        id="mac3d_mail_sheen"
        x1="16"
        y1="0"
        x2="16"
        y2="16"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.9" />
        <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
      </linearGradient>
      <filter id="mac3d_mail_shadow" x="-15%" y="-15%" width="130%" height="130%">
        <feDropShadow dx="0" dy="1.3" stdDeviation="1" floodColor="#1E3A8A" floodOpacity="0.4" />
      </filter>
    </defs>
    <path d={FULL_SQUARE_PATH} fill="url(#mac3d_mail_bg)" />
    <g filter="url(#mac3d_mail_shadow)">
      <path
        d="M5 10.6C5 9.2 6.1 8 7.5 8H24.5C25.9 8 27 9.2 27 10.6V21.4C27 22.8 25.9 24 24.5 24H7.5C6.1 24 5 22.8 5 21.4V10.6Z"
        fill="#FFFFFF"
      />
      <path
        d="M6.2 9.4L16 17L25.8 9.4"
        stroke="#CBD5E1"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M6.2 22.6L12.5 16.5M25.8 22.6L19.5 16.5"
        stroke="#E2E8F0"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </g>
    <MacOSBevelOverlay id="mac3d_mail_sheen" />
  </svg>
);

export const MacOSCameraIcon: React.FC<MacOSIconProps> = ({ className = "w-5 h-5", style }) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`fluent-3d-icon fluent-3d-app-icon fluent-3d-app-icon--full ${className} shrink-0`}
    style={style}
  >
    <defs>
      <linearGradient
        id="mac3d_cam_bg"
        x1="0"
        y1="0"
        x2="32"
        y2="32"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#F1F5F9" />
        <stop offset="55%" stopColor="#CBD5E1" />
        <stop offset="100%" stopColor="#94A3B8" />
      </linearGradient>
      <linearGradient
        id="mac3d_cam_lens"
        x1="10"
        y1="10"
        x2="22"
        y2="22"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#60CDFF" />
        <stop offset="50%" stopColor="#0078D4" />
        <stop offset="100%" stopColor="#1E3A8A" />
      </linearGradient>
      <linearGradient
        id="mac3d_cam_sheen"
        x1="16"
        y1="0"
        x2="16"
        y2="16"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
        <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
      </linearGradient>
    </defs>
    <path d={FULL_SQUARE_PATH} fill="url(#mac3d_cam_bg)" />
    <circle cx="25.2" cy="7.2" r="1.8" fill="#F59E0B" />
    <circle cx="16" cy="16.4" r="9.8" fill="#334155" />
    <circle cx="16" cy="16.4" r="7.4" fill="#0F172A" />
    <circle cx="16" cy="16.4" r="5.4" fill="url(#mac3d_cam_lens)" />
    <circle cx="16" cy="16.4" r="2.4" fill="#08142B" />
    <circle cx="13.8" cy="14.2" r="1.35" fill="#FFFFFF" fillOpacity="0.9" />
    <MacOSBevelOverlay id="mac3d_cam_sheen" />
  </svg>
);

export const MacOSHtmlWriterIcon: React.FC<MacOSIconProps> = ({ className = "w-5 h-5", style }) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`fluent-3d-icon fluent-3d-app-icon fluent-3d-app-icon--full ${className} shrink-0`}
    style={style}
  >
    <defs>
      <linearGradient
        id="mac3d_html_bg"
        x1="0"
        y1="0"
        x2="32"
        y2="32"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#1E293B" />
        <stop offset="55%" stopColor="#0F172A" />
        <stop offset="100%" stopColor="#0284C7" />
      </linearGradient>
      <linearGradient
        id="mac3d_html_sheen"
        x1="16"
        y1="0"
        x2="16"
        y2="16"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.85" />
        <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
      </linearGradient>
    </defs>
    <path d={FULL_SQUARE_PATH} fill="url(#mac3d_html_bg)" />
    <path d="M0 0H32V7.2H0Z" fill="#0284C7" fillOpacity="0.35" />
    <circle cx="5.4" cy="4" r="1.1" fill="#FB7185" />
    <circle cx="8.9" cy="4" r="1.1" fill="#FBBF24" />
    <circle cx="12.4" cy="4" r="1.1" fill="#34D399" />
    <path
      d="M10.8 13.5L6.2 18L10.8 22.5"
      stroke="#FFFFFF"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M21.2 13.5L25.8 18L21.2 22.5"
      stroke="#FFFFFF"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path d="M17.8 12L14.2 24" stroke="#38BDF8" strokeWidth="2.3" strokeLinecap="round" />
    <MacOSBevelOverlay id="mac3d_html_sheen" dark />
  </svg>
);

export const MacOSPcSettingsIcon: React.FC<MacOSIconProps> = ({ className = "w-5 h-5", style }) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`fluent-3d-icon fluent-3d-app-icon fluent-3d-app-icon--full ${className} shrink-0`}
    style={style}
  >
    <defs>
      <linearGradient
        id="mac3d_pcset_bg"
        x1="0"
        y1="0"
        x2="32"
        y2="32"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#475569" />
        <stop offset="55%" stopColor="#1E293B" />
        <stop offset="100%" stopColor="#0F172A" />
      </linearGradient>
      <linearGradient
        id="mac3d_pcset_sheen"
        x1="16"
        y1="0"
        x2="16"
        y2="16"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.85" />
        <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
      </linearGradient>
    </defs>
    <path d={FULL_SQUARE_PATH} fill="url(#mac3d_pcset_bg)" />
    <path
      d="M14.4 5.2C14.5 4.8 14.85 4.55 15.25 4.55H16.75C17.15 4.55 17.5 4.8 17.6 5.2L18.1 7.2C18.88 7.38 19.6 7.68 20.28 8.08L22.02 7.02C22.36 6.82 22.8 6.87 23.08 7.15L24.14 8.21C24.42 8.49 24.47 8.93 24.27 9.27L23.21 11.01C23.61 11.69 23.91 12.41 24.09 13.19L26.09 13.69C26.49 13.79 26.74 14.14 26.74 14.54V16.04C26.74 16.44 26.49 16.79 26.09 16.89L24.09 17.39C23.91 18.17 23.61 18.89 23.21 19.57L24.27 21.31C24.47 21.65 24.42 22.09 24.14 22.37L23.08 23.43C22.8 23.71 22.36 23.76 22.02 23.56L20.28 22.5C19.6 22.9 18.88 23.2 18.1 23.38L17.6 25.38C17.5 25.78 17.15 26.03 16.75 26.03H15.25C14.85 26.03 14.5 25.78 14.4 25.38L13.9 23.38C13.12 23.2 12.4 22.9 11.72 22.5L9.98 23.56C9.64 23.76 9.2 23.71 8.92 23.43L7.86 22.37C7.58 22.09 7.53 21.65 7.73 21.31L8.79 19.57C8.39 18.89 8.09 18.17 7.91 17.39L5.91 16.89C5.51 16.79 5.26 16.44 5.26 16.04V14.54C5.26 14.14 5.51 13.79 5.91 13.69L7.91 13.19C8.09 12.41 8.39 11.69 8.79 11.01L7.73 9.27C7.53 8.93 7.58 8.49 7.86 8.21L8.92 7.15C9.2 6.87 9.64 6.82 9.98 7.02L11.72 8.08C12.4 7.68 13.12 7.38 13.9 7.2L14.4 5.2Z"
      transform="translate(0, 0.7)"
      fill="#E2E8F0"
    />
    <circle cx="16" cy="16" r="5.5" fill="#0284C7" />
    <circle cx="16" cy="16" r="3" fill="#FFFFFF" />
    <MacOSBevelOverlay id="mac3d_pcset_sheen" dark />
  </svg>
);

export const MacOSFileExplorerIcon: React.FC<MacOSIconProps> = ({
  className = "w-5 h-5",
  style,
}) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`fluent-3d-icon fluent-3d-app-icon fluent-3d-app-icon--full ${className} shrink-0`}
    style={style}
  >
    <defs>
      <linearGradient id="mac3d_fe_bg" x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#E0F2FE" />
        <stop offset="55%" stopColor="#BAE6FD" />
        <stop offset="100%" stopColor="#7DD3FC" />
      </linearGradient>
      <linearGradient
        id="mac3d_fe_front"
        x1="5"
        y1="11"
        x2="27"
        y2="25"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#FDE047" />
        <stop offset="55%" stopColor="#FBBF24" />
        <stop offset="100%" stopColor="#F59E0B" />
      </linearGradient>
      <linearGradient
        id="mac3d_fe_sheen"
        x1="16"
        y1="0"
        x2="16"
        y2="16"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
        <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
      </linearGradient>
      <filter id="mac3d_fe_shadow" x="-15%" y="-15%" width="130%" height="130%">
        <feDropShadow dx="0" dy="1.4" stdDeviation="1" floodColor="#0369A1" floodOpacity="0.28" />
      </filter>
    </defs>
    <path d={FULL_SQUARE_PATH} fill="url(#mac3d_fe_bg)" />
    <g filter="url(#mac3d_fe_shadow)">
      <path
        d="M5 8.5C5 7.2 6.05 6.1 7.4 6.1H12.6C13.35 6.1 14.05 6.48 14.5 7.1L15.6 8.6C15.9 9.05 16.4 9.3 17 9.3H24.6C25.95 9.3 27 10.35 27 11.7V22.8C27 24.15 25.95 25.2 24.6 25.2H7.4C6.05 25.2 5 24.15 5 22.8V8.5Z"
        fill="#D97706"
      />
      <path d="M6.8 9H25.2V13H6.8Z" fill="#FFFFFF" />
      <path
        d="M4.5 12.6C4.5 11.25 5.6 10.1 7 10.1H25C26.4 10.1 27.5 11.25 27.5 12.6V23.2C27.5 24.6 26.4 25.7 25 25.7H7C5.6 25.7 4.5 24.6 4.5 23.2V12.6Z"
        fill="url(#mac3d_fe_front)"
      />
      <path
        d="M11 21.4C11 20.5 11.7 19.8 12.6 19.8H19.4C20.3 19.8 21 20.5 21 21.4V25.5C21 26.4 20.3 27.1 19.4 27.1H12.6C11.7 27.1 11 26.4 11 25.5V21.4Z"
        fill="#0078D4"
      />
    </g>
    <MacOSBevelOverlay id="mac3d_fe_sheen" />
  </svg>
);

export const MacOSWeatherIcon: React.FC<MacOSIconProps> = ({ className = "w-5 h-5", style }) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`fluent-3d-icon fluent-3d-app-icon fluent-3d-app-icon--full ${className} shrink-0`}
    style={style}
  >
    <defs>
      <linearGradient
        id="mac3d_weather_bg"
        x1="0"
        y1="0"
        x2="32"
        y2="32"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#38BDF8" />
        <stop offset="55%" stopColor="#0284C7" />
        <stop offset="100%" stopColor="#0369A1" />
      </linearGradient>
      <linearGradient
        id="mac3d_weather_sun"
        x1="6"
        y1="5"
        x2="19"
        y2="18"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#FEF08A" />
        <stop offset="55%" stopColor="#FBBF24" />
        <stop offset="100%" stopColor="#F59E0B" />
      </linearGradient>
      <linearGradient
        id="mac3d_weather_cloud"
        x1="10"
        y1="13"
        x2="25"
        y2="27"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="100%" stopColor="#E2E8F0" />
      </linearGradient>
      <linearGradient
        id="mac3d_weather_sheen"
        x1="16"
        y1="0"
        x2="16"
        y2="16"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.9" />
        <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
      </linearGradient>
      <filter id="mac3d_weather_shadow" x="-15%" y="-15%" width="130%" height="130%">
        <feDropShadow dx="0" dy="1.4" stdDeviation="1" floodColor="#0C4A6E" floodOpacity="0.35" />
      </filter>
    </defs>
    <path d={FULL_SQUARE_PATH} fill="url(#mac3d_weather_bg)" />
    <circle cx="12.2" cy="11.4" r="6.6" fill="url(#mac3d_weather_sun)" />
    <g filter="url(#mac3d_weather_shadow)">
      <path
        d="M9.6 24.8H22.8C25.4 24.8 27.5 22.7 27.5 20.1C27.5 17.7 25.7 15.7 23.3 15.5C22.4 12.8 19.9 10.9 16.9 10.9C13.3 10.9 10.3 13.6 10 17.1C8 17.6 6.5 19.3 6.5 21.4C6.5 23.3 7.9 24.8 9.6 24.8Z"
        fill="url(#mac3d_weather_cloud)"
      />
    </g>
    <MacOSBevelOverlay id="mac3d_weather_sheen" />
  </svg>
);

export const MacOSNotepadIcon: React.FC<MacOSIconProps> = ({ className = "w-5 h-5", style }) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`fluent-3d-icon fluent-3d-app-icon fluent-3d-app-icon--full ${className} shrink-0`}
    style={style}
  >
    <defs>
      <linearGradient
        id="mac3d_pad_bg"
        x1="0"
        y1="0"
        x2="32"
        y2="32"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#FEF08A" />
        <stop offset="55%" stopColor="#FACC15" />
        <stop offset="100%" stopColor="#EAB308" />
      </linearGradient>
      <linearGradient
        id="mac3d_pad_sheen"
        x1="16"
        y1="0"
        x2="16"
        y2="16"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.9" />
        <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
      </linearGradient>
    </defs>
    <path d={FULL_SQUARE_PATH} fill="url(#mac3d_pad_bg)" />
    <path d="M0 0H32V7.2H0Z" fill="#D97706" fillOpacity="0.45" />
    <path
      d="M7.5 3.6C7.5 2.7 8.2 2 9 2C9.8 2 10.5 2.7 10.5 3.6V6.2C10.5 7 9.8 7.7 9 7.7C8.2 7.7 7.5 7 7.5 6.2V3.6Z"
      fill="#451A03"
    />
    <path
      d="M14.5 3.6C14.5 2.7 15.2 2 16 2C16.8 2 17.5 2.7 17.5 3.6V6.2C17.5 7 16.8 7.7 16 7.7C15.2 7.7 14.5 7 14.5 6.2V3.6Z"
      fill="#451A03"
    />
    <path
      d="M21.5 3.6C21.5 2.7 22.2 2 23 2C23.8 2 24.5 2.7 24.5 3.6V6.2C24.5 7 23.8 7.7 23 7.7C22.2 7.7 21.5 7 21.5 6.2V3.6Z"
      fill="#451A03"
    />
    <path
      d="M5.5 12.6H26.5M5.5 18H26.5M5.5 23.4H19.5"
      stroke="#92400E"
      strokeOpacity="0.58"
      strokeWidth="2.1"
      strokeLinecap="round"
    />
    <MacOSBevelOverlay id="mac3d_pad_sheen" />
  </svg>
);

export const MacOSPhotosIcon: React.FC<MacOSIconProps> = ({ className = "w-5 h-5", style }) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`fluent-3d-icon fluent-3d-app-icon fluent-3d-app-icon--full ${className} shrink-0`}
    style={style}
  >
    <defs>
      <linearGradient
        id="mac3d_photos_sky"
        x1="0"
        y1="0"
        x2="32"
        y2="32"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#1D4ED8" />
        <stop offset="55%" stopColor="#0284C7" />
        <stop offset="100%" stopColor="#0F172A" />
      </linearGradient>
      <linearGradient
        id="mac3d_photos_mtl"
        x1="3"
        y1="12"
        x2="21"
        y2="32"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#E0F2FE" />
        <stop offset="45%" stopColor="#7DD3FC" />
        <stop offset="100%" stopColor="#0EA5E9" />
      </linearGradient>
      <linearGradient
        id="mac3d_photos_mtr"
        x1="14"
        y1="15"
        x2="31"
        y2="32"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#F0F9FF" />
        <stop offset="45%" stopColor="#BAE6FD" />
        <stop offset="100%" stopColor="#38BDF8" />
      </linearGradient>
      <linearGradient
        id="mac3d_photos_sheen"
        x1="16"
        y1="0"
        x2="16"
        y2="16"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.88" />
        <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
      </linearGradient>
    </defs>
    <path d={FULL_SQUARE_PATH} fill="url(#mac3d_photos_sky)" />
    <circle cx="22.8" cy="9.4" r="3.4" fill="#FFFFFF" />
    <path d="M-1 32L12 11.8L25 32H-1Z" fill="url(#mac3d_photos_mtl)" />
    <path d="M11 32L21.8 14.8L33 32H11Z" fill="url(#mac3d_photos_mtr)" />
    <MacOSBevelOverlay id="mac3d_photos_sheen" dark />
  </svg>
);

export const MacOSFeedbackIcon: React.FC<MacOSIconProps> = ({ className = "w-5 h-5", style }) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`fluent-3d-icon fluent-3d-app-icon fluent-3d-app-icon--full ${className} shrink-0`}
    style={style}
  >
    <defs>
      <linearGradient id="mac3d_fb_bg" x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#F472B6" />
        <stop offset="50%" stopColor="#D946EF" />
        <stop offset="100%" stopColor="#7E22CE" />
      </linearGradient>
      <linearGradient
        id="mac3d_fb_sheen"
        x1="16"
        y1="0"
        x2="16"
        y2="16"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.9" />
        <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
      </linearGradient>
      <filter id="mac3d_fb_shadow" x="-15%" y="-15%" width="130%" height="130%">
        <feDropShadow dx="0" dy="1.3" stdDeviation="1" floodColor="#4A044E" floodOpacity="0.4" />
      </filter>
    </defs>
    <path d={FULL_SQUARE_PATH} fill="url(#mac3d_fb_bg)" />
    <g filter="url(#mac3d_fb_shadow)">
      <path
        d="M5.5 10.6C5.5 8.6 7.1 7 9.1 7H22.9C24.9 7 26.5 8.6 26.5 10.6V18.8C26.5 20.8 24.9 22.4 22.9 22.4H13.2L8.4 26.3C7.75 26.82 6.8 26.36 6.8 25.53V22.2C6 21.6 5.5 20.5 5.5 19.2V10.6Z"
        fill="#FFFFFF"
      />
      <path d="M10 12.6H22M10 16.8H17.5" stroke="#A21CAF" strokeWidth="2.2" strokeLinecap="round" />
    </g>
    <MacOSBevelOverlay id="mac3d_fb_sheen" />
  </svg>
);

export const MacOSSodverIcon: React.FC<MacOSIconProps> = ({ className = "w-5 h-5", style }) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`fluent-3d-icon fluent-3d-app-icon fluent-3d-app-icon--full ${className} shrink-0`}
    style={style}
  >
    <defs>
      <linearGradient
        id="mac3d_sod_bg"
        x1="0"
        y1="0"
        x2="32"
        y2="32"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="55%" stopColor="#E0F2FE" />
        <stop offset="100%" stopColor="#BAE6FD" />
      </linearGradient>
      <linearGradient
        id="mac3d_sod_rim"
        x1="5"
        y1="5"
        x2="21"
        y2="21"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#38BDF8" />
        <stop offset="100%" stopColor="#00529B" />
      </linearGradient>
      <linearGradient
        id="mac3d_sod_sheen"
        x1="16"
        y1="0"
        x2="16"
        y2="16"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
        <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
      </linearGradient>
    </defs>
    <path d={FULL_SQUARE_PATH} fill="url(#mac3d_sod_bg)" />
    <path d="M18.6 18.6L25.8 25.8" stroke="#00529B" strokeWidth="3.4" strokeLinecap="round" />
    <circle cx="13.5" cy="13.5" r="7.2" fill="url(#mac3d_sod_rim)" />
    <circle cx="13.5" cy="13.5" r="4.8" fill="#7DD3FC" />
    <path
      d="M10.5 11.2C11.2 10.3 12.2 9.9 13.4 9.9"
      stroke="#FFFFFF"
      strokeWidth="1.4"
      strokeLinecap="round"
    />
    <MacOSBevelOverlay id="mac3d_sod_sheen" />
  </svg>
);

export const MacOSClockIcon: React.FC<MacOSIconProps> = ({ className = "w-5 h-5", style }) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`fluent-3d-icon fluent-3d-app-icon fluent-3d-app-icon--full ${className} shrink-0`}
    style={style}
  >
    <defs>
      <linearGradient
        id="mac3d_clock_bg"
        x1="0"
        y1="0"
        x2="32"
        y2="32"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#26292E" />
        <stop offset="100%" stopColor="#141619" />
      </linearGradient>
      <linearGradient
        id="mac3d_clock_dial"
        x1="6"
        y1="4"
        x2="26"
        y2="28"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="100%" stopColor="#F1F5F9" />
      </linearGradient>
      <linearGradient
        id="mac3d_clock_sheen"
        x1="16"
        y1="0"
        x2="16"
        y2="16"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.85" />
        <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
      </linearGradient>
    </defs>
    <path d={FULL_SQUARE_PATH} fill="url(#mac3d_clock_bg)" />
    <circle cx="16" cy="16" r="12.6" fill="url(#mac3d_clock_dial)" />
    <circle cx="16" cy="6.2" r="0.85" fill="#1E293B" />
    <circle cx="25.8" cy="16" r="0.85" fill="#1E293B" />
    <circle cx="16" cy="25.8" r="0.85" fill="#1E293B" />
    <circle cx="6.2" cy="16" r="0.85" fill="#1E293B" />
    <circle cx="20.9" cy="7.5" r="0.65" fill="#475569" />
    <circle cx="24.5" cy="11.1" r="0.65" fill="#475569" />
    <circle cx="24.5" cy="20.9" r="0.65" fill="#475569" />
    <circle cx="20.9" cy="24.5" r="0.65" fill="#475569" />
    <circle cx="11.1" cy="24.5" r="0.65" fill="#475569" />
    <circle cx="7.5" cy="20.9" r="0.65" fill="#475569" />
    <circle cx="7.5" cy="11.1" r="0.65" fill="#475569" />
    <circle cx="11.1" cy="7.5" r="0.65" fill="#475569" />
    <path d="M16 16L11 12.6" stroke="#111827" strokeWidth="2.1" strokeLinecap="round" />
    <path d="M16 16L22.6 11.4" stroke="#111827" strokeWidth="1.8" strokeLinecap="round" />
    <path d="M16 16V25.2" stroke="#F59E0B" strokeWidth="1.15" strokeLinecap="round" />
    <circle cx="16" cy="16" r="1.5" fill="#111827" />
    <circle cx="16" cy="16" r="0.7" fill="#F59E0B" />
    <MacOSBevelOverlay id="mac3d_clock_sheen" dark />
  </svg>
);

export const MacOSProjectOdionIcon: React.FC<MacOSIconProps> = ({
  className = "w-5 h-5",
  style,
}) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`fluent-3d-icon fluent-3d-app-icon fluent-3d-app-icon--full ${className} shrink-0`}
    style={style}
  >
    <defs>
      <linearGradient
        id="mac3d_odion_bg"
        x1="0"
        y1="0"
        x2="32"
        y2="32"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#38BDF8" />
        <stop offset="52%" stopColor="#0078D4" />
        <stop offset="100%" stopColor="#1E3A8A" />
      </linearGradient>
      <linearGradient
        id="mac3d_odion_sheen"
        x1="16"
        y1="0"
        x2="16"
        y2="16"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.9" />
        <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
      </linearGradient>
      <filter id="mac3d_odion_shadow" x="-15%" y="-15%" width="130%" height="130%">
        <feDropShadow dx="0" dy="1.3" stdDeviation="1" floodColor="#0F172A" floodOpacity="0.35" />
      </filter>
    </defs>
    <path d={FULL_SQUARE_PATH} fill="url(#mac3d_odion_bg)" />
    <g filter="url(#mac3d_odion_shadow)">
      <path
        d="M14.4 5.2C14.5 4.8 14.85 4.55 15.25 4.55H16.75C17.15 4.55 17.5 4.8 17.6 5.2L18.1 7.2C18.88 7.38 19.6 7.68 20.28 8.08L22.02 7.02C22.36 6.82 22.8 6.87 23.08 7.15L24.14 8.21C24.42 8.49 24.47 8.93 24.27 9.27L23.21 11.01C23.61 11.69 23.91 12.41 24.09 13.19L26.09 13.69C26.49 13.79 26.74 14.14 26.74 14.54V16.04C26.74 16.44 26.49 16.79 26.09 16.89L24.09 17.39C23.91 18.17 23.61 18.89 23.21 19.57L24.27 21.31C24.47 21.65 24.42 22.09 24.14 22.37L23.08 23.43C22.8 23.71 22.36 23.76 22.02 23.56L20.28 22.5C19.6 22.9 18.88 23.2 18.1 23.38L17.6 25.38C17.5 25.78 17.15 26.03 16.75 26.03H15.25C14.85 26.03 14.5 25.78 14.4 25.38L13.9 23.38C13.12 23.2 12.4 22.9 11.72 22.5L9.98 23.56C9.64 23.76 9.2 23.71 8.92 23.43L7.86 22.37C7.58 22.09 7.53 21.65 7.73 21.31L8.79 19.57C8.39 18.89 8.09 18.17 7.91 17.39L5.91 16.89C5.51 16.79 5.26 16.44 5.26 16.04V14.54C5.26 14.14 5.51 13.79 5.91 13.69L7.91 13.19C8.09 12.41 8.39 11.69 8.79 11.01L7.73 9.27C7.53 8.93 7.58 8.49 7.86 8.21L8.92 7.15C9.2 6.87 9.64 6.82 9.98 7.02L11.72 8.08C12.4 7.68 13.12 7.38 13.9 7.2L14.4 5.2Z"
        transform="translate(0, 0.7)"
        fill="#FFFFFF"
      />
      <circle cx="16" cy="16" r="5.5" fill="#7DD3FC" />
      <circle cx="16" cy="16" r="2.9" fill="#0284C7" />
    </g>
    <MacOSBevelOverlay id="mac3d_odion_sheen" />
  </svg>
);

export const MacOSScreensightIcon: React.FC<MacOSIconProps> = ({
  className = "w-5 h-5",
  style,
}) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`fluent-3d-icon fluent-3d-app-icon fluent-3d-app-icon--full ${className} shrink-0`}
    style={style}
  >
    <defs>
      <linearGradient
        id="mac3d_sight_bg"
        x1="0"
        y1="0"
        x2="32"
        y2="32"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#38BDF8" />
        <stop offset="52%" stopColor="#0284C7" />
        <stop offset="100%" stopColor="#0369A1" />
      </linearGradient>
      <linearGradient
        id="mac3d_sight_sheen"
        x1="16"
        y1="0"
        x2="16"
        y2="16"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.9" />
        <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
      </linearGradient>
    </defs>
    <path d={FULL_SQUARE_PATH} fill="url(#mac3d_sight_bg)" />
    <path
      d="M7.5 11.8V9C7.5 8.17 8.17 7.5 9 7.5H11.8"
      stroke="#FFFFFF"
      strokeWidth="2.3"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M20.2 7.5H23C23.83 7.5 24.5 8.17 24.5 9V11.8"
      stroke="#FFFFFF"
      strokeWidth="2.3"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M24.5 20.2V23C24.5 23.83 23.83 24.5 23 24.5H20.2"
      stroke="#FFFFFF"
      strokeWidth="2.3"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M11.8 24.5H9C8.17 24.5 7.5 23.83 7.5 23V20.2"
      stroke="#FFFFFF"
      strokeWidth="2.3"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path d="M16 11.8V20.2M11.8 16H20.2" stroke="#FFFFFF" strokeWidth="2.3" strokeLinecap="round" />
    <MacOSBevelOverlay id="mac3d_sight_sheen" />
  </svg>
);

export const MacOSTaskManagerIcon: React.FC<MacOSIconProps> = ({
  className = "w-5 h-5",
  style,
}) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`fluent-3d-icon fluent-3d-app-icon fluent-3d-app-icon--full ${className} shrink-0`}
    style={style}
  >
    <defs>
      <linearGradient id="mac3d_tm_bg" x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#1E293B" />
        <stop offset="55%" stopColor="#0F172A" />
        <stop offset="100%" stopColor="#020617" />
      </linearGradient>
      <linearGradient
        id="mac3d_tm_sheen"
        x1="16"
        y1="0"
        x2="16"
        y2="16"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.85" />
        <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
      </linearGradient>
    </defs>
    <path d={FULL_SQUARE_PATH} fill="url(#mac3d_tm_bg)" />
    <path
      d="M8 0V32M16 0V32M24 0V32M0 8H32M0 16H32M0 24H32"
      stroke="#38BDF8"
      strokeOpacity="0.16"
      strokeWidth="0.8"
    />
    <path
      d="M2 16.5H8.5L11.6 9.5L15.6 22.5L19.4 11.5L22.2 16.5H30"
      stroke="#34D399"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <MacOSBevelOverlay id="mac3d_tm_sheen" dark />
  </svg>
);

export const MacOSSoundMemosIcon: React.FC<MacOSIconProps> = ({ className = "w-5 h-5", style }) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`fluent-3d-icon fluent-3d-app-icon fluent-3d-app-icon--full ${className} shrink-0`}
    style={style}
  >
    <defs>
      <linearGradient id="mac3d_sm_bg" x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FB7185" />
        <stop offset="52%" stopColor="#E11D48" />
        <stop offset="100%" stopColor="#9F1239" />
      </linearGradient>
      <linearGradient
        id="mac3d_sm_sheen"
        x1="16"
        y1="0"
        x2="16"
        y2="16"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.9" />
        <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
      </linearGradient>
    </defs>
    <path d={FULL_SQUARE_PATH} fill="url(#mac3d_sm_bg)" />
    <path
      d="M5.5 16H6.5M8.5 13V19M11.5 10.5V21.5M14.5 7.5V24.5M17.5 11.5V20.5M20.5 8.5V23.5M23.5 13.5V18.5M26.5 16H27.5"
      stroke="#FFFFFF"
      strokeWidth="2.1"
      strokeLinecap="round"
    />
    <MacOSBevelOverlay id="mac3d_sm_sheen" />
  </svg>
);

export const MacOSFolderGraphic: React.FC<MacOSIconProps> = ({ className = "w-5 h-5", style }) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`fluent-3d-icon fluent-3d-app-icon fluent-3d-app-icon--full ${className} shrink-0`}
    style={style}
  >
    <defs>
      <linearGradient
        id="mac3d_folder_back"
        x1="0"
        y1="0"
        x2="32"
        y2="14"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#38BDF8" />
        <stop offset="100%" stopColor="#0284C7" />
      </linearGradient>
      <linearGradient
        id="mac3d_folder_front"
        x1="0"
        y1="9"
        x2="32"
        y2="32"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#7DD3FC" />
        <stop offset="50%" stopColor="#38BDF8" />
        <stop offset="100%" stopColor="#0369A1" />
      </linearGradient>
      <linearGradient
        id="mac3d_folder_sheen"
        x1="16"
        y1="0"
        x2="16"
        y2="16"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.9" />
        <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
      </linearGradient>
    </defs>
    <path d={FULL_SQUARE_PATH} fill="url(#mac3d_folder_back)" />
    <path
      d="M0 9.5H12.5C13.8 9.5 14.9 8.8 15.6 7.8L17.4 5.5C18.1 4.6 19.2 4 20.5 4H32V32H0V9.5Z"
      fill="#0369A1"
      fillOpacity="0.28"
    />
    <path d="M0 10.5H32V32H0Z" fill="url(#mac3d_folder_front)" />
    <path d="M0 10.5H32" stroke="#E0F2FE" strokeOpacity="0.85" strokeWidth="1" />
    <MacOSBevelOverlay id="mac3d_folder_sheen" />
  </svg>
);

export const MacOSComputerGraphic: React.FC<MacOSIconProps> = ({
  className = "w-5 h-5",
  style,
}) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`fluent-3d-icon fluent-3d-app-icon fluent-3d-app-icon--full ${className} shrink-0`}
    style={style}
  >
    <defs>
      <linearGradient id="mac3d_pc_bg" x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#F1F5F9" />
        <stop offset="100%" stopColor="#94A3B8" />
      </linearGradient>
      <linearGradient
        id="mac3d_pc_scr"
        x1="6"
        y1="6"
        x2="26"
        y2="20"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#60CDFF" />
        <stop offset="55%" stopColor="#0284C7" />
        <stop offset="100%" stopColor="#1E3A8A" />
      </linearGradient>
      <linearGradient
        id="mac3d_pc_sheen"
        x1="16"
        y1="0"
        x2="16"
        y2="16"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
        <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
      </linearGradient>
    </defs>
    <path d={FULL_SQUARE_PATH} fill="url(#mac3d_pc_bg)" />
    <path d="M13 21.5H19L20 25.5H12L13 21.5Z" fill="#64748B" />
    <path
      d="M10 25.5C10 24.95 10.45 24.5 11 24.5H21C21.55 24.5 22 24.95 22 25.5C22 26.05 21.55 26.5 21 26.5H11C10.45 26.5 10 26.05 10 25.5Z"
      fill="#475569"
    />
    <path
      d="M4.8 7.5C4.8 6.4 5.7 5.5 6.8 5.5H25.2C26.3 5.5 27.2 6.4 27.2 7.5V20C27.2 21.1 26.3 22 25.2 22H6.8C5.7 22 4.8 21.1 4.8 20V7.5Z"
      fill="#0F172A"
    />
    <path
      d="M6.3 7.5C6.3 7.2 6.5 7 6.8 7H25.2C25.5 7 25.7 7.2 25.7 7.5V19.6C25.7 19.9 25.5 20.1 25.2 20.1H6.8C6.5 20.1 6.3 19.9 6.3 19.6V7.5Z"
      fill="url(#mac3d_pc_scr)"
    />
    <MacOSBevelOverlay id="mac3d_pc_sheen" />
  </svg>
);

export const MacOSRecycleTrashGraphic: React.FC<MacOSIconProps & { isEmpty: boolean }> = ({
  className = "w-5 h-5",
  style,
  isEmpty,
}) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`fluent-3d-icon fluent-3d-app-icon fluent-3d-app-icon--full ${className} shrink-0`}
    style={style}
  >
    <defs>
      <linearGradient
        id="mac3d_trash_bg"
        x1="0"
        y1="0"
        x2="32"
        y2="32"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#F8FAFC" />
        <stop offset="100%" stopColor="#CBD5E1" />
      </linearGradient>
      <linearGradient
        id="mac3d_trash_sheen"
        x1="16"
        y1="0"
        x2="16"
        y2="16"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
        <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
      </linearGradient>
    </defs>
    <path d={FULL_SQUARE_PATH} fill="url(#mac3d_trash_bg)" />
    {!isEmpty && (
      <>
        <path
          d="M10.5 6.5L16.5 5.2L18 11.5H11.5L10.5 6.5Z"
          fill="#FFFFFF"
          stroke="#94A3B8"
          strokeWidth="0.7"
        />
        <path
          d="M16.5 5.8L22 7.2L20.5 12H15.5L16.5 5.8Z"
          fill="#BAE6FD"
          stroke="#38BDF8"
          strokeWidth="0.7"
        />
      </>
    )}
    <path
      d="M8.5 10.5H23.5L21.5 25C21.3 26.1 20.3 26.8 19.2 26.8H12.8C11.7 26.8 10.7 26.1 10.5 25L8.5 10.5Z"
      fill="#94A3B8"
      fillOpacity="0.55"
      stroke="#64748B"
      strokeWidth="1"
    />
    <ellipse
      cx="16"
      cy="10.5"
      rx="7.8"
      ry="1.8"
      fill="#E2E8F0"
      stroke="#64748B"
      strokeWidth="0.9"
    />
    <path
      d="M12.5 14V23M16 14V23M19.5 14V23"
      stroke="#475569"
      strokeOpacity="0.45"
      strokeWidth="1.2"
      strokeLinecap="round"
    />
    <MacOSBevelOverlay id="mac3d_trash_sheen" />
  </svg>
);

export const MacOSTaskViewIcon: React.FC<MacOSIconProps> = ({ className = "w-5 h-5", style }) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`fluent-3d-icon fluent-3d-app-icon fluent-3d-app-icon--full ${className} shrink-0`}
    style={style}
  >
    <defs>
      <linearGradient id="mac3d_tv_bg" x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#334155" />
        <stop offset="100%" stopColor="#0F172A" />
      </linearGradient>
      <linearGradient
        id="mac3d_tv_sheen"
        x1="16"
        y1="0"
        x2="16"
        y2="16"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.85" />
        <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
      </linearGradient>
    </defs>
    <path d={FULL_SQUARE_PATH} fill="url(#mac3d_tv_bg)" />
    <path
      d="M5.5 7.5C5.5 6.4 6.4 5.5 7.5 5.5H15.5C16.6 5.5 17.5 6.4 17.5 7.5V14.5C17.5 15.6 16.6 16.5 15.5 16.5H7.5C6.4 16.5 5.5 15.6 5.5 14.5V7.5Z"
      fill="#38BDF8"
    />
    <path
      d="M18.5 10.5C18.5 9.4 19.4 8.5 20.5 8.5H25.5C26.6 8.5 27.5 9.4 27.5 10.5V16.5C27.5 17.6 26.6 18.5 25.5 18.5H20.5C19.4 18.5 18.5 17.6 18.5 16.5V10.5Z"
      fill="#818CF8"
    />
    <path
      d="M9 18.5C9 17.4 9.9 16.5 11 16.5H23C24.1 16.5 25 17.4 25 18.5V24.5C25 25.6 24.1 26.5 23 26.5H11C9.9 26.5 9 25.6 9 24.5V18.5Z"
      fill="#F8FAFC"
    />
    <MacOSBevelOverlay id="mac3d_tv_sheen" dark />
  </svg>
);

export const MacOSDirectCommandIcon: React.FC<MacOSIconProps> = ({
  className = "w-5 h-5",
  style,
}) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`fluent-3d-icon fluent-3d-app-icon fluent-3d-app-icon--full direct-command-dock-icon ${className} shrink-0`}
    style={style}
  >
    <defs>
      <linearGradient
        id="mac3d_cmd_bg"
        x1="0"
        y1="0"
        x2="32"
        y2="32"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#1F242D" />
        <stop offset="100%" stopColor="#0D1117" />
      </linearGradient>
      <linearGradient
        id="mac3d_cmd_sheen"
        x1="16"
        y1="0"
        x2="16"
        y2="16"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.85" />
        <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
      </linearGradient>
    </defs>
    <path d={FULL_SQUARE_PATH} fill="url(#mac3d_cmd_bg)" />
    <path
      d="M7.5 11L13.5 15.8L7.5 20.6"
      stroke="#34D399"
      strokeWidth="2.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path d="M15.5 20.8H24.5" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" />
    <MacOSBevelOverlay id="mac3d_cmd_sheen" dark />
  </svg>
);
