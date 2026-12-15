// @ts-nocheck -- ported as-is from the original Sparkle project, which was not written for this strict TypeScript setup.
import React from "react";
import { useSettings } from "../hooks/useSettings";
import { Code2, MessageSquare } from "@/sparkle/components/FluentRegularIcons";
import {
  MacOSArticlesIcon,
  MacOSCalculatorIcon,
  MacOSCameraIcon,
  MacOSClockIcon,
  MacOSCraftmineIcon,
  MacOSDiscordIcon,
  MacOSDrawsIcon,
  MacOSFeedbackIcon,
  MacOSFileExplorerIcon,
  MacOSFolderSearchIcon,
  MacOSGalleryIcon,
  MacOSHomeIcon,
  MacOSHtmlWriterIcon,
  MacOSMailIcon,
  MacOSMapsIcon,
  MacOSNotepadIcon,
  MacOSNotesIcon,
  MacOSPcSettingsIcon,
  MacOSPhotopeaIcon,
  MacOSPhotosIcon,
  MacOSProjectOdionIcon,
  MacOSScreenbugIcon,
  MacOSScreensightIcon,
  MacOSSearchIcon,
  MacOSSettingsIcon,
  MacOSSodverIcon,
  MacOSSoundMemosIcon,
  MacOSTaskManagerIcon,
  MacOSUpdatesIcon,
  MacOSWatchIcon,
  MacOSWeatherIcon,
} from "./MacOSFramedIcons";

interface Fluent3DIconProps {
  className?: string;
  style?: React.CSSProperties;
}

const useUpdatedFluentIconsEnabled = (): boolean => {
  const { settings } = useSettings();
  return Boolean(settings.updatedFluentIcons);
};

const useFramedIconsEnabled = (): boolean => {
  const { settings } = useSettings();
  return Boolean(settings.framedIcons);
};

const ImageIcon: React.FC<
  Fluent3DIconProps & { src: string; alt: string; pixelated?: boolean }
> = ({ src, alt, className = "w-5 h-5", style, pixelated }) => (
  <div
    className={`fluent-3d-icon fluent-3d-app-icon ${className} shrink-0 flex items-center justify-center`}
    style={style}
  >
    <img
      src={src}
      alt={alt}
      draggable={false}
      className="fluent-3d-icon w-[17px] h-[17px] max-w-full max-h-full shrink-0 object-contain"
      style={pixelated ? { imageRendering: "pixelated" } : undefined}
    />
  </div>
);

const Fluent3DHomeSvg: React.FC<Fluent3DIconProps> = ({ className = "w-5 h-5", style }) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`fluent-3d-icon fluent-3d-app-icon ${className} shrink-0`}
    style={style}
  >
    <defs>
      <linearGradient
        id="fl3d_home_roof"
        x1="4"
        y1="4"
        x2="28"
        y2="17"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#60CDFF" />
        <stop offset="52%" stopColor="#0078D4" />
        <stop offset="100%" stopColor="#004E8C" />
      </linearGradient>
      <linearGradient
        id="fl3d_home_body"
        x1="6"
        y1="13"
        x2="26"
        y2="29"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#38BDF8" />
        <stop offset="55%" stopColor="#0284C7" />
        <stop offset="100%" stopColor="#075985" />
      </linearGradient>
      <linearGradient
        id="fl3d_home_door"
        x1="13"
        y1="18"
        x2="19"
        y2="28"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#FDE047" />
        <stop offset="100%" stopColor="#EA580C" />
      </linearGradient>
      <filter id="fl3d_home_shadow" x="-15%" y="-15%" width="130%" height="130%">
        <feDropShadow dx="0" dy="1.4" stdDeviation="1.1" floodColor="#000" floodOpacity="0.26" />
      </filter>
    </defs>
    <g filter="url(#fl3d_home_shadow)">
      <path
        d="M6.5 14.5L16 6.8L25.5 14.5V26.2C25.5 27.42 24.52 28.4 23.3 28.4H8.7C7.48 28.4 6.5 27.42 6.5 26.2V14.5Z"
        fill="url(#fl3d_home_body)"
      />
      <path
        d="M3.4 14.4C2.65 15.05 2.9 16.2 3.9 16.2H28.1C29.1 16.2 29.35 15.05 28.6 14.4L16.95 4.4C16.4 3.95 15.6 3.95 15.05 4.4L3.4 14.4Z"
        fill="url(#fl3d_home_roof)"
      />
      <rect x="13" y="18.6" width="6" height="9.8" rx="1.6" fill="url(#fl3d_home_door)" />
      <circle cx="17.4" cy="23.5" r="0.75" fill="#FEF3C7" />
      <rect x="8.6" y="18.6" width="2.8" height="2.8" rx="0.8" fill="#E0F2FE" fillOpacity="0.9" />
    </g>
  </svg>
);

// 1. Home - Microsoft Fluent Design Home (scaled down slightly)
export const Fluent3DHomeIcon: React.FC<Fluent3DIconProps> = ({ className = "w-5 h-5", style }) => {
  const [loadError, setLoadError] = React.useState(false);
  const useFramedIcons = useFramedIconsEnabled();
  const useCustomSvg = useUpdatedFluentIconsEnabled();

  if (useFramedIcons) {
    return <MacOSHomeIcon className={className} style={style} />;
  }

  if (useCustomSvg) {
    return <Fluent3DHomeSvg className={className} style={style} />;
  }

  return (
    <div
      className={`fluent-3d-icon fluent-3d-app-icon ${className} shrink-0 flex items-center justify-center`}
      style={style}
    >
      {!loadError ? (
        <img
          src="https://www.elevenforum.com/data/attachments/30/30188-c9f25938bd40f9c2e3af267cc96b3e28.jpg?hash=yfJZOL1A-c"
          alt="Home"
          referrerPolicy="no-referrer"
          className="w-[17px] h-[17px] max-w-full max-h-full shrink-0 object-contain rounded-[2px]"
          onError={() => setLoadError(true)}
        />
      ) : (
        <Fluent3DHomeSvg className="w-[17px] h-[17px] max-w-full max-h-full" />
      )}
    </div>
  );
};

// 2. Articles - 3D Red Megaphone
export const Fluent3DArticlesIcon: React.FC<Fluent3DIconProps> = ({
  className = "w-5 h-5",
  style,
}) => {
  const useFramedIcons = useFramedIconsEnabled();
  const useCustomSvg = useUpdatedFluentIconsEnabled();
  if (useFramedIcons) {
    return <MacOSArticlesIcon className={className} style={style} />;
  }
  if (useCustomSvg) {
    return (
      <svg
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`fluent-3d-icon fluent-3d-app-icon ${className} shrink-0`}
        style={style}
      >
        <defs>
          <linearGradient
            id="fl3d_art_cone"
            x1="8"
            y1="5"
            x2="26"
            y2="22"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#FDA4AF" />
            <stop offset="42%" stopColor="#F43F5E" />
            <stop offset="100%" stopColor="#BE123C" />
          </linearGradient>
          <linearGradient
            id="fl3d_art_handle"
            x1="9"
            y1="17"
            x2="14"
            y2="27"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#475569" />
            <stop offset="100%" stopColor="#0F172A" />
          </linearGradient>
          <linearGradient
            id="fl3d_art_rim"
            x1="21"
            y1="5"
            x2="26"
            y2="22"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="#E2E8F0" />
          </linearGradient>
          <filter id="fl3d_art_shadow" x="-15%" y="-15%" width="130%" height="130%">
            <feDropShadow
              dx="0"
              dy="1.4"
              stdDeviation="1.1"
              floodColor="#000"
              floodOpacity="0.26"
            />
          </filter>
        </defs>
        <g filter="url(#fl3d_art_shadow)">
          <path
            d="M9.6 17.8L12 25.4C12.32 26.38 13.38 26.92 14.36 26.58C15.26 26.27 15.76 25.3 15.46 24.4L13.5 18.2L9.6 17.8Z"
            fill="url(#fl3d_art_handle)"
          />
          <rect x="4" y="12.2" width="4.5" height="6.8" rx="2.2" fill="#E11D48" />
          <path
            d="M7.5 12.2L22.2 6.2C23.25 5.77 24.4 6.54 24.4 7.68V23.52C24.4 24.66 23.25 25.43 22.2 25L7.5 19V12.2Z"
            fill="url(#fl3d_art_cone)"
          />
          <ellipse cx="23.8" cy="15.6" rx="2.4" ry="9.2" fill="url(#fl3d_art_rim)" />
          <ellipse cx="23.8" cy="15.6" rx="1.1" ry="5.4" fill="#9F1239" fillOpacity="0.4" />
          <path
            d="M27.6 11.8C28.8 13.1 29.2 14.4 29.2 15.6C29.2 16.8 28.8 18.1 27.6 19.4"
            stroke="#FDA4AF"
            strokeWidth="1.9"
            strokeLinecap="round"
          />
        </g>
      </svg>
    );
  }
  return (
    <ImageIcon
      src="/icons/sidebar/update-blogs.png"
      alt="Update blogs"
      className={className}
      style={style}
    />
  );
};

// 3. Updates - 3D Yellow-Orange (Vàng cam) Sync Arrows
export const Fluent3DUpdatesIcon: React.FC<Fluent3DIconProps> = ({
  className = "w-5 h-5",
  style,
}) => {
  const useFramedIcons = useFramedIconsEnabled();
  if (useFramedIcons) {
    return <MacOSUpdatesIcon className={className} style={style} />;
  }
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`fluent-3d-icon fluent-3d-app-icon ${className} shrink-0`}
      style={style}
    >
      <defs>
        <linearGradient
          id="fl3d_up_orange_top"
          x1="4"
          y1="4"
          x2="28"
          y2="16"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="35%" stopColor="#FBBF24" />
          <stop offset="70%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#EA580C" />
        </linearGradient>
        <linearGradient
          id="fl3d_up_orange_bot"
          x1="28"
          y1="28"
          x2="4"
          y2="16"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#EA580C" />
          <stop offset="35%" stopColor="#F97316" />
          <stop offset="70%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#FBBF24" />
        </linearGradient>
        <filter id="fl3d_up_shadow" x="-10%" y="-10%" width="125%" height="125%">
          <feDropShadow dx="0" dy="1.5" stdDeviation="1" floodColor="#000" floodOpacity="0.22" />
        </filter>
      </defs>
      {/* Upper Yellow-Orange Arrow */}
      <g filter="url(#fl3d_up_shadow)">
        <path
          d="M7 16C7 11.0294 11.0294 7 16 7C19.1176 7 21.8676 8.58333 23.5 11"
          stroke="url(#fl3d_up_orange_top)"
          strokeWidth="3.8"
          strokeLinecap="round"
        />
        <path
          d="M22 6L25.8 11.2L20.2 12.2"
          fill="url(#fl3d_up_orange_top)"
          stroke="url(#fl3d_up_orange_top)"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      </g>
      {/* Lower Yellow-Orange Arrow */}
      <g filter="url(#fl3d_up_shadow)">
        <path
          d="M25 16C25 20.9706 20.9706 25 16 25C12.8824 25 10.1324 23.4167 8.5 21"
          stroke="url(#fl3d_up_orange_bot)"
          strokeWidth="3.8"
          strokeLinecap="round"
        />
        <path
          d="M10 26L6.2 20.8L11.8 19.8"
          fill="url(#fl3d_up_orange_bot)"
          stroke="url(#fl3d_up_orange_bot)"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
};

export const WATCH_ICON_URL = "/assets/aistudio/image_d7edf937.png";

const Fluent3DWatchSvg: React.FC<Fluent3DIconProps> = ({ className = "w-5 h-5", style }) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`fluent-3d-icon fluent-3d-app-icon ${className} shrink-0`}
    style={style}
  >
    <defs>
      <linearGradient
        id="fl3d_watch_frame"
        x1="3"
        y1="5"
        x2="29"
        y2="26"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#60CDFF" />
        <stop offset="50%" stopColor="#0284C7" />
        <stop offset="100%" stopColor="#1E3A8A" />
      </linearGradient>
      <linearGradient
        id="fl3d_watch_screen"
        x1="5"
        y1="7"
        x2="27"
        y2="23"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#38BDF8" />
        <stop offset="50%" stopColor="#6366F1" />
        <stop offset="100%" stopColor="#EC4899" />
      </linearGradient>
      <filter id="fl3d_watch_shadow" x="-15%" y="-15%" width="130%" height="130%">
        <feDropShadow dx="0" dy="1.4" stdDeviation="1.1" floodColor="#000" floodOpacity="0.28" />
      </filter>
    </defs>
    <g filter="url(#fl3d_watch_shadow)">
      {/* Stand base */}
      <rect x="11" y="25.2" width="10" height="2.4" rx="1.2" fill="#475569" />
      <rect x="14.5" y="22.8" width="3" height="3" fill="#64748B" />
      {/* TV / Monitor Bezel */}
      <rect x="2.8" y="5" width="26.4" height="19" rx="4.2" fill="url(#fl3d_watch_frame)" />
      {/* Screen Glass */}
      <rect x="4.8" y="7" width="22.4" height="15" rx="2.6" fill="url(#fl3d_watch_screen)" />
      {/* Glossy top sheen */}
      <path
        d="M6.5 8.2H25.5"
        stroke="#FFFFFF"
        strokeOpacity="0.32"
        strokeWidth="1"
        strokeLinecap="round"
      />
      {/* Play icon */}
      <path
        d="M13.6 11.4C13.6 10.6 14.48 10.12 15.16 10.54L20.36 13.74C21 14.13 21 15.07 20.36 15.46L15.16 18.66C14.48 19.08 13.6 18.6 13.6 17.8V11.4Z"
        fill="#FFFFFF"
      />
    </g>
  </svg>
);

