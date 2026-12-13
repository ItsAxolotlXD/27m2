import React, {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown } from "@/sparkle/components/FluentRegularIcons";
import { useSettings } from "../hooks/useSettings";
import { contextMenuMotionProps, contextMenuUpMotionProps } from "./FlyoutDropdown";

export interface WinUISelectOption {
  value: string;
  label: string;
  disabled?: boolean | undefined;
}

export interface WinUISelectProps {
  value?: string | number | readonly string[] | undefined;
  defaultValue?: string | number | readonly string[] | undefined;
  onChange?: ((event: React.ChangeEvent<HTMLSelectElement>) => void) | undefined;
  children?: React.ReactNode | undefined;
  options?: WinUISelectOption[] | undefined;
  className?: string | undefined;
  style?: React.CSSProperties | undefined;
  id?: string | undefined;
  name?: string | undefined;
  disabled?: boolean | undefined;
  "aria-label"?: string | undefined;
  "aria-labelledby"?: string | undefined;
  title?: string | undefined;
  popupMinWidth?: number | undefined;
}

function extractNodeText(node: React.ReactNode): string {
  if (node === null || node === undefined || typeof node === "boolean") {
    return "";
  }
  if (typeof node === "string" || typeof node === "number") {
    return String(node);
  }
  if (Array.isArray(node)) {
    return node.map(extractNodeText).join("");
  }
  if (React.isValidElement(node)) {
    const props = node.props as Record<string, unknown>;
    return extractNodeText(props["children"] as React.ReactNode);
  }
  return "";
}

function parseOptionsFromChildren(children: React.ReactNode): WinUISelectOption[] {
  const result: WinUISelectOption[] = [];

  const visit = (nodes: React.ReactNode) => {
    React.Children.forEach(nodes, (child) => {
      if (!React.isValidElement(child)) {
        return;
      }
      const props = child.props as Record<string, unknown>;
      if (child.type === "option") {
        const label = extractNodeText(props["children"] as React.ReactNode).trim();
        const rawValue = props["value"];
        const value = rawValue !== undefined ? String(rawValue) : label;
        const disabled = Boolean(props["disabled"]);
        result.push({ value, label: label || value, disabled });
        return;
      }
      if (props["children"] !== undefined) {
        visit(props["children"] as React.ReactNode);
      }
    });
  };

  visit(children);
  return result;
}

