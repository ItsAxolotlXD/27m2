// @ts-nocheck -- ported as-is from the original Sparkle project, which was not written for this strict TypeScript setup.
import React, { useEffect, useId, useRef, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Check, ChevronDown } from "@/sparkle/components/FluentRegularIcons";
import { useSettings } from "../hooks/useSettings";

export interface FlyoutDropdownOption<T extends string> {
  value: T;
  label: string;
  hint?: string;
}

interface FlyoutDropdownProps<T extends string> {
  value: T;
  options: FlyoutDropdownOption<T>[];
  onChange: (value: T) => void;
  ariaLabel: string;
  id?: string;
}

export const flyoutPanelClassName =
  "winui-flyout-surface bg-white/[0.68] dark:bg-[#222226]/[0.68] border border-black/10 dark:border-white/[0.12] rounded-[10px] p-1.5 space-y-0.5 text-[#111827] dark:text-white select-none";

export const flyoutPanelStyle: React.CSSProperties = {
  backdropFilter: "blur(40px) saturate(180%)",
  WebkitBackdropFilter: "blur(40px) saturate(180%)",
};

export const contextMenuMotionProps = {
  initial: {
    opacity: 1,
    y: "-100%",
    clipPath: "inset(100% 0% 0% 0% round 8px)",
  },
  animate: {
    opacity: 1,
    y: "0%",
    clipPath: "inset(0% 0% 0% 0% round 8px)",
    transition: { duration: 0.34, ease: [0.22, 1, 0.36, 1] as const },
  },
  exit: {
    opacity: 1,
    y: "-100%",
    clipPath: "inset(100% 0% 0% 0% round 8px)",
    transition: { duration: 0.26, ease: [0.4, 0, 0.2, 1] as const },
  },
};

export const contextMenuUpMotionProps = {
  initial: {
    opacity: 1,
    y: "100%",
    clipPath: "inset(0% 0% 100% 0% round 8px)",
  },
  animate: {
    opacity: 1,
    y: "0%",
    clipPath: "inset(0% 0% 0% 0% round 8px)",
    transition: { duration: 0.34, ease: [0.22, 1, 0.36, 1] as const },
  },
  exit: {
    opacity: 1,
    y: "100%",
    clipPath: "inset(0% 0% 100% 0% round 8px)",
    transition: { duration: 0.26, ease: [0.4, 0, 0.2, 1] as const },
  },
};

export const reducedContextMenuMotionProps = {
  initial: { opacity: 1 },
  animate: { opacity: 1 },
  exit: { opacity: 0, transition: { duration: 0 } },
};

export function getContextMenuMotionProps(enabled: boolean, direction: "down" | "up" = "down") {
  if (!enabled) return reducedContextMenuMotionProps;
  return direction === "up" ? contextMenuUpMotionProps : contextMenuMotionProps;
}

