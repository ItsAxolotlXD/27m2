import React from "react";
import { FlaskConical, Heart, LayoutGrid, Tv } from "@/sparkle/components/FluentRegularIcons";
import { useSettings } from "../hooks/useSettings";
import {
  Fluent3DCalculatorIcon,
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

export type StartAppIconRenderer = (sizeClass?: string) => React.ReactNode;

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
  "app-watch": (cls = "w-8 h-8") => <Fluent3DWatchPreviewIcon className={cls} />,
  "app-photos": (cls = "w-8 h-8") => <Fluent3DPhotosIcon className={cls} />,
  "app-gallery": appImageIcon(
    "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/image-TnqrgXOfnDg1aPlJr3i2qlHcw75dZC.png",
    "Photos (Legacy)",
    (cls) => <Fluent3DGalleryIcon className={cls} />,
  ),
  "app-notes": appImageIcon(
    "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/image-AthSjl2Q87IEHjfIyfr3mwB41ko0Pd.png",
    "Notes",
    (cls) => <Fluent3DNotesIcon className={cls} />,
  ),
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
  "app-calculator": (cls = "w-8 h-8") => <Fluent3DCalculatorIcon className={cls} />,
  "app-weather": (cls = "w-8 h-8") => <Fluent3DWeatherIcon className={cls} />,
  "app-clock": (cls = "w-8 h-8") => <Fluent3DClockIcon className={cls} />,
  "app-sound-memos": (cls = "w-8 h-8") => <Fluent3DSoundMemosIcon className={cls} />,
  "app-craftmine": (cls = "w-8 h-8") => <Fluent3DCraftmineIcon className={cls} />,
  "app-photopea": appImageIcon(
    "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/image-liT43Z2X1KHycJisfOT0yIzYRTUIZy.png",
    "Photopea",
    (cls) => <Fluent3DPhotopeaIcon className={cls} />,
  ),
  "app-file-explorer": (cls = "w-8 h-8") => <Fluent3DFileExplorerIcon className={cls} />,
  "app-notepad": (cls = "w-8 h-8") => <Fluent3DNotepadIcon className={cls} />,
  "app-html-writer": (cls = "w-8 h-8") => <Fluent3DHtmlWriterIcon className={cls} />,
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
  "app-feedback": (cls = "w-8 h-8") => <Fluent3DFeedbackIcon className={cls} />,
  "app-discord": (cls = "w-8 h-8") => <Fluent3DDiscordIcon className={cls} />,
  "app-project-odion": (cls = "w-8 h-8") => <Fluent3DProjectOdionIcon className={cls} />,
  "app-insider": (cls = "w-7 h-7") => (
    <TintedAppTileIcon
      sizeClass={cls}
      defaultClassName="bg-violet-500/15 text-violet-500"
      framedGradientClassName="bg-gradient-to-br from-[#a78bfa] via-[#7c3aed] to-[#4c1d95]"
      Icon={FlaskConical}
    />
  ),
  "app-sodver": (cls = "w-8 h-8") => <Fluent3DSodverIcon className={cls} />,
  "app-screensight": (cls = "w-8 h-8") => <Fluent3DScreensightIcon className={cls} />,
  "app-task-manager": (cls = "w-8 h-8") => <Fluent3DTaskManagerIcon className={cls} />,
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
    return "app-file-explorer";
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
  if (cleanRoute.startsWith("/file-explorer")) {
    return "app-file-explorer";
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
    cleanRoute.startsWith("/project-odion") ||
    cleanRoute.startsWith("/pc-settings") ||
    cleanRoute.startsWith("/settings")
  ) {
    return "app-project-odion";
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
  if (cleanRoute.startsWith("/task-manager")) {
    return "app-task-manager";
  }
  if (cleanRoute.startsWith("/add-widgets")) {
    return "app-add-widgets";
  }
  return "app-file-explorer";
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
