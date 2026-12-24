import React from "react";
import { FlaskConical, Heart, LayoutGrid, Tv } from "@/sparkle/components/FluentRegularIcons";
import { useSettings } from "../hooks/useSettings";
import {
  Fluent3DCameraIcon,
  Fluent3DClockIcon,
  Fluent3DCraftmineIcon,
  Fluent3DDiscordIcon,
  Fluent3DDrawsIcon,
  Fluent3DFeedbackIcon,
  Fluent3DFileExplorerIcon,
  Fluent3DFolderSearchIcon,
  Fluent3DGalleryIcon,
  Fluent3DHtmlWriterIcon,
  Fluent3DNotepadIcon,
  Fluent3DNotesIcon,
  Fluent3DPhotopeaIcon,
  Fluent3DPhotosIcon,
  Fluent3DProjectOdionIcon,
  Fluent3DScreenbugIcon,
  Fluent3DScreensightIcon,
  Fluent3DSodverIcon,
  Fluent3DSoundMemosIcon,
  Fluent3DTaskManagerIcon,
  Fluent3DWatchPreviewIcon,
  Fluent3DWeatherIcon,
  Fluent3DWinUI3Icon,
} from "./Fluent3DIcons";
import { FluentHomeIcon } from "./FluentIcons";
import { MacOSDirectCommandIcon } from "./MacOSFramedIcons";

export type StartAppIconRenderer = (sizeClass?: string) => React.ReactNode;

const ORIGINAL_APP_ICONS: Record<string, { src: string; alt: string }> = {
  "app-file-explorer": {
    src: "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/image%284%29-E2LrP01Knw8ddfEARTW3gNXxEngsWv.png",
    alt: "Searcher",
  },
  "app-sodver": {
    src: "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/image%283%29-zqxqhJP6fVpiTW92eRYEB6Qe7PxLwj.png",
    alt: "About Sodium",
  },
  "app-feedback": {
    src: "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/image%282%29-1Xp1HUCD966ZRR3weipiQMgFKN1o0u.png",
    alt: "Feedback",
  },
  "app-calculator": {
    src: "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/image%281%29-1vaJHJi89NJEpgkdBxthUdCqI8Rtno.png",
    alt: "Calculator",
  },
  "app-weather": {
    src: "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/low_res_mercury_weather_GGXkHnRl9h-d06ed2a7da-vdMJ2PdeWG4UQsLvKoB3oeYgTEJDK0.png",
    alt: "Weather",
  },
  "app-watch": {
    src: "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/low_res_Movist_Pro_JnOocZELC1-3f0a247010%281%29-1isFhuXfn32NXBesULOPsvhi1T6vWm.png",
    alt: "TV",
  },
  "app-task-manager": {
    src: "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/image%285%29-7f8KXDrD9vENu9IKvLwseBJs98LhdV.png",
    alt: "Task Monitor",
  },
  "app-sound-memos": {
    src: "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/image%286%29-g2Vc7fNBPSeZJdn9iJOf4eOhYqBaRs.png",
    alt: "Sound Memos",
  },
  "app-notepad": {
    src: "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/image%287%29-G2RtI0YoyF7LWrf3jTxxRw6DtllvE3.png",
    alt: "Notes",
  },
  "app-photos": {
    src: "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/image%289%29-VqQSHOFwvcM2cNyR0zJDp82zEXuv6A.png",
    alt: "Photos",
  },
  "app-html-writer": {
    src: "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/image%2810%29-1TWJ3vcodr53V5DhZjB5McOLWBPeyx.png",
    alt: "HTML Playground",
  },
  "app-project-odion": {
    src: "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/image%288%29-dylJvpqU8vyEKzYm6vMC6yUdAgx6OC.png",
    alt: "Preferences",
  },
};

const originalAppIcon =
  (appId: string): StartAppIconRenderer =>
  (sizeClass = "w-8 h-8") => {
    const { src, alt } = ORIGINAL_APP_ICONS[appId];
    return (
      <img
        src={src}
        alt={alt}
        draggable={false}
        className={`fluent-3d-app-icon ${sizeClass} shrink-0 object-contain`}
      />
    );
  };

