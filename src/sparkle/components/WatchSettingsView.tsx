import React from "react";
import { FeedbackStyleSettings } from "./FeedbackStyleSettings";
import { useSettings } from "../hooks/useSettings";
import {
  resetAppPreferenceSection,
  updateAppPreferenceSection,
  useAppPreferences,
} from "../services/appPreferences";
import { showAppToast } from "../utils/toast";

interface WatchSettingsViewProps {
  navigate?: (route: string) => void;
}

export const WatchSettingsView: React.FC<WatchSettingsViewProps> = ({ navigate }) => {
  const { settings, updateSetting } = useSettings();
  const prefs = useAppPreferences().watch;

  return (
    <FeedbackStyleSettings
      appName="Watch"
      versionLabel="Version: 27.27001.0"
      className="py-2 sm:py-3 max-w-[660px] mx-auto"
      sections={[
        {
          kind: "radio",
          id: "watch-aspect-ratio",
          title: "Stream aspect ratio",
          description: "Choose the default player aspect ratio for broadcast streams.",
          value: settings.streamAspectRatio,
          options: [
            { value: "16:9", label: "16:9 Widescreen" },
            { value: "4:3", label: "4:3 Classic" },
          ],
          onChange: (val) => updateSetting("streamAspectRatio", val as "16:9" | "4:3"),
        },
        {
          kind: "checkboxes",
          id: "watch-playback-guide",
          title: "Playback & guide options",
          items: [
            {
              id: "watch-category-tabs",
              label: "Show channel category filter bar below the player",
              checked: prefs.showCategoryTabs,
              onChange: () =>
                updateAppPreferenceSection("watch", (p) => ({
                  ...p,
                  showCategoryTabs: !p.showCategoryTabs,
                })),
            },
            {
              id: "watch-epg-button",
              label: "Show EPG schedule button",
              checked: prefs.showEpgSchedule,
              onChange: () =>
                updateAppPreferenceSection("watch", (p) => ({
                  ...p,
                  showEpgSchedule: !p.showEpgSchedule,
                })),
            },
            {
              id: "watch-channel-badges",
              label: "Show channel numbers & live badges",
              checked: prefs.showChannelBadges,
              onChange: () =>
                updateAppPreferenceSection("watch", (p) => ({
                  ...p,
                  showChannelBadges: !p.showChannelBadges,
                })),
            },
            {
              id: "watch-modern-layout",
              label: "Use updated Watch tab layout",
              checked: settings.newWatchTab,
              onChange: () => updateSetting("newWatchTab", !settings.newWatchTab),
            },
            {
              id: "watch-compact-grid",
              label: "Use compact channel grid (show more channels per row)",
              checked: prefs.compactGrid,
              onChange: () =>
                updateAppPreferenceSection("watch", (p) => ({
                  ...p,
                  compactGrid: !p.compactGrid,
                })),
            },
          ],
        },
        {
          kind: "actions",
          id: "watch-preferences-actions",
          title: "Preferences",
          description: "Restore Watch stream aspect ratio and guide options to defaults.",
          actions: [
            {
              id: "watch-reset-settings",
              label: "Reset settings",
              onClick: () => {
                resetAppPreferenceSection("watch");
                updateSetting("streamAspectRatio", "16:9");
                showAppToast("Watch settings restored to defaults", { appName: "Watch" });
              },
            },
          ],
        },
      ]}
      aboutActions={[
        {
          label: "Open Sodium Preferences",
          onClick: () => navigate?.("/project-odion"),
        },
        {
          label: "Give feedback",
          onClick: () => navigate?.("/feedback"),
        },
        {
          label: "Restore default Watch preferences",
          onClick: () => {
            resetAppPreferenceSection("watch");
            updateSetting("streamAspectRatio", "16:9");
            showAppToast("Watch settings restored to defaults", { appName: "Watch" });
          },
        },
      ]}
    />
  );
};