// 4. Watch / Movies & TV - Updated Sparkle Watch App Icon
export const Fluent3DWatchIcon: React.FC<Fluent3DIconProps> = ({
  className = "w-5 h-5",
  style,
}) => {
  const useFramedIcons = useFramedIconsEnabled();
  const useCustomSvg = useUpdatedFluentIconsEnabled();
  if (useFramedIcons) {
    return <MacOSWatchIcon className={className} style={style} />;
  }
  if (useCustomSvg) {
    return <Fluent3DWatchSvg className={className} style={style} />;
  }
  return (
    <div
      className={`fluent-3d-icon fluent-3d-app-icon ${className} shrink-0 flex items-center justify-center`}
      style={style}
    >
      <img
        src={WATCH_ICON_URL}
        alt="Watch"
        draggable={false}
        className="fluent-3d-icon w-full h-full object-contain select-none pointer-events-none"
      />
    </div>
  );
};

// 4b. Watch
export const Fluent3DWatchPreviewIcon: React.FC<Fluent3DIconProps> = Fluent3DWatchIcon;

const Fluent3DGallerySvg: React.FC<Fluent3DIconProps> = ({ className = "w-5 h-5", style }) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`fluent-3d-icon fluent-3d-app-icon ${className} shrink-0`}
    style={style}
  >
    <defs>
      <linearGradient
        id="fl3d_gal_back"
        x1="4"
        y1="4"
        x2="24"
        y2="24"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#A855F7" />
        <stop offset="100%" stopColor="#6366F1" />
      </linearGradient>
      <linearGradient
        id="fl3d_gal_sky"
        x1="8"
        y1="8"
        x2="28"
        y2="28"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#38BDF8" />
        <stop offset="60%" stopColor="#0284C7" />
        <stop offset="100%" stopColor="#1E3A8A" />
      </linearGradient>
      <linearGradient
        id="fl3d_gal_mount"
        x1="12"
        y1="18"
        x2="28"
        y2="28"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#34D399" />
        <stop offset="100%" stopColor="#059669" />
      </linearGradient>
      <filter id="fl3d_gal_shadow" x="-15%" y="-15%" width="130%" height="130%">
        <feDropShadow dx="0" dy="1.4" stdDeviation="1.1" floodColor="#000" floodOpacity="0.24" />
      </filter>
    </defs>
    {/* Back Card */}
    <rect
      x="3.5"
      y="4"
      width="19.5"
      height="19.5"
      rx="3.8"
      fill="url(#fl3d_gal_back)"
      opacity="0.72"
    />
    {/* Front Picture Card */}
    <rect
      x="8.5"
      y="8"
      width="20"
      height="20"
      rx="3.8"
      fill="url(#fl3d_gal_sky)"
      filter="url(#fl3d_gal_shadow)"
    />
    {/* Sun */}
    <circle cx="14.5" cy="13.5" r="2.5" fill="#FDE047" />
    {/* Mountains */}
    <path
      d="M8.5 24.5L13.8 18L18 22.2L22.2 17L28.5 24.5V25C28.5 26.66 27.16 28 25.5 28H11.5C9.84 28 8.5 26.66 8.5 25V24.5Z"
      fill="url(#fl3d_gal_mount)"
    />
    <path
      d="M17 23L22.2 17L28.5 24.5V25.5C28.5 26.88 27.38 28 26 28H21L17 23Z"
      fill="#10B981"
      opacity="0.55"
    />
  </svg>
);

// 5. Gallery - 3D Microsoft Photos / Gallery (scaled down like home, settings, watch)
export const Fluent3DGalleryIcon: React.FC<Fluent3DIconProps> = ({
  className = "w-5 h-5",
  style,
}) => {
  const [loadError, setLoadError] = React.useState(false);
  const useFramedIcons = useFramedIconsEnabled();
  const useCustomSvg = useUpdatedFluentIconsEnabled();

  if (useFramedIcons) {
    return <MacOSGalleryIcon className={className} style={style} />;
  }

  if (useCustomSvg) {
    return <Fluent3DGallerySvg className={className} style={style} />;
  }

  return (
    <div
      className={`fluent-3d-icon fluent-3d-app-icon ${className} shrink-0 flex items-center justify-center`}
      style={style}
    >
      {!loadError ? (
        <img
          src="https://www.elevenforum.com/data/attachments/73/73114-b7601bc81d404bb12cc522e1acb2fea8.jpg?hash=t2AbyB1AS7"
          alt="Gallery"
          referrerPolicy="no-referrer"
          className="w-[17px] h-[17px] max-w-full max-h-full shrink-0 object-contain rounded-[2px]"
          onError={() => setLoadError(true)}
        />
      ) : (
        <Fluent3DGallerySvg className="w-[17px] h-[17px] max-w-full max-h-full" />
      )}
    </div>
  );
};

// 6. Draws - 3D Artist Palette WITH PAINT BRUSH (Cọ vẽ)
export const Fluent3DDrawsIcon: React.FC<Fluent3DIconProps> = ({
  className = "w-5 h-5",
  style,
}) => {
  const useFramedIcons = useFramedIconsEnabled();
  if (useFramedIcons) {
    return <MacOSDrawsIcon className={className} style={style} />;
  }
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`fluent-3d-icon fluent-3d-app-icon ${className} shrink-0`}
      style={style}
    >
      <defs>
        <linearGradient
          id="fl3d_draw_palette"
          x1="4"
          y1="4"
          x2="28"
          y2="28"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FDE68A" />
          <stop offset="50%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
        <linearGradient
          id="fl3d_draw_brush_handle"
          x1="14"
          y1="26"
          x2="28"
          y2="12"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#B45309" />
          <stop offset="60%" stopColor="#D97706" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
        <linearGradient
          id="fl3d_draw_ferrule"
          x1="18"
          y1="18"
          x2="22"
          y2="14"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#E2E8F0" />
          <stop offset="50%" stopColor="#94A3B8" />
          <stop offset="100%" stopColor="#CBD5E1" />
        </linearGradient>
        <filter id="fl3d_draw_shadow" x="-10%" y="-10%" width="125%" height="125%">
          <feDropShadow dx="0" dy="1.5" stdDeviation="1.2" floodColor="#000" floodOpacity="0.25" />
        </filter>
      </defs>
      {/* Palette Base */}
      <g filter="url(#fl3d_draw_shadow)">
        <path
          d="M15 4C8.5 4 4 8.8 4 15C4 18.5 5.5 21.5 8 23.5C9.5 25 11 26.5 11 27C11 27.5 11.5 27.8 12 27.8H13.5C14.2 27.8 14.8 27.2 14.8 26.5C14.8 25 16 23.5 18 23.5C23.2 23.5 26.5 20 26.5 15C26.5 8.8 21.5 4 15 4Z"
          fill="url(#fl3d_draw_palette)"
        />
        {/* Thumb Hole */}
        <ellipse cx="20.5" cy="18" rx="2" ry="2.2" fill="#78350F" opacity="0.35" />
        {/* Paint Drops */}
        <circle cx="9" cy="10" r="2.2" fill="#EF4444" />
        <circle cx="8.4" cy="9.2" r="0.6" fill="#FEE2E2" />
        <circle cx="15" cy="7.5" r="2.2" fill="#3B82F6" />
        <circle cx="14.4" cy="6.7" r="0.6" fill="#EFF6FF" />
        <circle cx="21" cy="10.5" r="2.2" fill="#10B981" />
        <circle cx="20.4" cy="9.7" r="0.6" fill="#ECFDF5" />
        <circle cx="8" cy="16.5" r="2" fill="#A855F7" />
        <circle cx="7.5" cy="15.8" r="0.5" fill="#FAF5FF" />
      </g>
      {/* Paint Brush across palette */}
      <g filter="url(#fl3d_draw_shadow)">
        {/* Brush Handle */}
        <path
          d="M29 5L24 10L21.5 12.5L20 14L22 16L23.5 14.5L26 12L31 7C31.5 6.5 31.5 5.5 31 5C30.5 4.5 29.5 4.5 29 5Z"
          fill="url(#fl3d_draw_brush_handle)"
        />
        {/* Metal Ferrule */}
        <path d="M20 14L17.5 16.5L19.5 18.5L22 16L20 14Z" fill="url(#fl3d_draw_ferrule)" />
        {/* Bristles tip with vibrant paint */}
        <path
          d="M17.5 16.5L14 20C13.5 20.5 13.5 21.5 14 22L14.5 22.5L16.5 20.5L17 19L19.5 18.5L17.5 16.5Z"
          fill="#38BDF8"
        />
        <path
          d="M14 22C13.2 22.8 12.2 23.5 11.5 24C11.2 24.2 11 23.8 11.2 23.5C11.8 22.8 12.5 21.8 13.5 21L14 22Z"
          fill="#0284C7"
        />
      </g>
    </svg>
  );
};

// 7. Notes - 4 Stacked Sticky Notes (Vàng, Xanh lá, Xanh dương, Đỏ)
export const Fluent3DNotesIcon: React.FC<Fluent3DIconProps> = ({
  className = "w-5 h-5",
  style,
}) => {
  const useFramedIcons = useFramedIconsEnabled();
  const useCustomSvg = useUpdatedFluentIconsEnabled();
  if (useFramedIcons) {
    return <MacOSNotesIcon className={className} style={style} />;
  }
  if (useCustomSvg) {
    return (
      <svg
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`fluent-3d-icon fluent-3d-app-icon ${className} shrink-0`}
        style={style}
      >
        <defs>
          <linearGradient
            id="fl3d_notes_yellow"
            x1="4"
            y1="5"
            x2="24"
            y2="25"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#FEF08A" />
            <stop offset="55%" stopColor="#FDE047" />
            <stop offset="100%" stopColor="#EAB308" />
          </linearGradient>
          <filter id="fl3d_notes_shadow" x="-15%" y="-15%" width="130%" height="130%">
            <feDropShadow dx="0" dy="1.3" stdDeviation="1" floodColor="#000" floodOpacity="0.24" />
          </filter>
        </defs>
        <g filter="url(#fl3d_notes_shadow)">
          {/* Stacked bottom notes: red, blue, green */}
          <rect x="8.5" y="7.5" width="18.5" height="19.5" rx="3.2" fill="#FB7185" />
          <rect x="6.5" y="6" width="18.5" height="19.5" rx="3.2" fill="#38BDF8" />
          <rect x="5" y="4.5" width="18.5" height="19.5" rx="3.2" fill="#4ADE80" />
          {/* Top bright yellow sticky note with folded corner */}
          <path
            d="M3.5 6.8C3.5 5.14 4.84 3.8 6.5 3.8H19C20.66 3.8 22 5.14 22 6.8V19.6L17.4 24.2H6.5C4.84 24.2 3.5 22.86 3.5 21.2V6.8Z"
            fill="url(#fl3d_notes_yellow)"
          />
          <path d="M17.4 24.2V20.6C17.4 20.05 17.85 19.6 18.4 19.6H22L17.4 24.2Z" fill="#CA8A04" />
          <rect
            x="6.6"
            y="8.4"
            width="11.5"
            height="1.8"
            rx="0.9"
            fill="#854D0E"
            fillOpacity="0.45"
          />
          <rect
            x="6.6"
            y="12.4"
            width="9.2"
            height="1.8"
            rx="0.9"
            fill="#854D0E"
            fillOpacity="0.35"
          />
          <rect
            x="6.6"
            y="16.4"
            width="6.5"
            height="1.8"
            rx="0.9"
            fill="#854D0E"
            fillOpacity="0.3"
          />
        </g>
      </svg>
    );
  }
  return (
    <ImageIcon src="/icons/sidebar/notes.png" alt="Notes" className={className} style={style} />
  );
};

// 8. Screenbug - 3D Fluent Media Player Icon
export const Fluent3DScreenbugIcon: React.FC<Fluent3DIconProps> = ({
  className = "w-5 h-5",
  style,
}) => {
  const useFramedIcons = useFramedIconsEnabled();
  const useCustomSvg = useUpdatedFluentIconsEnabled();
  if (useFramedIcons) {
    return <MacOSScreenbugIcon className={className} style={style} />;
  }
  if (useCustomSvg) {
    return (
      <svg
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`fluent-3d-icon fluent-3d-app-icon fluent-3d-app-icon--svg-tile ${className} shrink-0`}
        style={style}
      >
        <defs>
          <linearGradient
            id="fl3d_scb_bg"
            x1="3"
            y1="3"
            x2="29"
            y2="29"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#FB923C" />
            <stop offset="52%" stopColor="#EA580C" />
            <stop offset="100%" stopColor="#9A3412" />
          </linearGradient>
          <linearGradient
            id="fl3d_scb_disc"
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
          <filter id="fl3d_scb_shadow" x="-15%" y="-15%" width="130%" height="130%">
            <feDropShadow
              dx="0"
              dy="1.4"
              stdDeviation="1.1"
              floodColor="#000"
              floodOpacity="0.28"
            />
          </filter>
        </defs>
        <g filter="url(#fl3d_scb_shadow)">
          <rect x="2.8" y="3.2" width="26.4" height="25.6" rx="6.2" fill="url(#fl3d_scb_bg)" />
          <circle
            cx="16"
            cy="16"
            r="9.4"
            fill="url(#fl3d_scb_disc)"
            stroke="#FFFFFF"
            strokeOpacity="0.35"
            strokeWidth="0.9"
          />
          <path
            d="M13.5 11.4C13.5 10.52 14.47 9.98 15.22 10.45L21.72 14.55C22.42 14.99 22.42 16.01 21.72 16.45L15.22 20.55C14.47 21.02 13.5 20.48 13.5 19.6V11.4Z"
            fill="#FFFFFF"
          />
        </g>
      </svg>
    );
  }
  return (
    <ImageIcon
      src="https://cdn3d.iconscout.com/3d/premium/thumb/play-button-3d-icon-png-download-13354190.png"
      alt="Screenbug"
      className={className}
      style={style}
    />
  );
};
export const Fluent3DVlcIcon = Fluent3DScreenbugIcon;