const AdaptiveAppIcon: React.FC<{
  legacySrc: string;
  alt: string;
  sizeClass: string;
  renderUpdated: (cls: string) => React.ReactNode;
}> = ({ legacySrc, alt, sizeClass, renderUpdated }) => {
  const { settings } = useSettings();
  if (settings.updatedFluentIcons || settings.framedIcons) {
    return <>{renderUpdated(sizeClass)}</>;
  }
  return (
    <img src={legacySrc} alt={alt} className={`fluent-3d-app-icon ${sizeClass} object-contain`} />
  );
};

const TintedAppTileIcon: React.FC<{
  sizeClass: string;
  defaultClassName: string;
  framedGradientClassName: string;
  iconSizeClassName?: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = ({
  sizeClass,
  defaultClassName,
  framedGradientClassName,
  iconSizeClassName = "w-[64%] h-[64%]",
  Icon,
}) => {
  const { settings } = useSettings();
  if (settings.framedIcons) {
    return (
      <div
        className={`fluent-3d-app-icon fluent-3d-app-icon--full ${sizeClass} ${framedGradientClassName} relative overflow-hidden flex items-center justify-center text-white`}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/28 to-transparent"
        />
        <Icon className="w-[56%] h-[56%] relative z-[1] text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.32)]" />
      </div>
    );
  }
  return (
    <div
      className={`fluent-3d-app-icon fluent-3d-app-icon--tinted-tile ${sizeClass} rounded-[24%] ${defaultClassName} flex items-center justify-center`}
    >
      <Icon className={iconSizeClassName} />
    </div>
  );
};

const appImageIcon =
  (
    src: string,
    alt: string,
    renderUpdated: (cls: string) => React.ReactNode,
  ): StartAppIconRenderer =>
  (cls = "w-8 h-8") => (
    <AdaptiveAppIcon legacySrc={src} alt={alt} sizeClass={cls} renderUpdated={renderUpdated} />
  );

export const START_APP_ICONS: Record<string, StartAppIconRenderer> = {
  "app-watch": originalAppIcon("app-watch"),
  "app-photos": originalAppIcon("app-photos"),
  "app-gallery": appImageIcon(
    "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/image-TnqrgXOfnDg1aPlJr3i2qlHcw75dZC.png",
    "Photos (Legacy)",
    (cls) => <Fluent3DGalleryIcon className={cls} />,
  ),
  "app-notes": originalAppIcon("app-notepad"),
  "app-draws": appImageIcon(
    "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/image-hURcXa7yZPxSQsqoDzdGzSohclQ4mk.png",
    "Ink Canvas",
    (cls) => <Fluent3DDrawsIcon className={cls} />,
  ),
  "app-screenbox": appImageIcon(
    "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/image-yFsTpTPG1lZgiY9JMZ2gFT7H1Yms4O.png",
    "Screenbox",
    (cls) => <Fluent3DScreenbugIcon className={cls} />,
  ),
  "app-camera": (cls = "w-8 h-8") => <Fluent3DCameraIcon className={cls} />,
  "app-calculator": originalAppIcon("app-calculator"),
  "app-weather": originalAppIcon("app-weather"),
  "app-clock": (cls = "w-8 h-8") => <Fluent3DClockIcon className={cls} />,
  "app-sound-memos": originalAppIcon("app-sound-memos"),
  "app-craftmine": (cls = "w-8 h-8") => <Fluent3DCraftmineIcon className={cls} />,
  "app-photopea": appImageIcon(
    "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/image-liT43Z2X1KHycJisfOT0yIzYRTUIZy.png",
    "Photopea",
    (cls) => <Fluent3DPhotopeaIcon className={cls} />,
  ),
  "app-vtvgo": (cls = "w-8 h-8") => (
    <img
      src="/assets/vtvgo-icon.png"
      alt="VTVgo"
      className={`${cls} rounded-[22%] object-cover shrink-0 drop-shadow-[0_2px_4px_rgba(0,0,0,0.22)]`}
      draggable={false}
    />
  ),
  "app-wikipedia": (cls = "w-8 h-8") => (
    <img
      src="/assets/wikipedia-icon.png"
      alt="Wikipedia"
      className={`${cls} rounded-[22%] bg-white object-cover shrink-0 ring-1 ring-black/10 drop-shadow-[0_2px_4px_rgba(0,0,0,0.18)]`}
      draggable={false}
    />
  ),
  "app-file-explorer": originalAppIcon("app-file-explorer"),
  "app-flower": originalAppIcon("app-file-explorer"),
  "app-notepad": originalAppIcon("app-notepad"),
  "app-html-writer": originalAppIcon("app-html-writer"),
  "app-channels": (cls = "w-7 h-7") => (
    <TintedAppTileIcon
      sizeClass={cls}
      defaultClassName="bg-[#0078d4]/15 dark:bg-[#4cc2ff]/15 text-[#0078d4] dark:text-[#4cc2ff]"
      framedGradientClassName="bg-gradient-to-br from-[#38bdf8] via-[#0284c7] to-[#1e3a8a]"
      Icon={Tv}
    />
  ),
  "app-favorites": (cls = "w-7 h-7") => (
    <TintedAppTileIcon
      sizeClass={cls}
      defaultClassName="bg-rose-500/15 text-rose-500"
      framedGradientClassName="bg-gradient-to-br from-[#fb7185] via-[#e11d48] to-[#9f1239]"
      Icon={Heart}
    />
  ),
  "app-winui3": (cls = "w-7 h-7") => <Fluent3DWinUI3Icon className={cls} />,
  "app-search": (cls = "w-8 h-8") => <Fluent3DFolderSearchIcon className={cls} />,
  "app-feedback": originalAppIcon("app-feedback"),
  "app-project-odion": originalAppIcon("app-project-odion"),
  "app-system-settings": (cls = "w-8 h-8") => (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`fluent-3d-app-icon fluent-3d-app-icon--full ${cls} shrink-0 drop-shadow-[0_2px_4px_rgba(0,0,0,0.22)]`}
      aria-label="System Preferences"
    >
      <defs>
        <linearGradient
          id="sys-settings-bg"
          x1="32"
          y1="4"
          x2="32"
          y2="60"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#d1d5db" />
          <stop offset="50%" stopColor="#9ca3af" />
          <stop offset="100%" stopColor="#6b7280" />
        </linearGradient>
        <linearGradient
          id="sys-settings-ring"
          x1="32"
          y1="14"
          x2="32"
          y2="50"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#f9fafb" />
          <stop offset="100%" stopColor="#d1d5db" />
        </linearGradient>
      </defs>
      <rect x="4" y="4" width="56" height="56" rx="14" fill="url(#sys-settings-bg)" />
      <rect
        x="4.75"
        y="4.75"
        width="54.5"
        height="54.5"
        rx="13.25"
        stroke="#ffffff"
        strokeOpacity="0.45"
        strokeWidth="1.5"
      />
      <circle cx="32" cy="32" r="19" fill="#374151" fillOpacity="0.32" />
      <path
        d="M29.4 12.5h5.2l1.2 4.8a14.4 14.4 0 0 1 3.7 1.5l4.2-2.6 3.7 3.7-2.6 4.2a14.4 14.4 0 0 1 1.5 3.7l4.8 1.2v5.2l-4.8 1.2a14.4 14.4 0 0 1-1.5 3.7l2.6 4.2-3.7 3.7-4.2-2.6a14.4 14.4 0 0 1-3.7 1.5l-1.2 4.8h-5.2l-1.2-4.8a14.4 14.4 0 0 1-3.7-1.5l-4.2 2.6-3.7-3.7 2.6-4.2a14.4 14.4 0 0 1-1.5-3.7l-4.8-1.2v-5.2l4.8-1.2a14.4 14.4 0 0 1 1.5-3.7l-2.6-4.2 3.7-3.7 4.2 2.6a14.4 14.4 0 0 1 3.7-1.5l1.2-4.8Z"
        fill="url(#sys-settings-ring)"
        stroke="#4b5563"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <circle cx="32" cy="32" r="8.2" fill="#4b5563" stroke="#e5e7eb" strokeWidth="1.8" />
      <circle cx="32" cy="32" r="4" fill="#9ca3af" />
    </svg>
  ),
  "app-insider": (cls = "w-7 h-7") => (
    <TintedAppTileIcon
      sizeClass={cls}
      defaultClassName="bg-violet-500/15 text-violet-500"
      framedGradientClassName="bg-gradient-to-br from-[#a78bfa] via-[#7c3aed] to-[#4c1d95]"
      Icon={FlaskConical}
    />
  ),
  "app-sodver": originalAppIcon("app-sodver"),
  "app-screensight": (cls = "w-8 h-8") => <Fluent3DScreensightIcon className={cls} />,
  "app-task-manager": originalAppIcon("app-task-manager"),
  "app-console-direct": (cls = "w-8 h-8") => <MacOSDirectCommandIcon className={cls} />,
  "app-activity-monitor": (cls = "w-8 h-8") => (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`fluent-3d-app-icon fluent-3d-app-icon--full ${cls} shrink-0 drop-shadow-[0_2px_4px_rgba(0,0,0,0.28)]`}
      aria-label="Activity Monitor"
    >
      <defs>
        <linearGradient
          id="activity-mon-bg"
          x1="32"
          y1="4"
          x2="32"
          y2="60"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#2c2f36" />
          <stop offset="100%" stopColor="#14161a" />
        </linearGradient>
        <linearGradient
          id="activity-mon-pulse"
          x1="12"
          y1="32"
          x2="52"
          y2="32"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#34c759" />
          <stop offset="55%" stopColor="#30d158" />
          <stop offset="100%" stopColor="#64d2ff" />
        </linearGradient>
      </defs>
      <rect x="4" y="4" width="56" height="56" rx="14" fill="url(#activity-mon-bg)" />
      <rect
        x="4.75"
        y="4.75"
        width="54.5"
        height="54.5"
        rx="13.25"
        stroke="#ffffff"
        strokeOpacity="0.18"
        strokeWidth="1.5"
      />
      <g stroke="#ffffff" strokeOpacity="0.08" strokeWidth="1">
        <line x1="12" y1="22" x2="52" y2="22" />
        <line x1="12" y1="32" x2="52" y2="32" />
        <line x1="12" y1="42" x2="52" y2="42" />
        <line x1="22" y1="14" x2="22" y2="50" />
        <line x1="32" y1="14" x2="32" y2="50" />
        <line x1="42" y1="14" x2="42" y2="50" />
      </g>
      <path
        d="M11 34H20L24.5 22L30.5 44L36 18L41.5 36L45 31H53"
        stroke="url(#activity-mon-pulse)"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
  "app-add-widgets": (cls = "w-7 h-7") => (
    <TintedAppTileIcon
      sizeClass={cls}
      defaultClassName="bg-[#0078d4]/15 dark:bg-[#4cc2ff]/15 text-[#0078d4] dark:text-[#4cc2ff]"
      framedGradientClassName="bg-gradient-to-br from-[#2dd4bf] via-[#0284c7] to-[#1d4ed8]"
      iconSizeClassName="w-[62%] h-[62%]"
      Icon={LayoutGrid}
    />
  ),
};

