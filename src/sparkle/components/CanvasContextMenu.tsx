import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion } from "motion/react";
import { Download, Image as GalleryIcon } from "@/sparkle/components/FluentRegularIcons";
import {
  flyoutPanelClassName,
  flyoutPanelStyle,
  getContextMenuMotionProps,
} from "./FlyoutDropdown";
import { useSettings } from "../hooks/useSettings";
import { FluentRenameIcon, FluentDeleteIcon } from "./FluentIcons";

export type CanvasContextAction = "export" | "gallery" | "rename" | "delete";

interface CanvasContextMenuProps {
  x: number;
  y: number;
  onAction: (action: CanvasContextAction) => void;
  onClose: () => void;
}

const entries: Array<{
  action: CanvasContextAction;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  danger?: boolean;
}> = [
  { action: "export", label: "Export canvas", icon: Download },
  { action: "gallery", label: "Save to Gallery", icon: GalleryIcon },
  { action: "rename", label: "Rename", icon: FluentRenameIcon },
  { action: "delete", label: "Delete", icon: FluentDeleteIcon, danger: true },
];

export const CanvasContextMenu: React.FC<CanvasContextMenuProps> = ({
  x,
  y,
  onAction,
  onClose,
}) => {
  const { settings } = useSettings();
  const animateContextualMenus =
    !settings.reduceAllMotion && settings.animateContextualMenus !== false;
  const menuRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState({ left: x, top: y });

  useLayoutEffect(() => {
    const menu = menuRef.current;
    if (!menu) return;
    const width = menu.offsetWidth;
    const height = menu.offsetHeight;
    setPosition({
      left: Math.max(8, Math.min(x, window.innerWidth - width - 8)),
      top: Math.max(8, y > window.innerHeight - height - 8 ? y - height : y),
    });
    menu.querySelector<HTMLButtonElement>('[role="menuitem"]')?.focus({ preventScroll: true });
  }, [x, y]);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        onClose();
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };

    // Small delay ensures initiating right-click event lifecycle finishes before listening
    const timer = setTimeout(() => {
      document.addEventListener("mousedown", handleOutsideClick);
      document.addEventListener("contextmenu", handleOutsideClick);
    }, 40);

    document.addEventListener("keydown", handleKey);
    window.addEventListener("resize", onClose);

    return () => {
      clearTimeout(timer);
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("contextmenu", handleOutsideClick);
      document.removeEventListener("keydown", handleKey);
      window.removeEventListener("resize", onClose);
    };
  }, [onClose]);

  return createPortal(
    <div
      ref={menuRef}
      style={{
        position: "fixed",
        left: position.left,
        top: position.top,
        zIndex: 2147483647,
      }}
      className="fluent-context-menu-wrapper pointer-events-auto"
      onContextMenu={(event) => event.preventDefault()}
      onMouseDown={(event) => event.stopPropagation()}
    >
      <motion.div
        {...getContextMenuMotionProps(
          animateContextualMenus,
          typeof window !== "undefined" && y > window.innerHeight - 220 ? "up" : "down",
        )}
        role="menu"
        className={`w-[232px] ${flyoutPanelClassName} fluent-context-menu shadow-none`}
        style={flyoutPanelStyle}
      >
        {entries.map((entry) => {
          const Icon = entry.icon;
          return (
            <button
              key={entry.action}
              type="button"
              role="menuitem"
              onMouseDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onAction(entry.action);
              }}
              className={`group w-full h-[36px] px-3 rounded-[6px] flex items-center gap-3 text-[13px] font-medium text-left outline-none transition-none cursor-pointer hover:bg-[#2170CC] dark:hover:bg-[#2170CC] hover:text-white dark:hover:text-white focus-visible:bg-[#2170CC] focus-visible:text-white active:bg-[#1b5fb0] active:text-white ${entry.danger ? "text-[#c42b1c] dark:text-[#ff99a4]" : "text-[#111827] dark:text-white"}`}
            >
              <Icon
                className={`w-5 h-5 shrink-0 group-hover:text-white group-focus-visible:text-white ${entry.danger ? "text-[#c42b1c] dark:text-[#ff99a4]" : "text-black dark:text-white"}`}
              />
              <span className="truncate">{entry.label}</span>
            </button>
          );
        })}
      </motion.div>
    </div>,
    document.body,
  );
};