// 9. Craftmine - 3D Isometric Minecraft Grass Block
export const Fluent3DCraftmineIcon: React.FC<Fluent3DIconProps> = ({
  className = "w-5 h-5",
  style,
}) => {
  const useFramedIcons = useFramedIconsEnabled();
  const useCustomSvg = useUpdatedFluentIconsEnabled();
  if (useFramedIcons) {
    return <MacOSCraftmineIcon className={className} style={style} />;
  }
  if (useCustomSvg) {
    return (
      <svg
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`fluent-3d-icon fluent-3d-app-icon ${className} shrink-0`}
        style={style}
      >
        <defs>
          <linearGradient
            id="fl3d_craft_top"
            x1="6"
            y1="4"
            x2="26"
            y2="16"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#86EFAC" />
            <stop offset="50%" stopColor="#22C55E" />
            <stop offset="100%" stopColor="#16A34A" />
          </linearGradient>
          <linearGradient
            id="fl3d_craft_left"
            x1="5"
            y1="14"
            x2="16"
            y2="29"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#B45309" />
            <stop offset="100%" stopColor="#78350F" />
          </linearGradient>
          <linearGradient
            id="fl3d_craft_right"
            x1="16"
            y1="14"
            x2="27"
            y2="29"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#92400E" />
            <stop offset="100%" stopColor="#451A03" />
          </linearGradient>
          <filter id="fl3d_craft_shadow" x="-15%" y="-15%" width="130%" height="130%">
            <feDropShadow
              dx="0"
              dy="1.4"
              stdDeviation="1.1"
              floodColor="#000"
              floodOpacity="0.28"
            />
          </filter>
        </defs>
        <g filter="url(#fl3d_craft_shadow)">
          {/* Left dirt face */}
          <path d="M5 10.2L16 16.5V28.6L5 22.3V10.2Z" fill="url(#fl3d_craft_left)" />
          {/* Right dirt face */}
          <path d="M27 10.2L16 16.5V28.6L27 22.3V10.2Z" fill="url(#fl3d_craft_right)" />
          {/* Left grass overhang */}
          <path d="M5 10.2L16 16.5V20L12.5 18L10.5 18.8L7.5 15.2L5 14V10.2Z" fill="#16A34A" />
          {/* Right grass overhang */}
          <path d="M27 10.2L16 16.5V20L19.5 18L21.5 18.8L24.5 15.2L27 14V10.2Z" fill="#15803D" />
          {/* Top grass diamond */}
          <path d="M16 3.9L27 10.2L16 16.5L5 10.2L16 3.9Z" fill="url(#fl3d_craft_top)" />
          {/* Subtle top voxel highlights */}
          <path d="M16 6.2L19.2 8L16 9.8L12.8 8L16 6.2Z" fill="#BBF7D0" fillOpacity="0.4" />
        </g>
      </svg>
    );
  }
  return (
    <ImageIcon
      src="/icons/sidebar/craftmine.png"
      alt="Craftmine"
      className={className}
      style={style}
      pixelated
    />
  );
};

// 10. Photopea - 3D Vibrant Photopea Tile
export const Fluent3DPhotopeaIcon: React.FC<Fluent3DIconProps> = ({
  className = "w-5 h-5",
  style,
}) => {
  const useFramedIcons = useFramedIconsEnabled();
  const useCustomSvg = useUpdatedFluentIconsEnabled();
  if (useFramedIcons) {
    return <MacOSPhotopeaIcon className={className} style={style} />;
  }
  if (useCustomSvg) {
    return (
      <svg
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`fluent-3d-icon fluent-3d-app-icon fluent-3d-app-icon--svg-tile ${className} shrink-0`}
        style={style}
      >
        <defs>
          <linearGradient
            id="fl3d_pea_bg"
            x1="3"
            y1="3"
            x2="29"
            y2="29"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#2DD4BF" />
            <stop offset="52%" stopColor="#0D9488" />
            <stop offset="100%" stopColor="#115E59" />
          </linearGradient>
          <filter id="fl3d_pea_shadow" x="-15%" y="-15%" width="130%" height="130%">
            <feDropShadow
              dx="0"
              dy="1.4"
              stdDeviation="1.1"
              floodColor="#000"
              floodOpacity="0.28"
            />
          </filter>
        </defs>
        <g filter="url(#fl3d_pea_shadow)">
          <rect x="2.8" y="2.8" width="26.4" height="26.4" rx="6.2" fill="url(#fl3d_pea_bg)" />
          <path
            d="M11 23.5V14.8C11 10.9 14.1 8 18 8C21.3 8 23.8 10.3 23.8 13.4C23.8 16.6 21.2 19 18 19C15.9 19 14.3 17.9 14.3 15.9C14.3 14.2 15.6 13 17.3 13C18.7 13 19.8 13.9 19.8 15.2"
            stroke="#FFFFFF"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <circle cx="17.3" cy="15.2" r="1.4" fill="#99F6E4" />
        </g>
      </svg>
    );
  }
  return (
    <ImageIcon
      src="/icons/sidebar/photopea.png"
      alt="Photopea"
      className={className}
      style={style}
    />
  );
};

// 11. Discord - 3D Microsoft Fluent Discord Clyde
export const Fluent3DDiscordIcon: React.FC<Fluent3DIconProps> = ({
  className = "w-5 h-5",
  style,
}) => {
  const useFramedIcons = useFramedIconsEnabled();
  const useCustomSvg = useUpdatedFluentIconsEnabled();
  if (useFramedIcons) {
    return <MacOSDiscordIcon className={className} style={style} />;
  }
  if (useCustomSvg) {
    return (
      <svg
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`fluent-3d-icon fluent-3d-app-icon fluent-3d-app-icon--svg-tile ${className} shrink-0`}
        style={style}
      >
        <defs>
          <linearGradient
            id="fl3d_disc_bg"
            x1="3"
            y1="3"
            x2="29"
            y2="29"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#818CF8" />
            <stop offset="52%" stopColor="#5865F2" />
            <stop offset="100%" stopColor="#3730A3" />
          </linearGradient>
          <filter id="fl3d_disc_shadow" x="-15%" y="-15%" width="130%" height="130%">
            <feDropShadow
              dx="0"
              dy="1.4"
              stdDeviation="1.1"
              floodColor="#000"
              floodOpacity="0.28"
            />
          </filter>
        </defs>
        <g filter="url(#fl3d_disc_shadow)">
          <rect x="2.8" y="2.8" width="26.4" height="26.4" rx="6.2" fill="url(#fl3d_disc_bg)" />
          <path
            d="M21.9 10.7C20.7 10.15 19.4 9.75 18.05 9.5C17.88 9.8 17.68 10.2 17.55 10.52C16.12 10.3 14.7 10.3 13.3 10.52C13.17 10.2 12.96 9.8 12.79 9.5C11.43 9.75 10.14 10.15 8.94 10.7C6.5 14.34 5.84 17.89 6.17 21.39C7.77 22.58 9.33 23.3 10.86 23.77C11.24 23.25 11.58 22.7 11.87 22.12C11.31 21.91 10.78 21.65 10.28 21.35C10.41 21.25 10.54 21.15 10.67 21.04C13.73 22.46 17.07 22.46 20.1 21.04C20.23 21.15 20.36 21.25 20.49 21.35C19.99 21.65 19.46 21.91 18.9 22.12C19.19 22.7 19.53 23.25 19.91 23.77C21.44 23.3 23 22.58 24.6 21.39C24.99 17.34 23.94 13.82 21.9 10.7ZM12.75 19.23C11.83 19.23 11.08 18.38 11.08 17.35C11.08 16.32 11.81 15.47 12.75 15.47C13.69 15.47 14.43 16.32 14.41 17.35C14.41 18.38 13.69 19.23 12.75 19.23ZM18.92 19.23C18 19.23 17.25 18.38 17.25 17.35C17.25 16.32 17.98 15.47 18.92 15.47C19.86 15.47 20.6 16.32 20.58 17.35C20.58 18.38 19.86 19.23 18.92 19.23Z"
            fill="#FFFFFF"
          />
        </g>
      </svg>
    );
  }
  return (
    <img
      src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/image-aIiiyqCXj2M4Gy2HPiavRZwWekqrS1.png"
      alt="Discord"
      className={`fluent-3d-icon fluent-3d-app-icon ${className} shrink-0 object-contain`}
      style={style}
    />
  );
};

// 12. Sign In / User - 3D Microsoft Fluent Profile Avatar WITH GRAY BACKGROUND (Background is gray)
export const Fluent3DUserIcon: React.FC<Fluent3DIconProps> = ({ className = "w-5 h-5", style }) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`fluent-3d-icon ${className} shrink-0`}
    style={style}
  >
    <defs>
      <linearGradient
        id="fl3d_user_gray_bg"
        x1="4"
        y1="4"
        x2="28"
        y2="28"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#9CA3AF" />
        <stop offset="50%" stopColor="#6B7280" />
        <stop offset="100%" stopColor="#4B5563" />
      </linearGradient>
      <linearGradient
        id="fl3d_user_body"
        x1="8"
        y1="18"
        x2="24"
        y2="28"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="100%" stopColor="#E2E8F0" />
      </linearGradient>
      <filter id="fl3d_user_shadow" x="-10%" y="-10%" width="125%" height="125%">
        <feDropShadow dx="0" dy="1.5" stdDeviation="1.2" floodColor="#000" floodOpacity="0.25" />
      </filter>
    </defs>
    {/* Circle badge with Gray background */}
    <circle cx="16" cy="16" r="12" fill="url(#fl3d_user_gray_bg)" filter="url(#fl3d_user_shadow)" />
    {/* Inner rim highlight */}
    <circle cx="16" cy="16" r="11" stroke="#D1D5DB" strokeWidth="1" opacity="0.4" />
    {/* Head */}
    <circle cx="16" cy="12" r="4.2" fill="url(#fl3d_user_body)" />
    {/* Shoulders */}
    <path
      d="M8.5 24C8.5 19.8 11.8 18 16 18C20.2 18 23.5 19.8 23.5 24C23.5 25.2 22.5 26.5 21 26.5H11C9.5 26.5 8.5 25.2 8.5 24Z"
      fill="url(#fl3d_user_body)"
    />
  </svg>
);

// 13. Settings - Official Windows 2020 Settings Gear (Settings_Windows_2020.svg, scaled down slightly)
export const Fluent3DSettingsIcon: React.FC<Fluent3DIconProps> = ({
  className = "w-5 h-5",
  style,
}) => {
  const useFramedIcons = useFramedIconsEnabled();
  const useFullSize = useUpdatedFluentIconsEnabled();
  if (useFramedIcons) {
    return <MacOSSettingsIcon className={className} style={style} />;
  }
  return (
    <div
      className={`fluent-3d-icon fluent-3d-app-icon ${className} shrink-0 flex items-center justify-center`}
      style={style}
    >
      <svg
        viewBox="0 0 651 612.4"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={
          useFullSize
            ? "w-full h-full shrink-0"
            : "w-[17.5px] h-[17.5px] max-w-full max-h-full shrink-0"
        }
      >
        <defs>
          <linearGradient
            id="fl3d_win2020_gear"
            x1="325.5"
            y1="612.4"
            x2="325.5"
            y2="0"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0" stopColor="#69757C" />
            <stop offset="0.5" stopColor="#7E8890" />
            <stop offset="1" stopColor="#878F95" />
          </linearGradient>
          <linearGradient
            id="fl3d_win2020_blue"
            x1="325.5"
            y1="470.7"
            x2="325.5"
            y2="141.7"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0" stopColor="#1C3A6D" />
            <stop offset="1" stopColor="#154687" />
          </linearGradient>
          <linearGradient
            id="fl3d_win2020_inner"
            x1="325.5"
            y1="418.7"
            x2="325.5"
            y2="193.7"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0" stopColor="#D4D3D8" />
            <stop offset="1" stopColor="#FFFFFF" />
          </linearGradient>
        </defs>
        <path
          fill="url(#fl3d_win2020_gear)"
          d="M651,306.2c0,18.7-1.6,37-4.6,54.8c-1.1,6.6-6.8,11.5-13.5,11.6c-38.3,0.6-75.3,20.7-95.9,56.2 c-20.5,35.5-19.4,77.5-1,110.9c3.2,5.9,1.8,13.2-3.3,17.5c-27.6,22.8-59.1,41.2-93.3,54c-6.3,2.3-13.4-0.1-16.9-5.9 c-19.7-32.7-55.5-54.7-96.5-54.7c-41.1,0-77,22-96.7,54.9c-3.4,5.8-10.5,8.2-16.8,5.9c-34.5-12.8-66.3-31.3-94.2-54.3 c-5.2-4.3-6.6-11.6-3.3-17.5c18.5-33.4,19.5-75.4-1-110.9c-20.5-35.6-57.6-55.7-95.9-56.2c-6.7-0.1-12.4-5-13.5-11.6 c-3-17.8-4.6-36.1-4.6-54.8c0-18.7,1.6-37,4.6-54.8c1.1-6.6,6.8-11.5,13.5-11.6c38.3-0.6,75.3-20.7,95.9-56.2 c20.5-35.5,19.4-77.5,1-110.9c-3.2-5.9-1.8-13.2,3.3-17.5c27.6-22.8,59.1-41.2,93.3-54c6.3-2.3,13.4,0.1,16.9,5.9 C248.2,39.8,284,61.7,325,61.7c41.1,0,77-22,96.7-54.9c3.4-5.8,10.5-8.2,16.8-5.9c34.5,12.8,66.3,31.3,94.2,54.3 c5.2,4.3,6.6,11.6,3.3,17.5c-18.5,33.4-19.5,75.4,1,110.9c20.5,35.6,57.6,55.7,95.9,56.2c6.7,0.1,12.4,5,13.5,11.6 C649.4,269.2,651,287.5,651,306.2z"
        />
        <circle cx="325.5" cy="306.2" r="164.5" fill="url(#fl3d_win2020_blue)" />
        <circle cx="325.5" cy="306.2" r="112.5" fill="url(#fl3d_win2020_inner)" />
      </svg>
    </div>
  );
};

