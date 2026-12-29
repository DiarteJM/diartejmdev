import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import HomePage from "./page";

afterEach(cleanup);

describe("home page", () => {
  it("tells a visitor whose site this is and what they do", () => {
    render(<HomePage />);

    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(
      screen.getByRole("heading", { level: 1, name: "DiarteJM" }),
    ).toBeDefined();
    expect(
      screen.getByText("I build AI-enabled software and make it trustworthy."),
    ).toBeDefined();
  });

  it("links to the GitHub profile", () => {
    render(<HomePage />);

    const link = screen.getByRole("link", { name: /github/i });
    expect(link.getAttribute("href")).toBe("https://github.com/DiarteJM");
  });
});
