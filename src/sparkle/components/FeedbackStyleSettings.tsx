import React, { useMemo, useState } from "react";
import { motion } from "motion/react";
import {
  Check,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Info,
} from "@/sparkle/components/FluentRegularIcons";
import { useSettings } from "../hooks/useSettings";

export interface FeedbackStyleRadioOption {
  value: string;
  label: string;
}

export interface FeedbackStyleCheckboxItem {
  id: string;
  label: string;
  checked: boolean;
  onChange: () => void;
}

export interface FeedbackStyleButtonAction {
  id: string;
  label: string;
  onClick: () => void;
}

export type FeedbackStyleSettingsSection =
  | {
      kind: "radio";
      id: string;
      title: string;
      description?: string;
      value: string;
      options: FeedbackStyleRadioOption[];
      onChange: (value: string) => void;
    }
  | {
      kind: "checkboxes";
      id: string;
      title: string;
      description?: string;
      items: FeedbackStyleCheckboxItem[];
    }
  | {
      kind: "actions";
      id: string;
      title: string;
      description?: string;
      actions: FeedbackStyleButtonAction[];
    };

export interface FeedbackStyleAboutAction {
  label: string;
  onClick: () => void;
}

interface FeedbackStyleSettingsProps {
  appName: string;
  versionLabel?: string;
  sections: FeedbackStyleSettingsSection[];
  aboutActions?: FeedbackStyleAboutAction[];
  className?: string;
  motionKey?: string;
}

const SLIDE_UP_EASE = [0.16, 1, 0.3, 1] as const;