// 14. Folder Search / Search in Folder - Microsoft Fluent Design Colored 3D Folder with 3D Magnifying Glass
export const Fluent3DFolderSearchIcon: React.FC<Fluent3DIconProps> = ({
  className = "w-5 h-5",
  style,
}) => {
  const useFramedIcons = useFramedIconsEnabled();
  if (useFramedIcons) {
    return <MacOSFolderSearchIcon className={className} style={style} />;
  }
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`fluent-3d-icon fluent-3d-app-icon ${className} shrink-0`}
      style={style}
    >
      <defs>
        {/* Folder Back Tab & Base Gradients */}
        <linearGradient
          id="fl3d_fsearch_back"
          x1="4"
          y1="6"
          x2="28"
          y2="24"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#F59E0B" />
          <stop offset="50%" stopColor="#D97706" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
        {/* Folder Front Flap Gradient */}
        <linearGradient
          id="fl3d_fsearch_front"
          x1="4"
          y1="11"
          x2="28"
          y2="26"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="35%" stopColor="#FBBF24" />
          <stop offset="75%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
        {/* Magnifier Rim Gradient (Vibrant Azure 3D) */}
        <linearGradient
          id="fl3d_fsearch_rim"
          x1="10"
          y1="9"
          x2="23"
          y2="22"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#60A5FA" />
          <stop offset="30%" stopColor="#38BDF8" />
          <stop offset="70%" stopColor="#0284C7" />
          <stop offset="100%" stopColor="#0369A1" />
        </linearGradient>
        {/* Magnifier Handle Gradient */}
        <linearGradient
          id="fl3d_fsearch_handle"
          x1="19"
          y1="20"
          x2="28"
          y2="29"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#94A3B8" />
          <stop offset="30%" stopColor="#475569" />
          <stop offset="70%" stopColor="#1E293B" />
          <stop offset="100%" stopColor="#0F172A" />
        </linearGradient>
        {/* Magnifier Glass Lens Gradient */}
        <linearGradient
          id="fl3d_fsearch_glass"
          x1="11"
          y1="10"
          x2="21"
          y2="20"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#E0F2FE" stopOpacity="0.88" />
          <stop offset="45%" stopColor="#7DD3FC" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#0284C7" stopOpacity="0.82" />
        </linearGradient>
        {/* Drop Shadows */}
        <filter id="fl3d_fsearch_shadow" x="-15%" y="-15%" width="130%" height="130%">
          <feDropShadow dx="0" dy="1.5" stdDeviation="1" floodColor="#000000" floodOpacity="0.25" />
        </filter>
        <filter id="fl3d_fsearch_mag_shadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow
            dx="0.5"
            dy="2"
            stdDeviation="1.5"
            floodColor="#000000"
            floodOpacity="0.32"
          />
        </filter>
      </defs>

      {/* Folder Back with Tab */}
      <g filter="url(#fl3d_fsearch_shadow)">
        <path
          d="M3.5 8.5C3.5 7.4 4.4 6.5 5.5 6.5H11.2C12 6.5 12.7 6.9 13.2 7.5L14.7 9.5C15 9.9 15.5 10.2 16.1 10.2H26.5C27.6 10.2 28.5 11.1 28.5 12.2V23C28.5 24.1 27.6 25 26.5 25H5.5C4.4 25 3.5 24.1 3.5 23V8.5Z"
          fill="url(#fl3d_fsearch_back)"
        />
        {/* Folder Inside Shadow / Depth */}
        <path d="M4.5 11.5H27.5V13H4.5V11.5Z" fill="#78350F" opacity="0.35" />
        {/* Peeking White Paper Sheet inside folder */}
        <path
          d="M6 8.5C6 7.9 6.4 7.5 7 7.5H20.5C21.1 7.5 21.5 7.9 21.5 8.5V13H6V8.5Z"
          fill="#FFFFFF"
          opacity="0.9"
        />
        <line
          x1="8.5"
          y1="9.8"
          x2="15.5"
          y2="9.8"
          stroke="#93C5FD"
          strokeWidth="1"
          strokeLinecap="round"
        />
      </g>

      {/* Folder Front Pocket Flap */}
      <g filter="url(#fl3d_fsearch_shadow)">
        <path
          d="M2.5 12.5C2.5 11.4 3.4 10.5 4.5 10.5H27.5C28.6 10.5 29.5 11.4 29.5 12.5V23.5C29.5 24.6 28.6 25.5 27.5 25.5H4.5C3.4 25.5 2.5 24.6 2.5 23.5V12.5Z"
          fill="url(#fl3d_fsearch_front)"
        />
        {/* Top 3D Gloss Highlight Edge on Front Flap */}
        <path
          d="M4.5 11H27.5"
          stroke="#FEF9C3"
          strokeWidth="1"
          strokeLinecap="round"
          opacity="0.8"
        />
        {/* Bottom subtle shadow on front flap */}
        <path
          d="M4.5 25H27.5"
          stroke="#B45309"
          strokeWidth="0.8"
          strokeLinecap="round"
          opacity="0.4"
        />
      </g>

      {/* 3D Magnifying Glass superimposed in 3D */}
      <g filter="url(#fl3d_fsearch_mag_shadow)">
        {/* 3D Cylindrical Handle */}
        <path
          d="M19.8 21.2L25.6 27C26.2 27.6 27.2 27.6 27.8 27C28.4 26.4 28.4 25.4 27.8 24.8L22 19L19.8 21.2Z"
          fill="url(#fl3d_fsearch_handle)"
        />
        {/* Metallic Ferrule Ring between Handle and Lens Rim */}
        <rect
          x="19"
          y="19"
          width="3"
          height="1.5"
          rx="0.5"
          transform="rotate(45 19 19)"
          fill="#E2E8F0"
        />
        {/* Outer 3D Bevel Lens Rim */}
        <circle cx="15" cy="15.5" r="5.6" fill="url(#fl3d_fsearch_rim)" />
        {/* Inner Lens Rim Highlight */}
        <circle cx="15" cy="15.5" r="4.3" stroke="#BAE6FD" strokeWidth="0.5" opacity="0.6" />
        {/* Glass Lens (Translucent 3D Glass) */}
        <circle cx="15" cy="15.5" r="4.1" fill="url(#fl3d_fsearch_glass)" />
        {/* Specular Curved Reflection Gleam on Top-Left of Glass */}
        <path
          d="M12.5 13C13.2 12.3 14.1 11.9 15.1 11.9C15.5 11.9 15.8 12.1 15.7 12.4C15.6 12.7 15.3 12.9 14.9 12.9C14.1 12.9 13.5 13.2 13 13.7C12.7 14 12.4 13.9 12.3 13.6C12.1 13.3 12.2 13.1 12.5 13Z"
          fill="#FFFFFF"
          opacity="0.95"
        />
        {/* Secondary subtle glint */}
        <circle cx="17.2" cy="17.5" r="0.65" fill="#FFFFFF" opacity="0.75" />
      </g>
    </svg>
  );
};

// 15. Search / Magnifying Glass - Microsoft Fluent Design Colored 3D Magnifying Glass
export const Fluent3DSearchIcon: React.FC<Fluent3DIconProps> = ({
  className = "w-5 h-5",
  style,
}) => {
  const useFramedIcons = useFramedIconsEnabled();
  if (useFramedIcons) {
    return <MacOSSearchIcon className={className} style={style} />;
  }
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`fluent-3d-icon fluent-3d-app-icon ${className} shrink-0`}
      style={style}
    >
      <defs>
        {/* 3D Cylindrical Handle Gradient */}
        <linearGradient
          id="fl3d_mag_handle"
          x1="18.5"
          y1="18.5"
          x2="28"
          y2="28"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#94A3B8" />
          <stop offset="25%" stopColor="#475569" />
          <stop offset="65%" stopColor="#1E293B" />
          <stop offset="100%" stopColor="#0F172A" />
        </linearGradient>
        {/* Metallic Ferrule Collar */}
        <linearGradient
          id="fl3d_mag_collar"
          x1="17.5"
          y1="17.5"
          x2="21.5"
          y2="21.5"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="40%" stopColor="#E2E8F0" />
          <stop offset="100%" stopColor="#64748B" />
        </linearGradient>
        {/* 3D Rim Gradient (Fluent Azure / Windows Blue) */}
        <linearGradient
          id="fl3d_mag_rim"
          x1="5"
          y1="4"
          x2="22"
          y2="21"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#60A5FA" />
          <stop offset="35%" stopColor="#38BDF8" />
          <stop offset="70%" stopColor="#0284C7" />
          <stop offset="100%" stopColor="#0369A1" />
        </linearGradient>
        {/* Inner Rim Bevel */}
        <linearGradient
          id="fl3d_mag_inner_rim"
          x1="6"
          y1="5"
          x2="20"
          y2="19"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#BAE6FD" />
          <stop offset="100%" stopColor="#0284C7" />
        </linearGradient>
        {/* Translucent Glass Lens Gradient */}
        <linearGradient
          id="fl3d_mag_glass"
          x1="6.5"
          y1="5.5"
          x2="19.5"
          y2="18.5"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#F0F9FF" stopOpacity="0.9" />
          <stop offset="40%" stopColor="#7DD3FC" stopOpacity="0.55" />
          <stop offset="85%" stopColor="#0284C7" stopOpacity="0.75" />
          <stop offset="100%" stopColor="#0369A1" stopOpacity="0.85" />
        </linearGradient>
        {/* Drop Shadow */}
        <filter id="fl3d_mag_shadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow
            dx="0.5"
            dy="2"
            stdDeviation="1.5"
            floodColor="#000000"
            floodOpacity="0.32"
          />
        </filter>
      </defs>
      <g filter="url(#fl3d_mag_shadow)">
        {/* 3D Cylindrical Handle */}
        <path
          d="M19.2 19.2L26.8 26.8C27.4 27.4 28.4 27.4 29 26.8C29.6 26.2 29.6 25.2 29 24.6L21.4 17L19.2 19.2Z"
          fill="url(#fl3d_mag_handle)"
        />
        {/* Metallic Ferrule Ring between Handle and Lens Rim */}
        <rect
          x="18.5"
          y="18.5"
          width="3.5"
          height="1.8"
          rx="0.6"
          transform="rotate(45 18.5 18.5)"
          fill="url(#fl3d_mag_collar)"
        />
        {/* Outer 3D Bevel Lens Rim */}
        <circle cx="13" cy="13" r="8.5" fill="url(#fl3d_mag_rim)" />
        {/* Inner Lens Rim Highlight */}
        <circle cx="13" cy="13" r="6.5" fill="url(#fl3d_mag_inner_rim)" />
        {/* Translucent Glass Lens */}
        <circle cx="13" cy="13" r="5.8" fill="url(#fl3d_mag_glass)" />
        {/* Specular Curved Reflection Gleam on Top-Left of Glass */}
        <path
          d="M9.5 9.5C10.5 8.5 11.8 8 13.2 8C13.8 8 14.1 8.3 14 8.7C13.9 9.1 13.5 9.3 13 9.3C11.9 9.3 11 9.7 10.3 10.4C9.9 10.8 9.5 10.7 9.3 10.3C9.1 9.9 9.2 9.7 9.5 9.5Z"
          fill="#FFFFFF"
          opacity="0.95"
        />
        {/* Secondary subtle glint */}
        <circle cx="16" cy="16" r="0.9" fill="#FFFFFF" opacity="0.75" />
      </g>
    </svg>
  );
};

