import React from "react";
import { describe, expect, it, afterEach } from "vitest";
import { render, cleanup } from "@testing-library/react";
import { START_APP_ICONS } from "./StartAppIcons";
import { updateGlobalSetting } from "../hooks/useSettings";

const RAW_ICON_APP_IDS = new Set([
  "app-watch",
  "app-calculator",
  "app-notes",
  "app-photos",
  "app-file-explorer",
  "app-notepad",
  "app-html-writer",
  "app-weather",
  "app-sound-memos",
  "app-feedback",
  "app-project-odion",
  "app-sodver",
  "app-task-manager",
]);

describe("UpdatedFluentIcons in START_APP_ICONS", () => {
  afterEach(() => {
    updateGlobalSetting("updatedFluentIcons", true);
    cleanup();
  });

  it("renders custom SVG icons across apps while keeping WinUI 3 PNG image when UpdatedFluentIcons is ON", () => {
    updateGlobalSetting("updatedFluentIcons", true);

    for (const [appId, renderIcon] of Object.entries(START_APP_ICONS)) {
      const { container } = render(<div>{renderIcon("w-8 h-8")}</div>);
      if (appId === "app-winui3" || RAW_ICON_APP_IDS.has(appId)) {
        expect(
          container.querySelector("img"),
          `Expected original <img> for ${appId}`,
        ).not.toBeNull();
      } else {
        expect(container.querySelector("img"), `Unexpected <img> for ${appId}`).toBeNull();
        expect(container.querySelector("svg"), `Expected <svg> for ${appId}`).not.toBeNull();
      }
      if (appId === "app-project-odion") {
        expect(
          container.querySelector("rect"),
          "Preferences icon should not have monitor rect",
        ).toBeNull();
      }
      cleanup();
    }
  });

  it("uses the corrected image assets for Flow Explorer, About Sodium, Feedback, and Calculator", () => {
    updateGlobalSetting("updatedFluentIcons", true);

    const expectedIcons = {
      "app-file-explorer":
        "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/image%284%29-E2LrP01Knw8ddfEARTW3gNXxEngsWv.png",
      "app-sodver":
        "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/image%283%29-zqxqhJP6fVpiTW92eRYEB6Qe7PxLwj.png",
      "app-feedback":
        "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/image%282%29-1Xp1HUCD966ZRR3weipiQMgFKN1o0u.png",
      "app-calculator":
        "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/image%281%29-1vaJHJi89NJEpgkdBxthUdCqI8Rtno.png",
    };

    for (const [appId, expectedSrc] of Object.entries(expectedIcons)) {
      const { container } = render(<div>{START_APP_ICONS[appId]("w-8 h-8")}</div>);
      expect(container.querySelector("img")?.getAttribute("src")).toBe(expectedSrc);
      cleanup();
    }
  });

  it("renders full-bleed macOS squircle icons for every START_APP_ICONS entry when FramedIcons is ON", () => {
    for (const updated of [true, false]) {
      updateGlobalSetting("updatedFluentIcons", updated);
      updateGlobalSetting("framedIcons", true);

      for (const [appId, renderIcon] of Object.entries(START_APP_ICONS)) {
        const { container } = render(<div>{renderIcon("w-8 h-8")}</div>);
        expect(
          container.querySelector(".fluent-3d-app-icon"),
          `Expected .fluent-3d-app-icon for ${appId} (updatedFluentIcons=${updated})`,
        ).not.toBeNull();
        if (appId === "app-winui3") {
          expect(
            container.querySelector("img.fluent-3d-app-icon--winui3"),
            "Expected WinUI3 <img> with framed modifier",
          ).not.toBeNull();
        } else if (RAW_ICON_APP_IDS.has(appId)) {
          expect(
            container.querySelector("img.fluent-3d-app-icon"),
            `Expected original unframed image for ${appId}`,
          ).not.toBeNull();
          expect(container.querySelector(".fluent-3d-app-icon--full")).toBeNull();
        } else {
          expect(
            container.querySelector(".fluent-3d-app-icon--full"),
            `Expected full-bleed macOS class for ${appId} (updatedFluentIcons=${updated})`,
          ).not.toBeNull();
          expect(
            container.querySelector("img"),
            `Unexpected <img> when framedIcons is ON for ${appId}`,
          ).toBeNull();
          expect(
            container.querySelector("svg"),
            `Expected <svg> when framedIcons is ON for ${appId}`,
          ).not.toBeNull();
        }
        if (appId === "app-project-odion") {
          expect(
            container.querySelector("rect"),
            "Framed Project Odion icon should not have <rect>",
          ).toBeNull();
        }
        cleanup();
      }
    }
    updateGlobalSetting("framedIcons", false);
  });
});