export function getStartAppIdForRoute(route: string): string {
  const cleanRoute = (route || "/").split(/[?#]/)[0]?.toLowerCase() || "/";

  if (cleanRoute === "/" || cleanRoute === "/home" || cleanRoute === "/home-preview") {
    return "app-flower";
  }
  if (cleanRoute.startsWith("/live-tv") || cleanRoute.startsWith("/watch")) {
    return "app-watch";
  }
  if (cleanRoute.startsWith("/photos")) {
    return "app-photos";
  }
  if (cleanRoute.startsWith("/gallery")) {
    return "app-gallery";
  }
  if (
    cleanRoute.startsWith("/notes") ||
    cleanRoute.startsWith("/write") ||
    cleanRoute.startsWith("/present") ||
    cleanRoute.startsWith("/table")
  ) {
    return "app-notes";
  }
  if (cleanRoute.startsWith("/draws")) {
    return "app-draws";
  }
  if (
    cleanRoute.startsWith("/vlc") ||
    cleanRoute.startsWith("/screenbox") ||
    cleanRoute.startsWith("/screenbug")
  ) {
    return "app-screenbox";
  }
  if (cleanRoute.startsWith("/camera")) {
    return "app-camera";
  }
  if (cleanRoute.startsWith("/calculator")) {
    return "app-calculator";
  }
  if (cleanRoute.startsWith("/weather")) {
    return "app-weather";
  }
  if (cleanRoute.startsWith("/clock")) {
    return "app-clock";
  }
  if (cleanRoute.startsWith("/sound-memos")) {
    return "app-sound-memos";
  }
  if (cleanRoute.startsWith("/craftmine")) {
    return "app-craftmine";
  }
  if (cleanRoute.startsWith("/photopea")) {
    return "app-photopea";
  }
  if (cleanRoute.startsWith("/vtvgo")) {
    return "app-vtvgo";
  }
  if (cleanRoute.startsWith("/wikipedia")) {
    return "app-wikipedia";
  }
  if (
    cleanRoute.startsWith("/file-explorer") ||
    cleanRoute.startsWith("/flower") ||
    cleanRoute.startsWith("/searcher")
  ) {
    return "app-flower";
  }
  if (cleanRoute.startsWith("/notepad")) {
    return "app-notepad";
  }
  if (cleanRoute.startsWith("/html-writer")) {
    return "app-html-writer";
  }
  if (cleanRoute.startsWith("/channels")) {
    return "app-channels";
  }
  if (cleanRoute.startsWith("/favorites")) {
    return "app-favorites";
  }
  if (cleanRoute.startsWith("/winui-3") || cleanRoute.startsWith("/winui")) {
    return "app-winui3";
  }
  if (cleanRoute.startsWith("/search")) {
    return "app-search";
  }
  if (cleanRoute.startsWith("/feedback")) {
    return "app-feedback";
  }
  if (
    cleanRoute.startsWith("/system-settings") ||
    cleanRoute.startsWith("/system-preferences") ||
    cleanRoute.startsWith("/project-odion") ||
    cleanRoute.startsWith("/pc-settings") ||
    cleanRoute.startsWith("/settings")
  ) {
    return "app-system-settings";
  }
  if (cleanRoute.startsWith("/test")) {
    return "app-insider";
  }
  if (cleanRoute.startsWith("/sodver")) {
    return "app-sodver";
  }
  if (cleanRoute.startsWith("/screensight")) {
    return "app-screensight";
  }
  if (cleanRoute.startsWith("/task-manager") || cleanRoute.startsWith("/activity-monitor")) {
    return "app-activity-monitor";
  }
  if (
    cleanRoute.startsWith("/console-direct") ||
    cleanRoute.startsWith("/direct-command") ||
    cleanRoute.startsWith("/terminal") ||
    cleanRoute.startsWith("/cmd")
  ) {
    return "app-console-direct";
  }
  if (cleanRoute.startsWith("/add-widgets")) {
    return "app-add-widgets";
  }
  return "app-flower";
}

export const StartMenuRouteIcon: React.FC<{
  route: string;
  className?: string;
}> = ({ route, className = "w-6 h-6 shrink-0" }) => {
  const { settings } = useSettings();
  const appId = getStartAppIdForRoute(route);
  const renderer = START_APP_ICONS[appId];

  // Ensure wrapper-based 3D icons scale proportionally with className in default mode
  const scaledClass =
    !settings.updatedFluentIcons && !settings.framedIcons && appId === "app-craftmine"
      ? `${className} [&_img]:!w-[88%] [&_img]:!h-[88%] [&_svg]:!w-[88%] [&_svg]:!h-[88%]`
      : className;

  if (renderer) {
    return <>{renderer(scaledClass)}</>;
  }
  return <FluentHomeIcon className={className} />;
};