// 16. Calculator - Microsoft Fluent Design Colored 3D Calculator (Bright Light Gray)
export const Fluent3DCalculatorIcon: React.FC<Fluent3DIconProps> = ({
  className = "w-5 h-5",
  style,
}) => {
  const useFramedIcons = useFramedIconsEnabled();
  if (useFramedIcons) {
    return <MacOSCalculatorIcon className={className} style={style} />;
  }
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`fluent-3d-icon fluent-3d-app-icon ${className} shrink-0`}
      style={style}
    >
      <defs>
        <linearGradient
          id="fl3d_calc_body"
          x1="6"
          y1="3"
          x2="26"
          y2="29"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#F8FAFC" />
          <stop offset="52%" stopColor="#E2E8F0" />
          <stop offset="100%" stopColor="#CBD5E1" />
        </linearGradient>
        <linearGradient
          id="fl3d_calc_screen"
          x1="8"
          y1="6"
          x2="24"
          y2="12"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#1E293B" />
          <stop offset="100%" stopColor="#334155" />
        </linearGradient>
        <linearGradient
          id="fl3d_calc_orange_btn"
          x1="18"
          y1="21"
          x2="24"
          y2="26"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FB923C" />
          <stop offset="100%" stopColor="#EA580C" />
        </linearGradient>
        <linearGradient
          id="fl3d_calc_blue_btn"
          x1="18"
          y1="14"
          x2="24"
          y2="19"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#0284C7" />
        </linearGradient>
        <filter id="fl3d_calc_shadow" x="-15%" y="-15%" width="130%" height="130%">
          <feDropShadow dx="0" dy="1.5" stdDeviation="1.2" floodColor="#000" floodOpacity="0.25" />
        </filter>
      </defs>
      <g filter="url(#fl3d_calc_shadow)">
        {/* Calculator Body */}
        <rect
          x="5.5"
          y="3.5"
          width="21"
          height="25"
          rx="4.5"
          fill="url(#fl3d_calc_body)"
          stroke="#94A3B8"
          strokeWidth="0.6"
        />
        {/* Top 3D Rim Highlight */}
        <rect x="6.5" y="4.2" width="19" height="1.5" rx="0.75" fill="#FFFFFF" opacity="0.85" />
        {/* Screen Display */}
        <rect x="8" y="6.5" width="16" height="5.5" rx="1.8" fill="url(#fl3d_calc_screen)" />
        <rect x="8" y="6.5" width="16" height="5.5" rx="1.8" stroke="#94A3B8" strokeWidth="0.5" />
        {/* Subtle Digital Digits glow */}
        <rect x="18" y="8.2" width="4" height="2" rx="0.5" fill="#38BDF8" opacity="0.95" />
        <rect x="14" y="8.2" width="3" height="2" rx="0.5" fill="#38BDF8" opacity="0.65" />

        {/* Row 1 Keys */}
        <rect
          x="8"
          y="14"
          width="3.5"
          height="3"
          rx="1"
          fill="#FFFFFF"
          stroke="#94A3B8"
          strokeWidth="0.45"
        />
        <rect
          x="12.5"
          y="14"
          width="3.5"
          height="3"
          rx="1"
          fill="#FFFFFF"
          stroke="#94A3B8"
          strokeWidth="0.45"
        />
        <rect
          x="17"
          y="14"
          width="3.5"
          height="3"
          rx="1"
          fill="#FFFFFF"
          stroke="#94A3B8"
          strokeWidth="0.45"
        />
        <rect x="21.5" y="14" width="2.5" height="3" rx="1" fill="url(#fl3d_calc_blue_btn)" />

        {/* Row 2 Keys */}
        <rect
          x="8"
          y="18"
          width="3.5"
          height="3"
          rx="1"
          fill="#FFFFFF"
          stroke="#94A3B8"
          strokeWidth="0.45"
        />
        <rect
          x="12.5"
          y="18"
          width="3.5"
          height="3"
          rx="1"
          fill="#FFFFFF"
          stroke="#94A3B8"
          strokeWidth="0.45"
        />
        <rect
          x="17"
          y="18"
          width="3.5"
          height="3"
          rx="1"
          fill="#FFFFFF"
          stroke="#94A3B8"
          strokeWidth="0.45"
        />
        <rect x="21.5" y="18" width="2.5" height="3" rx="1" fill="url(#fl3d_calc_blue_btn)" />

        {/* Row 3 Keys */}
        <rect
          x="8"
          y="22"
          width="3.5"
          height="3"
          rx="1"
          fill="#FFFFFF"
          stroke="#94A3B8"
          strokeWidth="0.45"
        />
        <rect
          x="12.5"
          y="22"
          width="3.5"
          height="3"
          rx="1"
          fill="#FFFFFF"
          stroke="#94A3B8"
          strokeWidth="0.45"
        />
        <rect x="17" y="22" width="7" height="3" rx="1" fill="url(#fl3d_calc_orange_btn)" />
      </g>
    </svg>
  );
};

// 17. Maps - Microsoft Fluent Design Colored 3D Folded Map with Pin
export const Fluent3DMapsIcon: React.FC<Fluent3DIconProps> = ({ className = "w-5 h-5", style }) => {
  const useFramedIcons = useFramedIconsEnabled();
  if (useFramedIcons) {
    return <MacOSMapsIcon className={className} style={style} />;
  }
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`fluent-3d-icon fluent-3d-app-icon ${className} shrink-0`}
      style={style}
    >
      <defs>
        <linearGradient
          id="fl3d_map_left"
          x1="4"
          y1="7"
          x2="11"
          y2="27"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="60%" stopColor="#0284C7" />
          <stop offset="100%" stopColor="#0369A1" />
        </linearGradient>
        <linearGradient
          id="fl3d_map_mid"
          x1="11"
          y1="4"
          x2="19"
          y2="24"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#86EFAC" />
          <stop offset="60%" stopColor="#22C55E" />
          <stop offset="100%" stopColor="#15803D" />
        </linearGradient>
        <linearGradient
          id="fl3d_map_right"
          x1="19"
          y1="7"
          x2="26"
          y2="27"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="60%" stopColor="#EAB308" />
          <stop offset="100%" stopColor="#CA8A04" />
        </linearGradient>
        <linearGradient
          id="fl3d_map_pin"
          x1="17"
          y1="5"
          x2="25"
          y2="17"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#EF4444" />
          <stop offset="70%" stopColor="#DC2626" />
          <stop offset="100%" stopColor="#991B1B" />
        </linearGradient>
        <filter id="fl3d_map_shadow" x="-15%" y="-15%" width="130%" height="130%">
          <feDropShadow dx="0" dy="1.5" stdDeviation="1.2" floodColor="#000" floodOpacity="0.25" />
        </filter>
        <filter id="fl3d_pin_shadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0.5" dy="2" stdDeviation="1" floodColor="#000" floodOpacity="0.35" />
        </filter>
      </defs>
      <g filter="url(#fl3d_map_shadow)">
        {/* Left Fold */}
        <path d="M5 8.5L12 5.5V23.5L5 26.5V8.5Z" fill="url(#fl3d_map_left)" />
        {/* Middle Fold */}
        <path d="M12 5.5L19 8.5V26.5L12 23.5V5.5Z" fill="url(#fl3d_map_mid)" />
        {/* Right Fold */}
        <path d="M19 8.5L26 5.5V23.5L19 26.5V8.5Z" fill="url(#fl3d_map_right)" />
        {/* Road / Path across folds */}
        <path
          d="M5 16L12 14L19 18L26 15"
          stroke="#FFFFFF"
          strokeWidth="1.8"
          strokeLinecap="round"
          opacity="0.8"
        />
      </g>
      {/* 3D Location Pin */}
      <g filter="url(#fl3d_pin_shadow)">
        <path
          d="M21 5.5C18.5 5.5 16.5 7.5 16.5 10C16.5 13.5 21 19 21 19C21 19 25.5 13.5 25.5 10C25.5 7.5 23.5 5.5 21 5.5Z"
          fill="url(#fl3d_map_pin)"
        />
        <circle cx="21" cy="9.8" r="1.8" fill="#FFFFFF" />
      </g>
    </svg>
  );
};

// 18. Mail & Calendar - Microsoft Fluent Design Colored 3D Mail & Calendar
export const Fluent3DMailIcon: React.FC<Fluent3DIconProps> = ({ className = "w-5 h-5", style }) => {
  const useFramedIcons = useFramedIconsEnabled();
  if (useFramedIcons) {
    return <MacOSMailIcon className={className} style={style} />;
  }
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`fluent-3d-icon fluent-3d-app-icon ${className} shrink-0`}
      style={style}
    >
      <defs>
        <linearGradient
          id="fl3d_mail_body"
          x1="4"
          y1="8"
          x2="28"
          y2="26"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="50%" stopColor="#0284C7" />
          <stop offset="100%" stopColor="#0369A1" />
        </linearGradient>
        <linearGradient
          id="fl3d_mail_flap"
          x1="4"
          y1="8"
          x2="28"
          y2="20"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#60A5FA" />
          <stop offset="100%" stopColor="#2563EB" />
        </linearGradient>
        <linearGradient
          id="fl3d_mail_cal_top"
          x1="16"
          y1="14"
          x2="28"
          y2="18"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#EF4444" />
          <stop offset="100%" stopColor="#DC2626" />
        </linearGradient>
        <filter id="fl3d_mail_shadow" x="-15%" y="-15%" width="130%" height="130%">
          <feDropShadow dx="0" dy="1.5" stdDeviation="1.2" floodColor="#000" floodOpacity="0.25" />
        </filter>
        <filter id="fl3d_cal_badge_shadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0.5" dy="1.5" stdDeviation="1" floodColor="#000" floodOpacity="0.3" />
        </filter>
      </defs>
      <g filter="url(#fl3d_mail_shadow)">
        {/* Envelope Back & Body */}
        <rect x="4" y="8" width="24" height="17" rx="3" fill="url(#fl3d_mail_body)" />
        {/* Envelope Flap Fold Lines */}
        <path
          d="M4 8.5L16 17.5L28 8.5"
          fill="none"
          stroke="#BAE6FD"
          strokeWidth="1.2"
          opacity="0.6"
        />
        <path d="M4 24.5L12 17.5" stroke="#075985" strokeWidth="1" opacity="0.4" />
        <path d="M28 24.5L20 17.5" stroke="#075985" strokeWidth="1" opacity="0.4" />
        <path
          d="M4 9C4 7.9 4.9 7 6 7H26C27.1 7 28 7.9 28 9L16 18L4 9Z"
          fill="url(#fl3d_mail_flap)"
          opacity="0.9"
        />
      </g>
      {/* Mini Calendar Badge overlay bottom right */}
      <g filter="url(#fl3d_cal_badge_shadow)">
        <rect x="17" y="15" width="12" height="12" rx="2.5" fill="#FFFFFF" />
        <path
          d="M17 17.5C17 16.1 18.1 15 19.5 15H26.5C27.9 15 29 16.1 29 17.5V18.5H17V17.5Z"
          fill="url(#fl3d_mail_cal_top)"
        />
        <rect x="19.5" y="21" width="2" height="2" rx="0.5" fill="#3B82F6" />
        <rect x="23.5" y="21" width="2" height="2" rx="0.5" fill="#94A3B8" />
        <rect x="19.5" y="24" width="2" height="2" rx="0.5" fill="#94A3B8" />
        <rect x="23.5" y="24" width="2" height="2" rx="0.5" fill="#94A3B8" />
      </g>
    </svg>
  );
};

// Camera - WinUI 3 / Windows 11 Fluent 3D Camera Icon (Wider & Bright Metallic Gray)
export const Fluent3DCameraIcon: React.FC<Fluent3DIconProps> = ({
  className = "w-5 h-5",
  style,
}) => {
  const useFramedIcons = useFramedIconsEnabled();
  if (useFramedIcons) {
    return <MacOSCameraIcon className={className} style={style} />;
  }
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`fluent-3d-icon fluent-3d-app-icon ${className} shrink-0`}
      style={style}
    >
      <defs>
        <linearGradient
          id="fl3d_cam_top"
          x1="9"
          y1="4.5"
          x2="23"
          y2="9.5"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="55%" stopColor="#E2E8F0" />
          <stop offset="100%" stopColor="#CBD5E1" />
        </linearGradient>
        <linearGradient
          id="fl3d_cam_body"
          x1="2"
          y1="8"
          x2="30"
          y2="28"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#F8FAFC" />
          <stop offset="52%" stopColor="#E2E8F0" />
          <stop offset="100%" stopColor="#CBD5E1" />
        </linearGradient>
        <linearGradient
          id="fl3d_cam_ring"
          x1="10"
          y1="11"
          x2="22"
          y2="24"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#94A3B8" />
          <stop offset="50%" stopColor="#475569" />
          <stop offset="100%" stopColor="#1E293B" />
        </linearGradient>
        <linearGradient
          id="fl3d_cam_lens"
          x1="12"
          y1="13.5"
          x2="20"
          y2="21.5"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#60CDFF" />
          <stop offset="48%" stopColor="#0078D4" />
          <stop offset="100%" stopColor="#1E3A8A" />
        </linearGradient>
        <filter id="fl3d_cam_shadow" x="-15%" y="-15%" width="130%" height="130%">
          <feDropShadow dx="0" dy="1.4" stdDeviation="1.1" floodColor="#000" floodOpacity="0.25" />
        </filter>
        <filter id="fl3d_cam_lens_shadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="1.1" stdDeviation="0.9" floodColor="#000" floodOpacity="0.3" />
        </filter>
      </defs>
      <g filter="url(#fl3d_cam_shadow)">
        {/* Top metallic shutter / viewfinder cap */}
        <path
          d="M9.6 8.6L11.2 5.4C11.6 4.65 12.36 4.2 13.2 4.2H18.8C19.64 4.2 20.4 4.65 20.8 5.4L22.4 8.6H9.6Z"
          fill="url(#fl3d_cam_top)"
          stroke="#94A3B8"
          strokeWidth="0.55"
        />
        {/* Left shutter button */}
        <rect
          x="3.5"
          y="6.6"
          width="3.8"
          height="2"
          rx="1"
          fill="#CBD5E1"
          stroke="#94A3B8"
          strokeWidth="0.45"
        />
        {/* Camera wider main body in bright light metallic gray */}
        <rect
          x="0.8"
          y="8.4"
          width="30.4"
          height="18.6"
          rx="4.6"
          fill="url(#fl3d_cam_body)"
          stroke="#94A3B8"
          strokeWidth="0.6"
        />
        {/* Crisp top metallic highlight */}
        <path
          d="M5.5 9.2H26.5"
          stroke="#FFFFFF"
          strokeOpacity="0.85"
          strokeWidth="1"
          strokeLinecap="round"
        />
        {/* Flash / sensor dot top-right */}
        <circle cx="26.5" cy="12.2" r="1.35" fill="#F59E0B" stroke="#94A3B8" strokeWidth="0.4" />
        <circle cx="26.5" cy="12.2" r="0.55" fill="#FEF3C7" />
        {/* Multi-layer optical lens */}
        <g filter="url(#fl3d_cam_lens_shadow)">
          <circle cx="16" cy="17.7" r="6.7" fill="url(#fl3d_cam_ring)" />
          <circle cx="16" cy="17.7" r="5.1" fill="#0F172A" />
          <circle cx="16" cy="17.7" r="3.9" fill="url(#fl3d_cam_lens)" />
          <circle cx="16" cy="17.7" r="1.75" fill="#08142B" />
          <circle cx="14.3" cy="16" r="1.05" fill="#FFFFFF" fillOpacity="0.92" />
          <circle cx="17.5" cy="19.1" r="0.55" fill="#BAE6FD" fillOpacity="0.78" />
        </g>
      </g>
    </svg>
  );
};

