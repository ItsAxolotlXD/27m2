import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence, usePresence } from "motion/react";
import { Check, ChevronRight } from "@/sparkle/components/FluentRegularIcons";
import {
  contextMenuMotionProps,
  contextMenuUpMotionProps,
  flyoutPanelClassName,
  flyoutPanelStyle,
} from "./FlyoutDropdown";
import { useSettings } from "../hooks/useSettings";

export interface WindowsContextMenuItem {
  id: string;
  label?: string;
  icon?: React.ReactNode;
  checked?: boolean;
  danger?: boolean;
  divider?: boolean;
  onSelect?: () => void;
  submenu?: WindowsContextMenuItem[];
}

interface WindowsContextMenuProps {
  x: number;
  y: number;
  ariaLabel: string;
  items: WindowsContextMenuItem[];
  onClose: () => void;
}

const MENU_MARGIN = 8;
const SUBMENU_WIDTH = 204;

export const WindowsContextMenu: React.FC<WindowsContextMenuProps> = ({
  x,
  y,
  ariaLabel,
  items,
  onClose,
}) => {
  const { settings } = useSettings();
  const menuRef = useRef<HTMLDivElement>(null);
  const submenuRef = useRef<HTMLDivElement>(null);
  const closeSubmenuTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reducedMotionProps = {
    initial: { opacity: 1 },
    animate: { opacity: 1 },
    exit: { opacity: 0, transition: { duration: 0 } },
  };
  const [activeSubmenu, setActiveSubmenu] = useState<{
    id: string;
    items: WindowsContextMenuItem[];
    anchorRect: { left: number; right: number; top: number; bottom: number };
    opensUpward: boolean;
  } | null>(null);
  const [submenuPos, setSubmenuPos] = useState<{ left: number; top: number }>({ left: 0, top: 0 });

  const [isPresent] = usePresence();
  const [opensUpward] = useState(() =>
    typeof window !== "undefined" ? y > window.innerHeight - 280 : false,
  );
  const [position, setPosition] = useState(() => {
    const vw = typeof window !== "undefined" ? window.innerWidth : 800;
    const vh = typeof window !== "undefined" ? window.innerHeight : 600;
    return {
      left: Math.max(MENU_MARGIN, Math.min(x, vw - 240)),
      top: Math.max(MENU_MARGIN, Math.min(y, vh - 260)),
    };
  });

  useLayoutEffect(() => {
    const el = menuRef.current;
    if (!el) return;
    const { width, height } = el.getBoundingClientRect();
    const safeWidth = width > 60 ? width : 228;
    const safeHeight = height > 40 ? height : 240;
    const vw = typeof window !== "undefined" ? window.innerWidth : 800;
    const vh = typeof window !== "undefined" ? window.innerHeight : 600;
    setPosition({
      left: Math.max(MENU_MARGIN, Math.min(x, vw - safeWidth - MENU_MARGIN)),
      top: Math.max(MENU_MARGIN, Math.min(y, vh - safeHeight - MENU_MARGIN)),
    });
    el.querySelector<HTMLButtonElement>('[role="menuitem"]')?.focus({ preventScroll: true });
  }, [x, y, items.length]);

  useLayoutEffect(() => {
    if (!activeSubmenu) return;
    const vw = typeof window !== "undefined" ? window.innerWidth : 800;
    const vh = typeof window !== "undefined" ? window.innerHeight : 600;
    const subRect = submenuRef.current?.getBoundingClientRect();
    const subW = subRect && subRect.width > 40 ? subRect.width : SUBMENU_WIDTH;
    const subH =
      subRect && subRect.height > 30 ? subRect.height : activeSubmenu.items.length * 36 + 16;

    const fitsRight = activeSubmenu.anchorRect.right + subW + MENU_MARGIN <= vw;
    const left = fitsRight
      ? activeSubmenu.anchorRect.right - 2
      : Math.max(MENU_MARGIN, activeSubmenu.anchorRect.left - subW + 2);
    const top = Math.max(
      MENU_MARGIN,
      Math.min(activeSubmenu.anchorRect.top - 4, vh - subH - MENU_MARGIN),
    );
    setSubmenuPos({ left, top });
  }, [activeSubmenu]);

  useEffect(() => {
    return () => {
      if (closeSubmenuTimerRef.current) clearTimeout(closeSubmenuTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!isPresent) {
      setActiveSubmenu(null);
      return;
    }
    const handlePointerDown = (e: MouseEvent | PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest?.("[data-windows-context-menu]")) return;
      onClose();
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (activeSubmenu) {
          setActiveSubmenu(null);
          return;
        }
        onClose();
        return;
      }
      if (e.key === "ArrowLeft" && activeSubmenu) {
        e.preventDefault();
        setActiveSubmenu(null);
        return;
      }
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        const scopeEl =
          activeSubmenu && submenuRef.current?.contains(document.activeElement)
            ? submenuRef.current
            : menuRef.current;
        const buttons: HTMLButtonElement[] = Array.from(
          scopeEl?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]') ?? [],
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

    const timer = setTimeout(() => {
      window.addEventListener("pointerdown", handlePointerDown);
    }, 40);

    window.addEventListener("keydown", handleKey);
    window.addEventListener("resize", onClose);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("keydown", handleKey);
      window.removeEventListener("resize", onClose);
    };
  }, [onClose, activeSubmenu, isPresent]);

  const cancelSubmenuClose = () => {
    if (closeSubmenuTimerRef.current) {
      clearTimeout(closeSubmenuTimerRef.current);
      closeSubmenuTimerRef.current = null;
    }
  };

  const scheduleSubmenuClose = () => {
    cancelSubmenuClose();
    closeSubmenuTimerRef.current = setTimeout(() => {
      setActiveSubmenu(null);
    }, 140);
  };

  const openSubmenuForItem = (item: WindowsContextMenuItem, targetEl: HTMLElement) => {
    cancelSubmenuClose();
    if (!item.submenu || item.submenu.length === 0) {
      setActiveSubmenu(null);
      return;
    }
    const rect = targetEl.getBoundingClientRect();
    const vw = typeof window !== "undefined" ? window.innerWidth : 800;
    const vh = typeof window !== "undefined" ? window.innerHeight : 600;
    const estH = item.submenu.length * 36 + 16;
    const fitsRight = rect.right + SUBMENU_WIDTH + MENU_MARGIN <= vw;
    const initialLeft = fitsRight
      ? rect.right - 2
      : Math.max(MENU_MARGIN, rect.left - SUBMENU_WIDTH + 2);
    const initialTop = Math.max(MENU_MARGIN, Math.min(rect.top - 4, vh - estH - MENU_MARGIN));
    const subOpensUpward = rect.top - 4 + estH > vh - MENU_MARGIN;
    setSubmenuPos({ left: initialLeft, top: initialTop });
    setActiveSubmenu({
      id: item.id,
      items: item.submenu,
      anchorRect: {
        left: rect.left,
        right: rect.right,
        top: rect.top,
        bottom: rect.bottom,
      },
      opensUpward: subOpensUpward,
    });
  };

  if (typeof document === "undefined") return null;

  return createPortal(
    <>
      <div
        ref={menuRef}
        data-windows-context-menu="true"
        style={{
          position: "fixed",
          left: position.left,
          top: position.top,
          zIndex: 2147483647,
        }}
        className={`fluent-context-menu-wrapper ${isPresent ? "pointer-events-auto" : "pointer-events-none"}`}
        onContextMenu={(e) => {
          e.preventDefault();
          e.stopPropagation();
        }}
        onMouseDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
      >
        <motion.div
          {...(settings.reduceAllMotion || settings.animateContextualMenus === false
            ? reducedMotionProps
            : opensUpward
              ? contextMenuUpMotionProps
              : contextMenuMotionProps)}
          role="menu"
          aria-label={ariaLabel}
          style={flyoutPanelStyle}
          className={`w-[228px] p-1.5 ${flyoutPanelClassName} fluent-context-menu shadow-none`}
        >
          <div className="w-full flex flex-col space-y-0.5">
            {items.map((item) =>
              item.divider ? (
                <div key={item.id} className="h-px bg-black/10 dark:bg-white/10 my-1 mx-1" />
              ) : (
                <button
                  key={item.id}
                  type="button"
                  role="menuitem"
                  data-winui-dropdown-item={item.checked ? "true" : undefined}
                  data-selected={item.checked ? "true" : undefined}
                  aria-haspopup={item.submenu ? "menu" : undefined}
                  aria-expanded={item.submenu ? activeSubmenu?.id === item.id : undefined}
                  onMouseEnter={(e) => {
                    if (item.submenu && item.submenu.length > 0) {
                      openSubmenuForItem(item, e.currentTarget);
                    } else {
                      scheduleSubmenuClose();
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "ArrowRight" && item.submenu && item.submenu.length > 0) {
                      e.preventDefault();
                      openSubmenuForItem(item, e.currentTarget);
                      setTimeout(() => {
                        submenuRef.current
                          ?.querySelector<HTMLButtonElement>('[role="menuitem"]')
                          ?.focus();
                      }, 20);
                    }
                  }}
                  onClick={(e) => {
                    if (item.submenu && item.submenu.length > 0) {
                      openSubmenuForItem(item, e.currentTarget);
                      return;
                    }
                    onClose();
                    item.onSelect?.();
                  }}
                  className={`group w-full h-[36px] px-3 rounded-[6px] flex items-center gap-3 text-[13px] font-medium text-left outline-none transition-none cursor-pointer hover:bg-[#2170CC] dark:hover:bg-[#2170CC] hover:text-white dark:hover:text-white focus-visible:bg-[#2170CC] dark:focus-visible:bg-[#2170CC] focus-visible:text-white dark:focus-visible:text-white active:bg-[#1b5fb0] active:text-white ${
                    activeSubmenu?.id === item.id ? "bg-[#2170CC] text-white" : ""
                  } ${item.danger ? "text-[#c42b1c] dark:text-[#ff99a4]" : ""}`}
                >
                  {item.icon && (
                    <span
                      className={`w-5 h-5 shrink-0 flex items-center justify-center [&_svg]:w-5 [&_svg]:h-5 group-hover:text-white group-focus-visible:text-white ${
                        activeSubmenu?.id === item.id
                          ? "text-white"
                          : item.danger
                            ? "text-[#c42b1c] dark:text-[#ff99a4]"
                            : "text-black dark:text-white"
                      }`}
                    >
                      {item.icon}
                    </span>
                  )}
                  <span className="truncate flex-1">{item.label}</span>
                  {item.checked && (
                    <Check className="w-4 h-4 shrink-0 text-[#005fb8] dark:text-[#4cc2ff] group-hover:text-white group-focus-visible:text-white winui-classic-check" />
                  )}
                  {item.submenu && item.submenu.length > 0 && (
                    <ChevronRight
                      className={`w-4 h-4 shrink-0 group-hover:text-white group-focus-visible:text-white ${
                        activeSubmenu?.id === item.id ? "text-white" : "text-black dark:text-white"
                      }`}
                    />
                  )}
                </button>
              ),
            )}
          </div>
        </motion.div>
      </div>

      <AnimatePresence>
        {activeSubmenu && (
          <div
            ref={submenuRef}
            key={`submenu-${activeSubmenu.id}`}
            data-windows-context-menu="true"
            onMouseEnter={cancelSubmenuClose}
            onMouseLeave={scheduleSubmenuClose}
            onContextMenu={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
            style={{
              position: "fixed",
              left: submenuPos.left,
              top: submenuPos.top,
              zIndex: 2147483647,
            }}
            className="fluent-context-menu-wrapper pointer-events-auto"
          >
            <motion.div
              {...(settings.reduceAllMotion || settings.animateContextualMenus === false
                ? reducedMotionProps
                : activeSubmenu.opensUpward
                  ? contextMenuUpMotionProps
                  : contextMenuMotionProps)}
              role="menu"
              aria-label={`${ariaLabel} submenu`}
              style={flyoutPanelStyle}
              className={`min-w-[216px] w-max max-w-[260px] p-1.5 ${flyoutPanelClassName} fluent-context-menu shadow-none`}
            >
              <div className="w-full flex flex-col space-y-0.5">
                {activeSubmenu.items.map((sub) =>
                  sub.divider ? (
                    <div key={sub.id} className="h-px bg-black/10 dark:bg-white/10 my-1 mx-1" />
                  ) : (
                    <button
                      key={sub.id}
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        onClose();
                        sub.onSelect?.();
                      }}
                      className={`group w-full h-[34px] px-3 rounded-[6px] flex items-center gap-2.5 text-[12.5px] font-medium text-left outline-none transition-none cursor-pointer hover:bg-[#2170CC] dark:hover:bg-[#2170CC] hover:text-white dark:hover:text-white focus-visible:bg-[#2170CC] dark:focus-visible:bg-[#2170CC] focus-visible:text-white dark:focus-visible:text-white active:bg-[#1b5fb0] active:text-white ${
                        sub.danger ? "text-[#c42b1c] dark:text-[#ff99a4]" : ""
                      }`}
                    >
                      {sub.icon && (
                        <span
                          className={`w-5 h-5 shrink-0 flex items-center justify-center [&_svg]:w-5 [&_svg]:h-5 group-hover:text-white group-focus-visible:text-white ${
                            sub.danger
                              ? "text-[#c42b1c] dark:text-[#ff99a4]"
                              : "text-black dark:text-white"
                          }`}
                        >
                          {sub.icon}
                        </span>
                      )}
                      <span className="truncate flex-1">{sub.label}</span>
                      {sub.checked && (
                        <Check className="w-4 h-4 shrink-0 text-[#005fb8] dark:text-[#4cc2ff] group-hover:text-white group-focus-visible:text-white winui-classic-check" />
                      )}
                    </button>
                  ),
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>,
    document.body,
  );
};
