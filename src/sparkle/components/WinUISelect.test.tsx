import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { updateGlobalSetting } from "../hooks/useSettings";
import { WinUISelect } from "./WinUISelect";
import { FlyoutDropdown } from "./FlyoutDropdown";

describe("WinUISelect", () => {
  afterEach(() => {
    act(() => {
      updateGlobalSetting("winUIDropdownMenus", true);
    });
  });

  it("renders WinUI 3 ComboBox popup with left accent indicator when WinUIDropdownMenus is ON", () => {
    act(() => {
      updateGlobalSetting("winUIDropdownMenus", true);
    });
    const handleChange = vi.fn();

    render(
      <WinUISelect aria-label="City" value="washington" onChange={handleChange}>
        <option value="chicago">Chicago</option>
        <option value="los-angeles">Los Angeles</option>
        <option value="houston">Houston</option>
        <option value="new-york">New York</option>
        <option value="washington">Washington</option>
      </WinUISelect>,
    );

    const trigger = screen.getByRole("combobox", { name: "City" });
    expect(trigger).toHaveClass("winui-select-trigger", "border-0", "outline-none");
    const chevron = trigger.querySelector(".winui-select-chevron");
    expect(chevron).toBeInTheDocument();
    expect(chevron).toHaveAttribute("data-fui-icon");
    expect(trigger).toHaveTextContent("Washington");
    expect(document.documentElement.classList.contains("winui-dropdown-menus")).toBe(true);

    fireEvent.click(trigger);

    const listbox = screen.getByRole("listbox", { name: "City" });
    expect(listbox).toHaveAttribute("data-winui-dropdown-popup", "true");
    expect(listbox.parentElement).toHaveClass("fluent-context-menu-wrapper");
    expect(listbox.parentElement).not.toHaveStyle({ overflow: "clip" });

    const selectedOption = screen.getByRole("option", { name: "Washington" });
    expect(selectedOption).toHaveAttribute("aria-selected", "true");
    expect(selectedOption.querySelector(".winui-dropdown-indicator")).toBeInTheDocument();

    const chicagoOption = screen.getByRole("option", { name: "Chicago" });
    expect(chicagoOption).toHaveAttribute("aria-selected", "false");
    expect(chicagoOption.querySelector(".winui-dropdown-indicator")).not.toBeInTheDocument();

    fireEvent.click(chicagoOption);
    expect(handleChange).toHaveBeenCalledTimes(1);
    expect(handleChange.mock.calls[0]?.[0]?.target?.value).toBe("chicago");
  });

  it("falls back to native select when WinUIDropdownMenus is OFF", () => {
    act(() => {
      updateGlobalSetting("winUIDropdownMenus", false);
    });

    render(
      <WinUISelect aria-label="City" value="washington" onChange={() => {}}>
        <option value="chicago">Chicago</option>
        <option value="washington">Washington</option>
      </WinUISelect>,
    );

    expect(document.documentElement.classList.contains("winui-dropdown-menus")).toBe(false);
    const selectEl = screen.getByRole("combobox", { name: "City" });
    expect(selectEl.tagName).toBe("SELECT");
  });
});

describe("FlyoutDropdown with WinUIDropdownMenus", () => {
  afterEach(() => {
    act(() => {
      updateGlobalSetting("winUIDropdownMenus", true);
    });
  });

  it("uses left accent indicator without checkmark when WinUIDropdownMenus is ON", () => {
    act(() => {
      updateGlobalSetting("winUIDropdownMenus", true);
    });
    const onChange = vi.fn();

    render(
      <FlyoutDropdown
        ariaLabel="Theme"
        value="dark"
        onChange={onChange}
        options={[
          { value: "light", label: "Light" },
          { value: "dark", label: "Dark" },
        ]}
      />,
    );

    const triggerBtn = screen.getByRole("button", { name: "Theme" });
    expect(triggerBtn).toHaveClass("winui-select-trigger", "border-0", "outline-none");
    const chevron = triggerBtn.querySelector(".winui-select-chevron");
    expect(chevron).toBeInTheDocument();
    expect(chevron).toHaveAttribute("data-fui-icon");
    fireEvent.click(triggerBtn);
    const listbox = screen.getByRole("listbox", { name: "Theme" });
    expect(listbox.parentElement).toHaveClass("fluent-context-menu-wrapper");
    expect(listbox.parentElement).not.toHaveStyle({ overflow: "clip" });
    const darkOption = screen.getByRole("option", { name: "Dark" });
    expect(darkOption.querySelector(".winui-dropdown-indicator")).toBeInTheDocument();
    expect(darkOption.querySelector("svg")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("option", { name: "Light" }));
    expect(onChange).toHaveBeenCalledWith("light");
  });
});
