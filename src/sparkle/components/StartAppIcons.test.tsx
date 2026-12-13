import React from "react";
import { describe, expect, it, afterEach } from "vitest";
import { render, cleanup } from "@testing-library/react";
import { START_APP_ICONS } from "./StartAppIcons";
import { updateGlobalSetting } from "../hooks/useSettings";

describe("UpdatedFluentIcons in START_APP_ICONS", () => {
  afterEach(() => {
    updateGlobalSetting("updatedFluentIcons", true);
    cleanup();
  });

  it("renders custom SVG icons across apps while keeping WinUI 3 PNG image when UpdatedFluentIcons is ON", () => {
    updateGlobalSetting("updatedFluentIcons", true);

    for (const [appId, renderIcon] of Object.entries(START_APP_ICONS)) {
      const { container } = render(<div>{renderIcon("w-8 h-8")}</div>);
      if (appId === "app-winui3") {
        expect(container.querySelector("img"), "Expected <img> for app-winui3").not.toBeNull();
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
});