export const WinUISelect: React.FC<WinUISelectProps> = ({
  value,
  defaultValue,
  onChange,
  children,
  options: explicitOptions,
  className = "",
  style,
  id,
  name,
  disabled = false,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  title,
  popupMinWidth,
}) => {
  const { settings } = useSettings();
  const useWinUI = settings.winUIDropdownMenus !== false;

  const parsedOptions = useMemo(() => {
    if (explicitOptions && explicitOptions.length > 0) {
      return explicitOptions;
    }
    return parseOptionsFromChildren(children);
  }, [explicitOptions, children]);

  const initialUncontrolled =
    defaultValue !== undefined ? String(defaultValue) : (parsedOptions[0]?.value ?? "");
  const [internalValue, setInternalValue] = useState<string>(initialUncontrolled);

  const selectedValue =
    value !== undefined
      ? Array.isArray(value)
        ? String(value[0] ?? "")
        : String(value)
      : internalValue;

  const selectedOption =
    parsedOptions.find((opt) => opt.value === selectedValue) ?? parsedOptions[0];

  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState<number>(0);
  const [popupPos, setPopupPos] = useState<{
    left: number;
    top: number;
    bottom: number;
    width: number;
    opensUpward: boolean;
    maxHeight: number;
  }>({
    left: 0,
    top: 0,
    bottom: 0,
    width: 160,
    opensUpward: false,
    maxHeight: 280,
  });

  const triggerRef = useRef<HTMLButtonElement>(null);
  const popupRef = useRef<HTMLUListElement>(null);
  const listboxId = useId();

  const updatePopupPosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger || typeof window === "undefined") return;
    const rect = trigger.getBoundingClientRect();
    const minWidth = popupMinWidth ?? Math.max(rect.width, 148);
    const maxWidth = Math.min(360, window.innerWidth - 16);
    const width = Math.min(Math.max(rect.width, minWidth), maxWidth);
    const estimatedHeight = Math.min(parsedOptions.length * 36 + 12, 280);
    const spaceBelow = window.innerHeight - rect.bottom - 8;
    const spaceAbove = rect.top - 8;
    const opensUpward = spaceBelow < estimatedHeight && spaceAbove > spaceBelow;
    const maxHeight = Math.max(120, Math.min(280, opensUpward ? spaceAbove : spaceBelow));
    const top = opensUpward
      ? Math.max(8, rect.top - Math.min(estimatedHeight, maxHeight) - 4)
      : rect.bottom + 4;
    const bottom = Math.max(8, window.innerHeight - rect.top + 4);
    const left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8));

    setPopupPos({ left, top, bottom, width, opensUpward, maxHeight });
  }, [parsedOptions.length, popupMinWidth]);

  useLayoutEffect(() => {
    if (!isOpen) return;
    updatePopupPosition();
  }, [isOpen, updatePopupPosition]);

  useEffect(() => {
    if (!isOpen) return;
    const selectedIdx = parsedOptions.findIndex((o) => o.value === selectedValue);
    setHighlightedIndex(selectedIdx >= 0 ? selectedIdx : 0);

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (triggerRef.current?.contains(target) || popupRef.current?.contains(target)) {
        return;
      }
      setIsOpen(false);
    };

    const handleResizeOrScroll = (event: Event) => {
      if (event.type === "scroll" && popupRef.current?.contains(event.target as Node | null)) {
        return;
      }
      updatePopupPosition();
    };

    document.addEventListener("pointerdown", handlePointerDown, true);
    window.addEventListener("resize", handleResizeOrScroll);
    window.addEventListener("scroll", handleResizeOrScroll, true);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown, true);
      window.removeEventListener("resize", handleResizeOrScroll);
      window.removeEventListener("scroll", handleResizeOrScroll, true);
    };
  }, [isOpen, selectedValue, parsedOptions, updatePopupPosition]);

  const commitValue = (nextVal: string) => {
    if (value === undefined) {
      setInternalValue(nextVal);
    }
    if (onChange) {
      const syntheticEvent = {
        target: { value: nextVal, name: name ?? "" },
        currentTarget: { value: nextVal, name: name ?? "" },
      } as unknown as React.ChangeEvent<HTMLSelectElement>;
      onChange(syntheticEvent);
    }
    setIsOpen(false);
    triggerRef.current?.focus();
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement | HTMLUListElement>) => {
    if (disabled) return;
    if (event.key === "Escape") {
      if (isOpen) {
        event.preventDefault();
        event.stopPropagation();
        setIsOpen(false);
        triggerRef.current?.focus();
      }
      return;
    }
    if (event.key === "Tab") {
      setIsOpen(false);
      return;
    }
    if (!isOpen) {
      if (
        event.key === "ArrowDown" ||
        event.key === "ArrowUp" ||
        event.key === "Enter" ||
        event.key === " "
      ) {
        event.preventDefault();
        setIsOpen(true);
      }
      return;
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setHighlightedIndex((prev) => {
        for (let i = 1; i <= parsedOptions.length; i++) {
          const idx = (prev + i) % parsedOptions.length;
          if (!parsedOptions[idx]?.disabled) return idx;
        }
        return prev;
      });
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      setHighlightedIndex((prev) => {
        for (let i = 1; i <= parsedOptions.length; i++) {
          const idx = (prev - i + parsedOptions.length) % parsedOptions.length;
          if (!parsedOptions[idx]?.disabled) return idx;
        }
        return prev;
      });
      return;
    }
    if (event.key === "Home") {
      event.preventDefault();
      const firstIdx = parsedOptions.findIndex((o) => !o.disabled);
      if (firstIdx >= 0) setHighlightedIndex(firstIdx);
      return;
    }
    if (event.key === "End") {
      event.preventDefault();
      for (let i = parsedOptions.length - 1; i >= 0; i--) {
        if (!parsedOptions[i]?.disabled) {
          setHighlightedIndex(i);
          break;
        }
      }
      return;
    }
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      const opt = parsedOptions[highlightedIndex];
      if (opt && !opt.disabled) {
        commitValue(opt.value);
      }
    }
  };

  if (!useWinUI) {
    return (
      <select
        id={id}
        name={name}
        value={value}
        defaultValue={defaultValue}
        onChange={onChange}
        disabled={disabled}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        title={title}
        style={style}
        className={className}
      >
        {children ??
          parsedOptions.map((opt) => (
            <option key={opt.value} value={opt.value} disabled={opt.disabled}>
              {opt.label}
            </option>
          ))}
      </select>
    );
  }

  return (
    <>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={listboxId}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        title={title}
        disabled={disabled}
        onClick={(e) => {
          e.stopPropagation();
          if (!disabled) setIsOpen((v) => !v);
        }}
        onKeyDown={handleKeyDown}
        style={style}
        className={`winui-select-trigger inline-flex items-center justify-between gap-3 min-h-[32px] px-3 rounded-[5px] text-[13px] font-normal text-left select-none transition-colors cursor-pointer bg-white/75 dark:bg-white/[0.06] hover:bg-[#f9f9f9]/60 dark:hover:bg-white/[0.085] border-0 outline-none focus:outline-none focus-visible:outline-none text-[#1a1a1a] dark:text-white disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
      >
        <span className="truncate flex-1 leading-tight">{selectedOption?.label ?? ""}</span>
        <ChevronDown
          strokeWidth={1.5}
          className={`winui-select-chevron w-3.5 h-3.5 shrink-0 opacity-80 transition-transform duration-150 ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      </button>

      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {isOpen && (
              <div
                style={{
                  position: "fixed",
                  left: popupPos.left,
                  ...(popupPos.opensUpward ? { bottom: popupPos.bottom } : { top: popupPos.top }),
                  zIndex: 2147483647,
                }}
                className="fluent-context-menu-wrapper pointer-events-auto"
              >
                <motion.ul
                  ref={popupRef}
                  id={listboxId}
                  role="listbox"
                  aria-label={ariaLabel ?? "Options"}
                  data-winui-dropdown-popup="true"
                  tabIndex={-1}
                  onKeyDown={handleKeyDown}
                  onMouseDown={(e) => e.stopPropagation()}
                  onClick={(e) => e.stopPropagation()}
                  {...(settings.reduceAllMotion || settings.animateContextualMenus === false
                    ? {
                        initial: { opacity: 1 },
                        animate: { opacity: 1 },
                        exit: { opacity: 0, transition: { duration: 0 } },
                      }
                    : popupPos.opensUpward
                      ? contextMenuUpMotionProps
                      : contextMenuMotionProps)}
                  style={{
                    minWidth: popupPos.width,
                    maxWidth: 360,
                    maxHeight: popupPos.maxHeight,
                    backdropFilter: "blur(40px) saturate(180%)",
                    WebkitBackdropFilter: "blur(40px) saturate(180%)",
                  }}
                  className="winui-flyout-surface overflow-y-auto rounded-[8px] p-1 space-y-0.5 bg-[#fcfcfc]/[0.68] dark:bg-[#222226]/[0.68] border border-black/[0.08] dark:border-white/[0.12] text-[#1a1a1a] dark:text-[#f3f3f3] shadow-[0_8px_16px_rgba(0,0,0,0.14),0_0_1px_rgba(0,0,0,0.08)] dark:shadow-[0_10px_24px_rgba(0,0,0,0.45),0_0_1px_rgba(255,255,255,0.08)] outline-none select-none"
                >
                  {parsedOptions.map((opt, idx) => {
                    const isSelected = opt.value === selectedValue;
                    const isHighlighted = idx === highlightedIndex;
                    return (
                      <li key={`${opt.value}-${idx}`} role="presentation">
                        <button
                          type="button"
                          role="option"
                          aria-selected={isSelected}
                          disabled={opt.disabled}
                          onMouseEnter={() => setHighlightedIndex(idx)}
                          onClick={() => {
                            if (!opt.disabled) commitValue(opt.value);
                          }}
                          className={`relative w-full min-h-[34px] px-3 py-1.5 rounded-[5px] flex items-center text-left text-[13px] transition-none cursor-pointer disabled:opacity-45 disabled:cursor-default ${
                            isSelected
                              ? "bg-black/[0.04] dark:bg-white/[0.07] hover:bg-black/[0.055] dark:hover:bg-white/[0.09] text-[#1a1a1a] dark:text-white"
                              : isHighlighted
                                ? "bg-black/[0.037] dark:bg-white/[0.06] text-[#1a1a1a] dark:text-white"
                                : "hover:bg-black/[0.037] dark:hover:bg-white/[0.06] text-[#1a1a1a] dark:text-[#f3f3f3]"
                          }`}
                        >
                          {isSelected && (
                            <span
                              aria-hidden="true"
                              className="winui-dropdown-indicator absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-4 rounded-full bg-[#005fb8] dark:bg-[#60cdff]"
                            />
                          )}
                          <span className="truncate">{opt.label}</span>
                        </button>
                      </li>
                    );
                  })}
                </motion.ul>
              </div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </>
  );
};