export const FeedbackStyleSettings: React.FC<FeedbackStyleSettingsProps> = ({
  appName,
  versionLabel = "Version: 27.27004.0",
  sections,
  aboutActions = [],
  className = "max-w-[660px]",
  motionKey,
}) => {
  const { settings } = useSettings();
  const isDark = settings.theme === "dark";
  const reduceMotion = settings.reduceAllMotion || settings.animateControls === false;
  const [aboutExpanded, setAboutExpanded] = useState(false);

  const palette = useMemo(() => {
    if (isDark) {
      return {
        surface: "#2B2B2B",
        border: "rgba(255,255,255,0.08)",
        divider: "rgba(255,255,255,0.09)",
        text: "#FFFFFF",
        textMuted: "#9CA3AF",
        accent: "#4CC2FF",
        accentText: "#000000",
        buttonBg: "#333333",
        buttonBorder: "rgba(255,255,255,0.1)",
      };
    }
    return {
      surface: "#FFFFFF",
      border: "rgba(0,0,0,0.08)",
      divider: "rgba(0,0,0,0.09)",
      text: "#1A1A1A",
      textMuted: "#6B7280",
      accent: "#0067B8",
      accentText: "#FFFFFF",
      buttonBg: "#FFFFFF",
      buttonBorder: "rgba(0,0,0,0.14)",
    };
  }, [isDark]);

  return (
    <motion.div
      key={motionKey}
      initial={reduceMotion ? false : { opacity: 0, y: 52 }}
      animate={{ opacity: 1, y: 0 }}
      transition={reduceMotion ? { duration: 0 } : { duration: 0.34, ease: SLIDE_UP_EASE }}
      style={{ color: palette.text }}
      className={`${className} space-y-7 select-none`}
    >
      <h1
        style={{ color: palette.text }}
        className="text-[26px] sm:text-[28px] font-semibold tracking-tight"
      >
        Settings
      </h1>

      {sections.map((section, idx) => {
        const dividerStyle = idx > 0 ? { borderTop: `1px solid ${palette.divider}` } : undefined;
        const dividerClass = idx > 0 ? "pt-6" : "";

        if (section.kind === "radio") {
          return (
            <section key={section.id} style={dividerStyle} className={`${dividerClass} space-y-3`}>
              <div className="space-y-0.5">
                <h2 style={{ color: palette.text }} className="text-[16px] font-semibold">
                  {section.title}
                </h2>
                {section.description && (
                  <p style={{ color: palette.textMuted }} className="text-[12.5px]">
                    {section.description}
                  </p>
                )}
              </div>

              <div role="radiogroup" aria-label={section.title} className="space-y-2.5 pt-1">
                {section.options.map((opt) => {
                  const selected = section.value === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => section.onChange(opt.value)}
                      className="flex items-center gap-3 bg-transparent border-none p-0 cursor-pointer text-left"
                    >
                      <span
                        style={{
                          borderColor: selected ? palette.accent : palette.textMuted,
                          backgroundColor: selected ? palette.accent : "transparent",
                        }}
                        className="w-[18px] h-[18px] rounded-full border-[1.5px] flex items-center justify-center transition-colors shrink-0"
                      >
                        {selected && (
                          <span
                            style={{ backgroundColor: palette.accentText }}
                            className="w-[8px] h-[8px] rounded-full"
                          />
                        )}
                      </span>
                      <span style={{ color: palette.text }} className="text-[13.5px] font-normal">
                        {opt.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          );
        }

        if (section.kind === "checkboxes") {
          return (
            <section
              key={section.id}
              style={dividerStyle}
              className={`${dividerClass} space-y-3.5`}
            >
              <div className="space-y-0.5">
                <h2 style={{ color: palette.text }} className="text-[16px] font-semibold">
                  {section.title}
                </h2>
                {section.description && (
                  <p style={{ color: palette.textMuted }} className="text-[12.5px]">
                    {section.description}
                  </p>
                )}
              </div>

              <div className="space-y-3 pt-0.5">
                {section.items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    role="checkbox"
                    aria-checked={item.checked}
                    onClick={item.onChange}
                    className="flex items-start gap-2.5 bg-transparent border-none p-0 cursor-pointer text-left"
                  >
                    <span
                      data-checked={item.checked ? "true" : "false"}
                      style={{
                        backgroundColor: item.checked ? palette.accent : "transparent",
                        borderColor: item.checked ? palette.accent : palette.textMuted,
                        color: palette.accentText,
                      }}
                      className="feedback-checkbox-box mt-0.5 w-[18px] h-[18px] rounded-[4px] border-[1.5px] flex items-center justify-center shrink-0 transition-colors"
                    >
                      {item.checked && <Check className="w-3.5 h-3.5 stroke-[2.6]" />}
                    </span>
                    <span style={{ color: palette.text }} className="text-[13px] leading-snug">
                      {item.label}
                    </span>
                  </button>
                ))}
              </div>
            </section>
          );
        }

        return (
          <section key={section.id} style={dividerStyle} className={`${dividerClass} space-y-3`}>
            <h2 style={{ color: palette.text }} className="text-[15px] font-semibold">
              {section.title}
            </h2>
            {section.description && (
              <p style={{ color: palette.textMuted }} className="text-[12.5px]">
                {section.description}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              {section.actions.map((act) => (
                <button
                  key={act.id}
                  type="button"
                  onClick={act.onClick}
                  style={{
                    backgroundColor: palette.buttonBg,
                    border: `1px solid ${palette.buttonBorder}`,
                    color: palette.text,
                  }}
                  className="px-3.5 h-[30px] rounded-[5px] text-[12px] font-medium cursor-pointer"
                >
                  {act.label}
                </button>
              ))}
            </div>
          </section>
        );
      })}

      {/* About */}
      <section style={{ borderTop: `1px solid ${palette.divider}` }} className="pt-6 space-y-2.5">
        <h2 style={{ color: palette.text }} className="text-[16px] font-semibold">
          About
        </h2>

        <div
          style={{
            backgroundColor: palette.surface,
            border: `1px solid ${palette.border}`,
          }}
          className="rounded-[8px] overflow-hidden divide-y divide-black/[0.06] dark:divide-white/[0.07]"
        >
          <button
            type="button"
            onClick={() => setAboutExpanded((v) => !v)}
            style={{ color: palette.text }}
            className="w-full px-4 py-3.5 flex items-center justify-between gap-4 hover:bg-black/[0.03] dark:hover:bg-white/[0.04] cursor-pointer border-none bg-transparent text-left"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <Info className="w-4 h-4 shrink-0" />
              <div className="min-w-0">
                <div className="text-[13.5px] font-medium">{appName}</div>
                <div style={{ color: palette.textMuted }} className="text-[11.5px] tabular-nums">
                  {versionLabel}
                </div>
              </div>
            </div>
            {aboutExpanded ? (
              <ChevronUp className="w-4 h-4 shrink-0" />
            ) : (
              <ChevronDown className="w-4 h-4 shrink-0" />
            )}
          </button>

          {aboutExpanded &&
            aboutActions.map((row) => (
              <button
                key={row.label}
                type="button"
                onClick={row.onClick}
                style={{ color: palette.text }}
                className="w-full px-11 py-3 flex items-center justify-between text-[13px] hover:bg-black/[0.03] dark:hover:bg-white/[0.04] cursor-pointer border-none bg-transparent text-left"
              >
                <span>{row.label}</span>
                <ExternalLink className="w-3.5 h-3.5 opacity-60 shrink-0" />
              </button>
            ))}
        </div>
      </section>
    </motion.div>
  );
};