// 18. HTML Writer - New Code Window Icon
export const Fluent3DHtmlWriterIcon: React.FC<Fluent3DIconProps> = ({
  className = "w-5 h-5",
  style,
}) => {
  const useFramedIcons = useFramedIconsEnabled();
  const useCustomSvg = useUpdatedFluentIconsEnabled();
  if (useFramedIcons) {
    return <MacOSHtmlWriterIcon className={className} style={style} />;
  }
  if (useCustomSvg) {
    return (
      <svg
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`fluent-3d-icon fluent-3d-app-icon ${className} shrink-0`}
        style={style}
      >
        <defs>
          <linearGradient
            id="fl3d_html_bg"
            x1="3"
            y1="4"
            x2="29"
            y2="28"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#38BDF8" />
            <stop offset="52%" stopColor="#0078D4" />
            <stop offset="100%" stopColor="#1E3A8A" />
          </linearGradient>
          <linearGradient
            id="fl3d_html_bar"
            x1="3"
            y1="4"
            x2="29"
            y2="10"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#BAE6FD" />
            <stop offset="100%" stopColor="#7DD3FC" />
          </linearGradient>
          <filter id="fl3d_html_shadow" x="-15%" y="-15%" width="130%" height="130%">
            <feDropShadow
              dx="0"
              dy="1.4"
              stdDeviation="1.1"
              floodColor="#000"
              floodOpacity="0.28"
            />
          </filter>
        </defs>
        <g filter="url(#fl3d_html_shadow)">
          <rect x="2.8" y="4.2" width="26.4" height="23.6" rx="4.5" fill="url(#fl3d_html_bg)" />
          <path
            d="M2.8 8.7C2.8 6.21 4.81 4.2 7.3 4.2H24.7C27.19 4.2 29.2 6.21 29.2 8.7V10H2.8V8.7Z"
            fill="url(#fl3d_html_bar)"
          />
          <circle cx="6.5" cy="7.1" r="1" fill="#0284C7" />
          <circle cx="9.6" cy="7.1" r="1" fill="#0369A1" />
          <circle cx="12.7" cy="7.1" r="1" fill="#1E3A8A" />
          <path
            d="M11.6 15.2L7.4 19L11.6 22.8"
            stroke="#FFFFFF"
            strokeWidth="2.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M20.4 15.2L24.6 19L20.4 22.8"
            stroke="#FFFFFF"
            strokeWidth="2.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M17.5 14L14.5 24" stroke="#BAE6FD" strokeWidth="2.1" strokeLinecap="round" />
        </g>
      </svg>
    );
  }
  return (
    <div
      className={`fluent-3d-icon fluent-3d-app-icon fluent-3d-app-icon--tinted-tile ${className} shrink-0 rounded-[24%] bg-[#0078d4]/15 dark:bg-[#4cc2ff]/15 flex items-center justify-center text-[#0078d4] dark:text-[#4cc2ff]`}
      style={style}
    >
      <Code2 className="w-[62%] h-[62%]" aria-hidden="true" />
    </div>
  );
};

// 19. PC Settings - Standalone 3D Windows 11 Settings Gear (no monitor)
export const Fluent3DPcSettingsIcon: React.FC<Fluent3DIconProps> = ({
  className = "w-5 h-5",
  style,
}) => {
  const useFramedIcons = useFramedIconsEnabled();
  if (useFramedIcons) {
    return <MacOSPcSettingsIcon className={className} style={style} />;
  }
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`fluent-3d-icon fluent-3d-app-icon ${className} shrink-0`}
      style={style}
    >
      <defs>
        <linearGradient
          id="fl3d_pcset_gear"
          x1="4"
          y1="3"
          x2="28"
          y2="29"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#F8FAFC" />
          <stop offset="48%" stopColor="#CBD5E1" />
          <stop offset="100%" stopColor="#64748B" />
        </linearGradient>
        <linearGradient
          id="fl3d_pcset_ring"
          x1="10"
          y1="10"
          x2="22"
          y2="22"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#60CDFF" />
          <stop offset="55%" stopColor="#0078D4" />
          <stop offset="100%" stopColor="#004E8C" />
        </linearGradient>
        <linearGradient
          id="fl3d_pcset_core"
          x1="12"
          y1="12"
          x2="20"
          y2="20"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#CBD5E1" />
        </linearGradient>
        <filter id="fl3d_pcset_shadow" x="-15%" y="-15%" width="130%" height="130%">
          <feDropShadow dx="0" dy="1.4" stdDeviation="1.1" floodColor="#000" floodOpacity="0.28" />
        </filter>
      </defs>
      <g filter="url(#fl3d_pcset_shadow)">
        <path
          d="M14.2 3.2C14.3 2.75 14.7 2.45 15.15 2.45H16.85C17.3 2.45 17.7 2.75 17.8 3.2L18.35 5.45C19.22 5.65 20.04 5.99 20.8 6.45L22.78 5.25C23.16 5.02 23.66 5.08 23.98 5.4L25.18 6.6C25.5 6.92 25.56 7.42 25.33 7.8L24.13 9.78C24.59 10.54 24.93 11.36 25.13 12.23L27.38 12.78C27.83 12.88 28.13 13.28 28.13 13.73V15.43C28.13 15.88 27.83 16.28 27.38 16.38L25.13 16.93C24.93 17.8 24.59 18.62 24.13 19.38L25.33 21.36C25.56 21.74 25.5 22.24 25.18 22.56L23.98 23.76C23.66 24.08 23.16 24.14 22.78 23.91L20.8 22.71C20.04 23.17 19.22 23.51 18.35 23.71L17.8 25.96C17.7 26.41 17.3 26.71 16.85 26.71H15.15C14.7 26.71 14.3 26.41 14.2 25.96L13.65 23.71C12.78 23.51 11.96 23.17 11.2 22.71L9.22 23.91C8.84 24.14 8.34 24.08 8.02 23.76L6.82 22.56C6.5 22.24 6.44 21.74 6.67 21.36L7.87 19.38C7.41 18.62 7.07 17.8 6.87 16.93L4.62 16.38C4.17 16.28 3.87 15.88 3.87 15.43V13.73C3.87 13.28 4.17 12.88 4.62 12.78L6.87 12.23C7.07 11.36 7.41 10.54 7.87 9.78L6.67 7.8C6.44 7.42 6.5 6.92 6.82 6.6L8.02 5.4C8.34 5.08 8.84 5.02 9.22 5.25L11.2 6.45C11.96 5.99 12.78 5.65 13.65 5.45L14.2 3.2Z"
          transform="translate(0, 1.4)"
          fill="url(#fl3d_pcset_gear)"
          stroke="#64748B"
          strokeWidth="0.55"
        />
        <circle cx="16" cy="15.98" r="6.3" fill="url(#fl3d_pcset_ring)" />
        <circle cx="16" cy="15.98" r="3.6" fill="url(#fl3d_pcset_core)" />
      </g>
    </svg>
  );
};

// 20. File Explorer - WinUI 3 / Windows 11 Fluent 3D Folder with Signature Blue Clip
export const Fluent3DFileExplorerIcon: React.FC<Fluent3DIconProps> = ({
  className = "w-5 h-5",
  style,
}) => {
  const useFramedIcons = useFramedIconsEnabled();
  if (useFramedIcons) {
    return <MacOSFileExplorerIcon className={className} style={style} />;
  }
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`fluent-3d-icon fluent-3d-app-icon ${className} shrink-0`}
      style={style}
    >
      <defs>
        <linearGradient
          id="fl3d_fe_back"
          x1="4"
          y1="4.5"
          x2="28"
          y2="24"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
        <linearGradient
          id="fl3d_fe_paper"
          x1="6"
          y1="7"
          x2="26"
          y2="14"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#E2E8F0" />
        </linearGradient>
        <linearGradient
          id="fl3d_fe_front"
          x1="3"
          y1="10"
          x2="29"
          y2="27"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="50%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
        <linearGradient
          id="fl3d_fe_clip"
          x1="9"
          y1="20"
          x2="23"
          y2="28"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="52%" stopColor="#0078D4" />
          <stop offset="100%" stopColor="#00529B" />
        </linearGradient>
        <filter id="fl3d_fe_shadow" x="-15%" y="-15%" width="130%" height="130%">
          <feDropShadow dx="0" dy="1.4" stdDeviation="1.1" floodColor="#000" floodOpacity="0.26" />
        </filter>
      </defs>
      <g filter="url(#fl3d_fe_shadow)">
        {/* Back folder shell with top tab */}
        <path
          d="M3.2 7.2C3.2 5.65 4.45 4.4 6 4.4H12.1C13.02 4.4 13.88 4.85 14.4 5.6L15.65 7.35C16.05 7.9 16.68 8.22 17.35 8.22H26C27.55 8.22 28.8 9.47 28.8 11.02V23.4C28.8 24.95 27.55 26.2 26 26.2H6C4.45 26.2 3.2 24.95 3.2 23.4V7.2Z"
          fill="url(#fl3d_fe_back)"
        />
        {/* Crisp document sheet peeking out */}
        <rect x="5.4" y="7.8" width="21.2" height="5" rx="1.4" fill="url(#fl3d_fe_paper)" />
        {/* Front golden folder body */}
        <path
          d="M2.6 12.2C2.6 10.65 3.85 9.4 5.4 9.4H26.6C28.15 9.4 29.4 10.65 29.4 12.2V23.8C29.4 25.46 28.06 26.8 26.4 26.8H5.6C3.94 26.8 2.6 25.46 2.6 23.8V12.2Z"
          fill="url(#fl3d_fe_front)"
        />
        {/* Sunlit top bevel */}
        <path
          d="M4.8 10.2H27.2"
          stroke="#FEF9C3"
          strokeOpacity="0.82"
          strokeWidth="1"
          strokeLinecap="round"
        />
        {/* Signature Windows 11 File Explorer blue bottom binder clip */}
        <path
          d="M9.6 21.8C9.6 20.86 10.36 20.1 11.3 20.1H20.7C21.64 20.1 22.4 20.86 22.4 21.8V26.4C22.4 27.39 21.59 28.2 20.6 28.2H11.4C10.41 28.2 9.6 27.39 9.6 26.4V21.8Z"
          fill="url(#fl3d_fe_clip)"
        />
        <rect x="12" y="21.9" width="8" height="2" rx="1" fill="#BAE6FD" fillOpacity="0.9" />
      </g>
    </svg>
  );
};

// 21. Weather - 3D Fluent Larger Sun & Layered Cloud Icon
export const Fluent3DWeatherIcon: React.FC<Fluent3DIconProps> = ({
  className = "w-5 h-5",
  style,
}) => {
  const useFramedIcons = useFramedIconsEnabled();
  if (useFramedIcons) {
    return <MacOSWeatherIcon className={className} style={style} />;
  }
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`fluent-3d-icon fluent-3d-app-icon ${className} shrink-0`}
      style={style}
    >
      <defs>
        <radialGradient
          id="fl3d_weather_sun_glow"
          cx="0"
          cy="0"
          r="1"
          gradientUnits="userSpaceOnUse"
          gradientTransform="translate(12 11.2) rotate(90) scale(10.6)"
        >
          <stop offset="0%" stopColor="#FDE047" stopOpacity="0.48" />
          <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
        </radialGradient>
        <linearGradient
          id="fl3d_weather_sun"
          x1="4"
          y1="3"
          x2="20"
          y2="20"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="45%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#EA580C" />
        </linearGradient>
        <linearGradient
          id="fl3d_weather_cloud"
          x1="10"
          y1="13"
          x2="25"
          y2="28"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="65%" stopColor="#E2E8F0" />
          <stop offset="100%" stopColor="#CBD5E1" />
        </linearGradient>
        <filter id="fl3d_weather_shadow" x="-15%" y="-15%" width="130%" height="130%">
          <feDropShadow dx="0" dy="1.4" stdDeviation="1.1" floodColor="#000" floodOpacity="0.22" />
        </filter>
      </defs>
      <circle cx="12" cy="11.2" r="10.4" fill="url(#fl3d_weather_sun_glow)" />
      <circle cx="12" cy="11.2" r="8.6" fill="url(#fl3d_weather_sun)" />
      <g filter="url(#fl3d_weather_shadow)">
        <path
          d="M9.8 27.2H23.6C26.5 27.2 28.8 24.9 28.8 22C28.8 19.3 26.8 17.1 24.2 16.9C23.2 13.9 20.4 11.8 17.2 11.8C13.3 11.8 10.1 14.7 9.8 18.6C7.6 19.1 6 21 6 23.3C6 25.5 7.7 27.2 9.8 27.2Z"
          fill="url(#fl3d_weather_cloud)"
        />
      </g>
    </svg>
  );
};

// 22. Slateboard - 3D Fluent Yellow Spiral Ruled Notepad Icon
export const Fluent3DNotepadIcon: React.FC<Fluent3DIconProps> = ({
  className = "w-5 h-5",
  style,
}) => {
  const useFramedIcons = useFramedIconsEnabled();
  if (useFramedIcons) {
    return <MacOSNotepadIcon className={className} style={style} />;
  }
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`fluent-3d-icon fluent-3d-app-icon ${className} shrink-0`}
      style={style}
    >
      <defs>
        <linearGradient
          id="fl3d_notepad_back"
          x1="6"
          y1="6"
          x2="26"
          y2="29"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#D97706" />
          <stop offset="100%" stopColor="#92400E" />
        </linearGradient>
        <linearGradient
          id="fl3d_notepad_page"
          x1="5"
          y1="5"
          x2="26"
          y2="27"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="50%" stopColor="#FACC15" />
          <stop offset="100%" stopColor="#EAB308" />
        </linearGradient>
        <linearGradient
          id="fl3d_notepad_top"
          x1="5"
          y1="4"
          x2="27"
          y2="10"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
        <filter id="fl3d_notepad_shadow" x="-15%" y="-15%" width="130%" height="130%">
          <feDropShadow dx="0" dy="1.4" stdDeviation="1.1" floodColor="#000" floodOpacity="0.28" />
        </filter>
      </defs>
      <g filter="url(#fl3d_notepad_shadow)">
        {/* Back stack */}
        <rect x="6" y="8" width="20" height="20.5" rx="3" fill="url(#fl3d_notepad_back)" />
        {/* Main pad sheet */}
        <rect x="5.5" y="5.5" width="21" height="21" rx="3" fill="url(#fl3d_notepad_page)" />
        {/* Top binding strip */}
        <path
          d="M5.5 8.5C5.5 6.84315 6.84315 5.5 8.5 5.5H23.5C25.1569 5.5 26.5 6.84315 26.5 8.5V10.5H5.5V8.5Z"
          fill="url(#fl3d_notepad_top)"
        />
        {/* Spiral rings */}
        <rect x="8.5" y="3" width="2.2" height="5.2" rx="1.1" fill="#451A03" />
        <rect x="12.9" y="3" width="2.2" height="5.2" rx="1.1" fill="#451A03" />
        <rect x="17.3" y="3" width="2.2" height="5.2" rx="1.1" fill="#451A03" />
        <rect x="21.7" y="3" width="2.2" height="5.2" rx="1.1" fill="#451A03" />
        {/* Ruled text lines */}
        <rect x="9" y="13.5" width="14" height="1.8" rx="0.9" fill="#92400E" fillOpacity="0.72" />
        <rect x="9" y="17.5" width="14" height="1.8" rx="0.9" fill="#92400E" fillOpacity="0.62" />
        <rect x="9" y="21.5" width="9.5" height="1.8" rx="0.9" fill="#92400E" fillOpacity="0.55" />
      </g>
    </svg>
  );
};

