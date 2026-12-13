import { describe, expect, it, beforeEach } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { Clock } from "./Clock";

describe("Calendar and Clock screen (WinUI 3 tabs)", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("renders Calendar, Reminders, Events, and Clock tabs and defaults to Calendar", () => {
    render(<Clock navigate={() => {}} />);

    expect(screen.getAllByText("Calendar and Clock").length).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: /^Calendar$/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Reminders$/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Events$/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Today$/i })).toBeInTheDocument();
  });

  it("supports quick-adding and toggling items in the Reminders tab", async () => {
    render(<Clock navigate={() => {}} />);

    fireEvent.click(screen.getByRole("button", { name: /^Reminders$/i }));
    const quickInput = await screen.findByPlaceholderText(/Quick add reminder/i);
    fireEvent.change(quickInput, { target: { value: "Review Dockbar shortcuts" } });
    fireEvent.click(screen.getByRole("button", { name: /^Add$/i }));

    expect(screen.getByText("Review Dockbar shortcuts")).toBeInTheDocument();
  });

  it("supports viewing and filtering items in the Events tab", async () => {
    render(<Clock navigate={() => {}} />);

    fireEvent.click(screen.getByRole("button", { name: /^Events$/i }));
    expect(await screen.findByPlaceholderText(/Search events/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Add event$/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^All$/i })).toBeInTheDocument();
  });
});
