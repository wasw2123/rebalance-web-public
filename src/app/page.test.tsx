import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import Home from "./page";

describe("Home Page (Landing)", () => {
  it("should render the landing page with service description and login link", () => {
    render(<Home />);
    
    const heading = screen.getByRole("heading", { name: /정확하고 이성적인 리밸런싱/i });
    expect(heading).toBeInTheDocument();

    const startLink = screen.getByRole("link", { name: /시작하기/i });
    expect(startLink).toBeInTheDocument();
    expect(startLink).toHaveAttribute("href", "/login");
  });
});