// WinUI 3 Photos App Icon: Two triangular mountains + white sun
export const Fluent3DPhotosIcon: React.FC<Fluent3DIconProps> = ({
  className = "w-5 h-5",
  style,
}) => {
  const useFramedIcons = useFramedIconsEnabled();
  if (useFramedIcons) {
    return <MacOSPhotosIcon className={className} style={style} />;
  }
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`fluent-3d-icon fluent-3d-app-icon fluent-3d-app-icon--svg-tile ${className} shrink-0`}
      style={style}
    >
      <defs>
        <linearGradient
          id="fl3d_photos_sky"
          x1="3"
          y1="3"
          x2="29"
          y2="29"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#1D4ED8" />
          <stop offset="55%" stopColor="#0284C7" />
          <stop offset="100%" stopColor="#0F172A" />
        </linearGradient>
        <linearGradient
          id="fl3d_photos_mt_left"
          x1="5"
          y1="12"
          x2="21"
          y2="29"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#E0F2FE" />
          <stop offset="42%" stopColor="#7DD3FC" />
          <stop offset="100%" stopColor="#0EA5E9" />
        </linearGradient>
        <linearGradient
          id="fl3d_photos_mt_right"
          x1="14"
          y1="15"
          x2="29"
          y2="29"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#F0F9FF" />
          <stop offset="44%" stopColor="#BAE6FD" />
          <stop offset="100%" stopColor="#38BDF8" />
        </linearGradient>
        <radialGradient
          id="fl3d_photos_sun_glow"
          cx="0"
          cy="0"
          r="1"
          gradientUnits="userSpaceOnUse"
          gradientTransform="translate(22 10) rotate(90) scale(6)"
        >
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.48" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </radialGradient>
        <clipPath id="fl3d_photos_clip">
          <rect x="2.5" y="2.5" width="27" height="27" rx="6" />
        </clipPath>
        <filter id="fl3d_photos_shadow" x="-15%" y="-15%" width="130%" height="130%">
          <feDropShadow dx="0" dy="1.4" stdDeviation="1.1" floodColor="#000" floodOpacity="0.3" />
        </filter>
      </defs>
      <g filter="url(#fl3d_photos_shadow)">
        <g clipPath="url(#fl3d_photos_clip)">
          {/* Sky backdrop */}
          <rect x="2.5" y="2.5" width="27" height="27" rx="6" fill="url(#fl3d_photos_sky)" />
          {/* Soft upper sky sheen */}
          <ellipse cx="14" cy="6" rx="14" ry="8" fill="#7DD3FC" fillOpacity="0.22" />
          {/* White sun with subtle glow */}
          <circle cx="22.2" cy="10" r="5.6" fill="url(#fl3d_photos_sun_glow)" />
          <circle cx="22.2" cy="10" r="3.1" fill="#FFFFFF" />
          {/* Back/left triangular mountain (brightened) */}
          <path d="M1.5 29.5L12.6 12.2L23.5 29.5H1.5Z" fill="url(#fl3d_photos_mt_left)" />
          <path d="M1.5 29.5L12.6 12.2L13.2 29.5H1.5Z" fill="#FFFFFF" fillOpacity="0.2" />
          {/* Front/right triangular mountain (brightened) */}
          <path d="M11.5 29.5L21.4 15.2L30.8 29.5H11.5Z" fill="url(#fl3d_photos_mt_right)" />
          <path d="M11.5 29.5L21.4 15.2L21.8 29.5H11.5Z" fill="#FFFFFF" fillOpacity="0.24" />
          {/* Delicate sky-blue shading on right mountain slope */}
          <path d="M21.4 15.2L30.8 29.5H23.2L21.4 15.2Z" fill="#0284C7" fillOpacity="0.22" />
        </g>
        <rect
          x="2.85"
          y="2.85"
          width="26.3"
          height="26.3"
          rx="5.65"
          stroke="#FFFFFF"
          strokeOpacity="0.2"
          strokeWidth="0.7"
        />
      </g>
    </svg>
  );
};

// WinUI 3 Gallery Icon - Preserve original PNG/SVG image even when UpdatedFluentIcons is enabled
export const Fluent3DWinUI3Icon: React.FC<Fluent3DIconProps> = ({
  className = "w-5 h-5",
  style,
}) => (
  <img
    src="https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8e/WinUI.svg/120px-WinUI.svg.png?utm_source=commons.wikimedia.org&utm_campaign=index&utm_content=thumbnail&_=20241127184612"
    alt="WinUI 3"
    className={`fluent-3d-icon fluent-3d-app-icon fluent-3d-app-icon--winui3 ${className} shrink-0 object-contain`}
    style={style}
  />
);

// Feedback Hub Fluent 3D Speech Bubble Icon
export const Fluent3DFeedbackIcon: React.FC<Fluent3DIconProps> = ({
  className = "w-5 h-5",
  style,
}) => {
  const useFramedIcons = useFramedIconsEnabled();
  const useCustomSvg = useUpdatedFluentIconsEnabled();
  if (useFramedIcons) {
    return <MacOSFeedbackIcon className={className} style={style} />;
  }
  if (useCustomSvg) {
    return (
      <svg
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`fluent-3d-icon fluent-3d-app-icon ${className} shrink-0`}
        style={style}
      >
        <defs>
          <linearGradient
            id="fl3d_fb_back"
            x1="10"
            y1="4"
            x2="29"
            y2="22"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#F5D0FE" />
            <stop offset="50%" stopColor="#C084FC" />
            <stop offset="100%" stopColor="#9333EA" />
          </linearGradient>
          <linearGradient
            id="fl3d_fb_front"
            x1="3"
            y1="7"
            x2="25"
            y2="28"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#F472B6" />
            <stop offset="45%" stopColor="#D946EF" />
            <stop offset="100%" stopColor="#7E22CE" />
          </linearGradient>
          <filter id="fl3d_fb_shadow" x="-15%" y="-15%" width="130%" height="130%">
            <feDropShadow
              dx="0"
              dy="1.4"
              stdDeviation="1.1"
              floodColor="#000"
              floodOpacity="0.28"
            />
          </filter>
        </defs>
        <g filter="url(#fl3d_fb_shadow)">
          <rect
            x="10.5"
            y="4.5"
            width="18"
            height="14"
            rx="4"
            fill="url(#fl3d_fb_back)"
            opacity="0.85"
          />
          <path
            d="M3.5 11.8C3.5 9.59 5.29 7.8 7.5 7.8H21.5C23.71 7.8 25.5 9.59 25.5 11.8V19.6C25.5 21.81 23.71 23.6 21.5 23.6H12L7.2 27.6C6.55 28.14 5.55 27.68 5.55 26.83V23.45C4.35 22.92 3.5 21.74 3.5 20.35V11.8Z"
            fill="url(#fl3d_fb_front)"
          />
          <rect x="7.8" y="12.2" width="13.4" height="2" rx="1" fill="#FFFFFF" fillOpacity="0.92" />
          <rect x="7.8" y="16.2" width="9.2" height="2" rx="1" fill="#FFFFFF" fillOpacity="0.82" />
        </g>
      </svg>
    );
  }
  return (
    <div
      className={`fluent-3d-icon fluent-3d-app-icon fluent-3d-app-icon--tinted-tile ${className} shrink-0 rounded-[24%] bg-[#0078d4]/15 dark:bg-[#4cc2ff]/15 flex items-center justify-center text-[#0078d4] dark:text-[#4cc2ff]`}
      style={style}
    >
      <MessageSquare className="w-[62%] h-[62%]" aria-hidden="true" />
    </div>
  );
};

// About Sodium / Sodver Fluent 3D Blue Magnifying Glass Icon
export const Fluent3DSodverIcon: React.FC<Fluent3DIconProps> = ({
  className = "w-5 h-5",
  style,
}) => {
  const useFramedIcons = useFramedIconsEnabled();
  const useCustomSvg = useUpdatedFluentIconsEnabled();
  if (useFramedIcons) {
    return <MacOSSodverIcon className={className} style={style} />;
  }
  if (useCustomSvg) {
    return (
      <svg
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`fluent-3d-icon fluent-3d-app-icon ${className} shrink-0`}
        style={style}
      >
        <defs>
          <linearGradient
            id="fl3d_sod_handle"
            x1="18.5"
            y1="18.5"
            x2="28"
            y2="28"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#38BDF8" />
            <stop offset="45%" stopColor="#0078D4" />
            <stop offset="100%" stopColor="#1E3A8A" />
          </linearGradient>
          <linearGradient
            id="fl3d_sod_collar"
            x1="17.5"
            y1="17.5"
            x2="21.5"
            y2="21.5"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="50%" stopColor="#BAE6FD" />
            <stop offset="100%" stopColor="#0284C7" />
          </linearGradient>
          <linearGradient
            id="fl3d_sod_rim"
            x1="5"
            y1="4"
            x2="22"
            y2="21"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#60CDFF" />
            <stop offset="45%" stopColor="#0078D4" />
            <stop offset="100%" stopColor="#004E8C" />
          </linearGradient>
          <linearGradient
            id="fl3d_sod_glass"
            x1="6.5"
            y1="5.5"
            x2="19.5"
            y2="18.5"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#E0F2FE" stopOpacity="0.92" />
            <stop offset="45%" stopColor="#38BDF8" stopOpacity="0.68" />
            <stop offset="100%" stopColor="#0284C7" stopOpacity="0.88" />
          </linearGradient>
          <filter id="fl3d_sod_shadow" x="-15%" y="-15%" width="130%" height="130%">
            <feDropShadow
              dx="0.4"
              dy="1.6"
              stdDeviation="1.2"
              floodColor="#000"
              floodOpacity="0.28"
            />
          </filter>
        </defs>
        <g filter="url(#fl3d_sod_shadow)">
          <path
            d="M19.2 19.2L26.8 26.8C27.4 27.4 28.4 27.4 29 26.8C29.6 26.2 29.6 25.2 29 24.6L21.4 17L19.2 19.2Z"
            fill="url(#fl3d_sod_handle)"
          />
          <rect
            x="18.5"
            y="18.5"
            width="3.5"
            height="1.8"
            rx="0.6"
            transform="rotate(45 18.5 18.5)"
            fill="url(#fl3d_sod_collar)"
          />
          <circle cx="13" cy="13" r="8.6" fill="url(#fl3d_sod_rim)" />
          <circle cx="13" cy="13" r="6.4" stroke="#BAE6FD" strokeWidth="0.6" opacity="0.7" />
          <circle cx="13" cy="13" r="5.9" fill="url(#fl3d_sod_glass)" />
          <path
            d="M9.5 9.5C10.5 8.5 11.8 8 13.2 8C13.8 8 14.1 8.3 14 8.7C13.9 9.1 13.5 9.3 13 9.3C11.9 9.3 11 9.7 10.3 10.4C9.9 10.8 9.5 10.7 9.3 10.3C9.1 9.9 9.2 9.7 9.5 9.5Z"
            fill="#FFFFFF"
            opacity="0.95"
          />
          <circle cx="16" cy="16" r="0.9" fill="#FFFFFF" opacity="0.78" />
        </g>
      </svg>
    );
  }
  return (
    <img
      src="/assets/aistudio/image_3602759f.png"
      alt="About Sodium"
      className={`fluent-3d-icon fluent-3d-app-icon ${className} shrink-0 object-contain`}
      style={style}
    />
  );
};