export function FlyoutDropdown<T extends string>({
  value,
  options,
  onChange,
  ariaLabel,
  id,
}: FlyoutDropdownProps<T>) {
  const { settings } = useSettings();
  const winuiDropdowns = settings.winUIDropdownMenus !== false;
  const animateContextualMenus =
    !settings.reduceAllMotion && settings.animateContextualMenus !== false;
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const listId = useId();
  const current = options.find((o) => o.value === value) ?? options[0];

  useEffect(() => {
    if (!isOpen) return;
    const handlePointer = (e: PointerEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) setIsOpen(false);
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    document.addEventListener("pointerdown", handlePointer);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("pointerdown", handlePointer);
      document.removeEventListener("keydown", handleKey);
    };
  }, [isOpen]);

  return (
    <div ref={containerRef} className="relative shrink-0" onClick={(e) => e.stopPropagation()}>
      <button
        id={id}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={listId}
        aria-label={ariaLabel}
        onClick={() => setIsOpen((v) => !v)}
        className="winui-select-trigger h-8 min-w-[132px] px-3 rounded-[5px] flex items-center justify-between gap-3 text-[13px] font-normal bg-white/75 dark:bg-white/[0.06] hover:bg-[#f9f9f9]/60 dark:hover:bg-white/[0.085] border-0 outline-none focus:outline-none focus-visible:outline-none text-[#1a1a1a] dark:text-white transition-colors cursor-pointer"
      >
        <span className="truncate leading-tight">{current?.label}</span>
        <ChevronDown
          strokeWidth={1.5}
          className={`winui-select-chevron w-3.5 h-3.5 opacity-80 transition-transform duration-150 ${isOpen ? "rotate-180" : ""}`}
        />
      </button>

      <AnimatePresence>
        {isOpen &&
          (winuiDropdowns ? (
            <div className="fluent-context-menu-wrapper absolute right-0 top-full mt-1.5 z-50 pointer-events-auto">
              <motion.ul
                id={listId}
                role="listbox"
                aria-label={ariaLabel}
                data-winui-dropdown-popup="true"
                {...getContextMenuMotionProps(animateContextualMenus, "down")}
                className={`w-[200px] ${flyoutPanelClassName} !rounded-[8px] !p-1`}
                style={flyoutPanelStyle}
              >
                {options.map((option) => {
                  const isActive = option.value === value;
                  return (
                    <li key={option.value}>
                      <button
                        type="button"
                        role="option"
                        aria-selected={isActive}
                        onClick={() => {
                          onChange(option.value);
                          setIsOpen(false);
                        }}
                        className={`relative w-full h-[34px] px-3 rounded-[5px] flex items-center justify-between gap-2 text-[13px] transition-none cursor-pointer text-left ${
                          isActive
                            ? "bg-black/[0.04] dark:bg-white/[0.07] hover:bg-black/[0.055] dark:hover:bg-white/[0.09] text-[#1a1a1a] dark:text-white"
                            : "hover:bg-black/[0.037] dark:hover:bg-white/[0.06] text-[#1a1a1a] dark:text-[#f3f3f3]"
                        }`}
                      >
                        {isActive && (
                          <span
                            aria-hidden="true"
                            className="winui-dropdown-indicator absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-4 rounded-full bg-[#005fb8] dark:bg-[#60cdff]"
                          />
                        )}
                        <span className="font-normal truncate flex-1">{option.label}</span>
                        {option.hint && (
                          <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
                            {option.hint}
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </motion.ul>
            </div>
          ) : (
            <motion.ul
              id={listId}
              role="listbox"
              aria-label={ariaLabel}
              initial={!animateContextualMenus ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={!animateContextualMenus ? { opacity: 0 } : { opacity: 0, y: 10 }}
              transition={
                !animateContextualMenus
                  ? { duration: 0 }
                  : { duration: 0.32, ease: [0.16, 1, 0.3, 1] }
              }
              className={`absolute right-0 top-full mt-1.5 z-50 w-[200px] ${flyoutPanelClassName}`}
              style={flyoutPanelStyle}
            >
              {options.map((option, idx) => {
                const isActive = option.value === value;
                return (
                  <motion.li
                    key={option.value}
                    initial={!animateContextualMenus ? false : { opacity: 0, y: 12 }}
                    animate={{
                      opacity: 1,
                      y: 0,
                      transition: !animateContextualMenus
                        ? { duration: 0 }
                        : {
                            duration: 0.28,
                            delay: Math.min(idx * 0.03, 0.22),
                            ease: [0.16, 1, 0.3, 1],
                          },
                    }}
                  >
                    <button
                      type="button"
                      role="option"
                      aria-selected={isActive}
                      onClick={() => {
                        onChange(option.value);
                        setIsOpen(false);
                      }}
                      className="w-full h-[36px] px-3 rounded-[6px] flex items-center gap-3 text-[13px] hover:bg-black/[0.05] dark:hover:bg-white/[0.08] active:bg-black/[0.08] dark:active:bg-white/[0.12] transition-none cursor-pointer text-left"
                    >
                      <span className="w-4 h-4 flex items-center justify-center shrink-0 text-[#0078d4] dark:text-[#4cc2ff]">
                        {isActive && <Check className="w-4 h-4" />}
                      </span>
                      <span className="font-medium truncate flex-1">{option.label}</span>
                      {option.hint && (
                        <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
                          {option.hint}
                        </span>
                      )}
                    </button>
                  </motion.li>
                );
              })}
            </motion.ul>
          ))}
      </AnimatePresence>
    </div>
  );
}
