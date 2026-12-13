import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion } from "motion/react";
import {
  flyoutPanelClassName,
  flyoutPanelStyle,
  getContextMenuMotionProps,
} from "./FlyoutDropdown";
import { useSettings } from "../hooks/useSettings";
import { FluentEditIcon, FluentDeleteIcon } from "./FluentIcons";
import { Channel } from "../types";

export type ChannelContextAction = "edit" | "remove";

interface WatchChannelContextMenuProps {
  x: number;
  y: number;
  channel: Channel;
  onAction: (action: ChannelContextAction) => void;
  onClose: () => void;
}

interface MenuEntry {
  action: ChannelContextAction;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  danger?: boolean;
}

const VIEWPORT_MARGIN = 8;

export const WatchChannelContextMenu: React.FC<WatchChannelContextMenuProps> = ({
  x,
  y,
  channel: _channel,
  onAction,
  onClose,
}) => {
  const { settings } = useSettings();
  const animateContextualMenus =
    !settings.reduceAllMotion && settings.animateContextualMenus !== false;
  const menuRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState({ left: x, top: y });

  const actions: MenuEntry[] = [
    { action: "edit", label: "Edit channel", icon: FluentEditIcon },
    { action: "remove", label: "Remove channel", icon: FluentDeleteIcon, danger: true },
  ];

  useLayoutEffect(() => {
    const el = menuRef.current;
    if (!el) return;
    const width = el.offsetWidth;
    const height = el.offsetHeight;
    const maxLeft = window.innerWidth - width - VIEWPORT_MARGIN;
    const maxTop = window.innerHeight - height - VIEWPORT_MARGIN;
    setPosition({
      left: Math.max(VIEWPORT_MARGIN, Math.min(x, maxLeft)),
      top: Math.max(VIEWPORT_MARGIN, y > maxTop ? y - height : y),
    });
    el.querySelector<HTMLButtonElement>('[role="menuitem"]')?.focus({ preventScroll: true });
  }, [x, y]);

  useEffect(() => {
    const handlePointer = (e: PointerEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) {
        onClose();
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        const buttons: HTMLButtonElement[] = Array.from(
          menuRef.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]') ?? [],
        );
        if (buttons.length === 0) return;
        const idx = buttons.indexOf(document.activeElement as HTMLButtonElement);
        const next =
          e.key === "ArrowDown"
            ? (idx + 1) % buttons.length
            : (idx - 1 + buttons.length) % buttons.length;
        buttons[next]?.focus();
      }
    };

    document.addEventListener("pointerdown", handlePointer, true);
    document.addEventListener("keydown", handleKey);
    window.addEventListener("resize", onClose);
    window.addEventListener("blur", onClose);
    return () => {
      document.removeEventListener("pointerdown", handlePointer, true);
      document.removeEventListener("keydown", handleKey);
      window.removeEventListener("resize", onClose);
      window.removeEventListener("blur", onClose);
    };
  }, [onClose]);

  const renderEntry = (entry: MenuEntry) => {
    const Icon = entry.icon;
    return (
      <button
        key={entry.action}
        type="button"
        role="menuitem"
        onClick={() => {
          onAction(entry.action);
          onClose();
        }}
        className={`group w-full h-[36px] px-3 rounded-[6px] flex items-center gap-3 text-[13px] font-medium text-left outline-none transition-none cursor-pointer hover:bg-[#2170CC] dark:hover:bg-[#2170CC] hover:text-white dark:hover:text-white focus-visible:bg-[#2170CC] focus-visible:text-white active:bg-[#1b5fb0] active:text-white ${
          entry.danger ? "text-[#c42b1c] dark:text-[#ff99a4]" : "text-[#111827] dark:text-white"
        }`}
      >
        <Icon
          className={`w-5 h-5 shrink-0 group-hover:text-white group-focus-visible:text-white ${
            entry.danger ? "text-[#c42b1c] dark:text-[#ff99a4]" : "text-black dark:text-white"
          }`}
        />
        <span className="truncate">{entry.label}</span>
      </button>
    );
  };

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
      onContextMenu={(e) => e.preventDefault()}
    >
      <motion.div
        {...getContextMenuMotionProps(
          animateContextualMenus,
          typeof window !== "undefined" && y > window.innerHeight - 180 ? "up" : "down",
        )}
        role="menu"
        className={`w-[232px] ${flyoutPanelClassName} fluent-context-menu shadow-none`}
        style={flyoutPanelStyle}
      >
        {actions.map(renderEntry)}

        <div role="separator" className="h-px bg-black/10 dark:bg-white/10 my-1 mx-1" />

        <div className="w-full h-[32px] px-3 flex items-center text-[12px] text-[#6B7280] dark:text-[#9CA3AF] select-none italic cursor-default opacity-60">
          More to come soon...
        </div>
      </motion.div>
    </div>,
    document.body,
  );
};
