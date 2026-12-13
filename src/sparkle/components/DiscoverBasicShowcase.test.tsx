import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SWRConfig } from "swr";
import { DiscoverBasicShowcase } from "./DiscoverBasicShowcase";

describe("DiscoverBasicShowcase", () => {
  it.each([
    ["basic-start-menu", "Begin menu preview"],
    ["basic-taskbar", "Dockbar & Aero Snap preview"],
    ["basic-search", "Search flyout preview"],
    ["basic-task-view", "Mission Controls & Virtual Desktops preview"],
    ["basic-control-center", "Control center preview"],
  ])("renders %s without runtime errors", (topicId, headingText) => {
    render(
      <SWRConfig value={{ provider: () => new Map(), isOnline: () => false }}>
        <DiscoverBasicShowcase topicId={topicId} />
      </SWRConfig>,
    );

    expect(screen.getByText(headingText)).toBeInTheDocument();
  });

  it("renders Start menu 'For you' suggestions grid without crashing", () => {
    render(
      <SWRConfig value={{ provider: () => new Map(), isOnline: () => false }}>
        <DiscoverBasicShowcase topicId="basic-start-menu" />
      </SWRConfig>,
    );

    fireEvent.click(screen.getByRole("tab", { name: "For you" }));
    expect(document.getElementById("start-concept-for-you")).toBeInTheDocument();
  });
});