// Clock - Windows 11 Fluent 3D Clock Icon
export const Fluent3DClockIcon: React.FC<Fluent3DIconProps> = ({
  className = "w-5 h-5",
  style,
}) => {
  const useFramedIcons = useFramedIconsEnabled();
  if (useFramedIcons) {
    return <MacOSClockIcon className={className} style={style} />;
  }
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`fluent-3d-icon fluent-3d-app-icon ${className} shrink-0`}
      style={style}
    >
      <defs>
        <linearGradient
          id="fl3d_clock_bezel"
          x1="5"
          y1="3"
          x2="27"
          y2="29"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#64748B" />
          <stop offset="45%" stopColor="#334155" />
          <stop offset="100%" stopColor="#0F172A" />
        </linearGradient>
        <linearGradient
          id="fl3d_clock_face"
          x1="7"
          y1="6"
          x2="25"
          y2="26"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="65%" stopColor="#EFF6FF" />
          <stop offset="100%" stopColor="#DBEAFE" />
        </linearGradient>
        <linearGradient
          id="fl3d_clock_hub"
          x1="13"
          y1="13"
          x2="19"
          y2="19"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#60CDFF" />
          <stop offset="100%" stopColor="#0067B8" />
        </linearGradient>
        <filter id="fl3d_clock_shadow" x="-15%" y="-15%" width="130%" height="130%">
          <feDropShadow dx="0" dy="1.5" stdDeviation="1.2" floodColor="#000" floodOpacity="0.28" />
        </filter>
      </defs>
      <g filter="url(#fl3d_clock_shadow)">
        {/* Top crown button */}
        <rect x="13.5" y="2.2" width="5" height="2.4" rx="1.1" fill="#38BDF8" />
        {/* Outer metallic bezel */}
        <circle cx="16" cy="16.8" r="12.2" fill="url(#fl3d_clock_bezel)" />
        {/* Inner recessed rim */}
        <circle
          cx="16"
          cy="16.8"
          r="10.2"
          stroke="#94A3B8"
          strokeOpacity="0.35"
          strokeWidth="0.6"
        />
        {/* Clock dial */}
        <circle cx="16" cy="16.8" r="9.6" fill="url(#fl3d_clock_face)" />
        {/* Cardinal ticks */}
        <circle cx="16" cy="9" r="0.85" fill="#94A3B8" />
        <circle cx="23.8" cy="16.8" r="0.85" fill="#94A3B8" />
        <circle cx="16" cy="24.6" r="0.85" fill="#94A3B8" />
        <circle cx="8.2" cy="16.8" r="0.85" fill="#94A3B8" />
        {/* Hour & minute hands */}
        <path d="M16 16.8L11.7 13.7" stroke="#1E293B" strokeWidth="2.1" strokeLinecap="round" />
        <path d="M16 16.8L20.8 12.1" stroke="#0F172A" strokeWidth="1.75" strokeLinecap="round" />
        {/* Accent second hand */}
        <path d="M16 16.8L16 23.2" stroke="#0078D4" strokeWidth="1.15" strokeLinecap="round" />
        {/* Center cap */}
        <circle cx="16" cy="16.8" r="1.8" fill="url(#fl3d_clock_hub)" />
      </g>
    </svg>
  );
};

// Project Odion - WinUI 3 Fluent 3D Sapphire Control Gear Icon
export const Fluent3DProjectOdionIcon: React.FC<Fluent3DIconProps> = ({
  className = "w-5 h-5",
  style,
}) => {
  const useFramedIcons = useFramedIconsEnabled();
  if (useFramedIcons) {
    return <MacOSProjectOdionIcon className={className} style={style} />;
  }
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`fluent-3d-icon fluent-3d-app-icon ${className} shrink-0`}
      style={style}
    >
      <defs>
        <linearGradient
          id="fl3d_odion_gear"
          x1="4"
          y1="3"
          x2="28"
          y2="29"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="50%" stopColor="#0078D4" />
          <stop offset="100%" stopColor="#1E3A8A" />
        </linearGradient>
        <linearGradient
          id="fl3d_odion_ring"
          x1="9"
          y1="9"
          x2="23"
          y2="23"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#E0F2FE" />
          <stop offset="55%" stopColor="#7DD3FC" />
          <stop offset="100%" stopColor="#0284C7" />
        </linearGradient>
        <linearGradient
          id="fl3d_odion_core"
          x1="12"
          y1="12"
          x2="20"
          y2="20"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#BAE6FD" />
        </linearGradient>
        <filter id="fl3d_odion_shadow" x="-15%" y="-15%" width="130%" height="130%">
          <feDropShadow dx="0" dy="1.4" stdDeviation="1.1" floodColor="#000" floodOpacity="0.28" />
        </filter>
      </defs>
      <g filter="url(#fl3d_odion_shadow)">
        <path
          d="M14.2 3.2C14.3 2.75 14.7 2.45 15.15 2.45H16.85C17.3 2.45 17.7 2.75 17.8 3.2L18.35 5.45C19.22 5.65 20.04 5.99 20.8 6.45L22.78 5.25C23.16 5.02 23.66 5.08 23.98 5.4L25.18 6.6C25.5 6.92 25.56 7.42 25.33 7.8L24.13 9.78C24.59 10.54 24.93 11.36 25.13 12.23L27.38 12.78C27.83 12.88 28.13 13.28 28.13 13.73V15.43C28.13 15.88 27.83 16.28 27.38 16.38L25.13 16.93C24.93 17.8 24.59 18.62 24.13 19.38L25.33 21.36C25.56 21.74 25.5 22.24 25.18 22.56L23.98 23.76C23.66 24.08 23.16 24.14 22.78 23.91L20.8 22.71C20.04 23.17 19.22 23.51 18.35 23.71L17.8 25.96C17.7 26.41 17.3 26.71 16.85 26.71H15.15C14.7 26.71 14.3 26.41 14.2 25.96L13.65 23.71C12.78 23.51 11.96 23.17 11.2 22.71L9.22 23.91C8.84 24.14 8.34 24.08 8.02 23.76L6.82 22.56C6.5 22.24 6.44 21.74 6.67 21.36L7.87 19.38C7.41 18.62 7.07 17.8 6.87 16.93L4.62 16.38C4.17 16.28 3.87 15.88 3.87 15.43V13.73C3.87 13.28 4.17 12.88 4.62 12.78L6.87 12.23C7.07 11.36 7.41 10.54 7.87 9.78L6.67 7.8C6.44 7.42 6.5 6.92 6.82 6.6L8.02 5.4C8.34 5.08 8.84 5.02 9.22 5.25L11.2 6.45C11.96 5.99 12.78 5.65 13.65 5.45L14.2 3.2Z"
          transform="translate(0, 1.4)"
          fill="url(#fl3d_odion_gear)"
          stroke="#0284C7"
          strokeOpacity="0.45"
          strokeWidth="0.5"
        />
        <circle cx="16" cy="15.98" r="6.4" fill="url(#fl3d_odion_ring)" />
        <circle cx="16" cy="15.98" r="3.4" fill="url(#fl3d_odion_core)" />
      </g>
    </svg>
  );
};

// Screensight - WinUI 3 Fluent 3D Viewfinder Text Detector Badge Icon
export const Fluent3DScreensightIcon: React.FC<Fluent3DIconProps> = ({
  className = "w-5 h-5",
  style,
}) => {
  const useFramedIcons = useFramedIconsEnabled();
  if (useFramedIcons) {
    return <MacOSScreensightIcon className={className} style={style} />;
  }
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`fluent-3d-icon fluent-3d-app-icon fluent-3d-app-icon--svg-tile ${className} shrink-0`}
      style={style}
    >
      <defs>
        <linearGradient
          id="fl3d_screensight_bg"
          x1="4"
          y1="3"
          x2="28"
          y2="29"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="48%" stopColor="#0284C7" />
          <stop offset="100%" stopColor="#0353A4" />
        </linearGradient>
        <radialGradient
          id="fl3d_screensight_glow"
          cx="0"
          cy="0"
          r="1"
          gradientUnits="userSpaceOnUse"
          gradientTransform="translate(16 16) rotate(90) scale(9)"
        >
          <stop offset="0%" stopColor="#BAE6FD" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#0284C7" stopOpacity="0" />
        </radialGradient>
        <filter id="fl3d_screensight_shadow" x="-15%" y="-15%" width="130%" height="130%">
          <feDropShadow dx="0" dy="1.4" stdDeviation="1.1" floodColor="#000" floodOpacity="0.28" />
        </filter>
      </defs>
      <g filter="url(#fl3d_screensight_shadow)">
        <rect
          x="2.8"
          y="2.8"
          width="26.4"
          height="26.4"
          rx="6.4"
          fill="url(#fl3d_screensight_bg)"
        />
        <rect
          x="3.3"
          y="3.3"
          width="25.4"
          height="25.4"
          rx="5.9"
          stroke="#BAE6FD"
          strokeOpacity="0.38"
          strokeWidth="0.7"
        />
        <circle cx="16" cy="16" r="8.5" fill="url(#fl3d_screensight_glow)" />
        {/* Four white corner viewfinder brackets */}
        <path
          d="M8.5 12.2V9.8C8.5 9.08 9.08 8.5 9.8 8.5H12.2"
          stroke="#FFFFFF"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M19.8 8.5H22.2C22.92 8.5 23.5 9.08 23.5 9.8V12.2"
          stroke="#FFFFFF"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M23.5 19.8V22.2C23.5 22.92 22.92 23.5 22.2 23.5H19.8"
          stroke="#FFFFFF"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M12.2 23.5H9.8C9.08 23.5 8.5 22.92 8.5 22.2V19.8"
          stroke="#FFFFFF"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Centered detection reticle crosshair */}
        <path
          d="M16 12.3V19.7M12.3 16H19.7"
          stroke="#FFFFFF"
          strokeWidth="2.15"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
};

// Task Manager - WinUI 3 Fluent 3D Monitor Telemetry Icon
export const Fluent3DTaskManagerIcon: React.FC<Fluent3DIconProps> = ({
  className = "w-5 h-5",
  style,
}) => {
  const useFramedIcons = useFramedIconsEnabled();
  if (useFramedIcons) {
    return <MacOSTaskManagerIcon className={className} style={style} />;
  }
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`fluent-3d-icon fluent-3d-app-icon ${className} shrink-0`}
      style={style}
    >
      <defs>
        <linearGradient
          id="fl3d_taskmgr_frame"
          x1="3"
          y1="4"
          x2="29"
          y2="25"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#8FD8FF" />
          <stop offset="55%" stopColor="#3B9AE8" />
          <stop offset="100%" stopColor="#1D68B8" />
        </linearGradient>
        <linearGradient
          id="fl3d_taskmgr_screen"
          x1="5"
          y1="6"
          x2="27"
          y2="23"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#E6F6FF" />
          <stop offset="100%" stopColor="#BDE6FF" />
        </linearGradient>
        <linearGradient
          id="fl3d_taskmgr_stand"
          x1="12"
          y1="23"
          x2="20"
          y2="28"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#4A9BE0" />
          <stop offset="100%" stopColor="#1B5EA6" />
        </linearGradient>
        <filter id="fl3d_taskmgr_shadow" x="-15%" y="-15%" width="130%" height="130%">
          <feDropShadow dx="0" dy="1.3" stdDeviation="1.0" floodColor="#000" floodOpacity="0.25" />
        </filter>
      </defs>
      <g filter="url(#fl3d_taskmgr_shadow)">
        {/* Monitor stand */}
        <path d="M13 23.5H19L20 27H12L13 23.5Z" fill="url(#fl3d_taskmgr_stand)" />
        <rect x="9.5" y="26.3" width="13" height="2" rx="1" fill="#175190" />
        {/* Outer display shell */}
        <rect x="3" y="4.5" width="26" height="19.5" rx="3.2" fill="url(#fl3d_taskmgr_frame)" />
        {/* Inner telemetry display */}
        <rect
          x="4.8"
          y="6.3"
          width="22.4"
          height="15.9"
          rx="1.9"
          fill="url(#fl3d_taskmgr_screen)"
        />
        {/* Subtle grid lines */}
        <path
          d="M10.4 6.8V21.7M16 6.8V21.7M21.6 6.8V21.7M5.4 11.6H26.6M5.4 16.9H26.6"
          stroke="#0284C7"
          strokeOpacity="0.18"
          strokeWidth="0.7"
        />
        {/* Crisp pulse line */}
        <path
          d="M5.6 15.5H10.1L12.1 10.2L15.1 18.6L17.9 11.5L19.8 15.5H26.4"
          stroke="#0369A1"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
};

// Sound Memos - WinUI 3 Fluent 3D Microphone + Coral Soundwave Icon
export const Fluent3DSoundMemosIcon: React.FC<Fluent3DIconProps> = ({
  className = "w-5 h-5",
  style,
}) => {
  const useFramedIcons = useFramedIconsEnabled();
  if (useFramedIcons) {
    return <MacOSSoundMemosIcon className={className} style={style} />;
  }
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`fluent-3d-icon fluent-3d-app-icon ${className} shrink-0`}
      style={style}
    >
      <defs>
        <linearGradient
          id="fl3d_sm_capsule"
          x1="10"
          y1="3"
          x2="22"
          y2="19"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#F3F6FA" />
          <stop offset="52%" stopColor="#BCC8D8" />
          <stop offset="100%" stopColor="#7C8BA1" />
        </linearGradient>
        <linearGradient
          id="fl3d_sm_ring"
          x1="7"
          y1="12"
          x2="25"
          y2="29"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#8594AA" />
          <stop offset="100%" stopColor="#465367" />
        </linearGradient>
        <linearGradient
          id="fl3d_sm_rec"
          x1="18"
          y1="17"
          x2="29"
          y2="29"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FF7C8A" />
          <stop offset="100%" stopColor="#D63B4D" />
        </linearGradient>
        <filter id="fl3d_sm_shadow" x="-15%" y="-15%" width="130%" height="130%">
          <feDropShadow dx="0" dy="1.3" stdDeviation="1.0" floodColor="#000" floodOpacity="0.28" />
        </filter>
      </defs>
      <g filter="url(#fl3d_sm_shadow)">
        {/* Studio capsule */}
        <rect x="11" y="3.5" width="10" height="15.5" rx="5" fill="url(#fl3d_sm_capsule)" />
        {/* Grille slits */}
        <path
          d="M13 8.5H19M13 11.5H19M13 14.5H17.5"
          stroke="#4E5B6E"
          strokeOpacity="0.5"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
        {/* U-cradle and stand */}
        <path
          d="M8.5 13.5V15.2C8.5 19.34 11.86 22.7 16 22.7C20.14 22.7 23.5 19.34 23.5 15.2V13.5"
          stroke="url(#fl3d_sm_ring)"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d="M16 22.7V27.2M11.5 27.5H20.5"
          stroke="url(#fl3d_sm_ring)"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        {/* Coral-red audio waveform badge */}
        <circle cx="23.8" cy="23.5" r="5.6" fill="url(#fl3d_sm_rec)" />
        <path
          d="M21.2 23.5V23.5M23.8 21V26M26.4 22.3V24.7"
          stroke="#FFFFFF"
          strokeWidth="1.65"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
};
