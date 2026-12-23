import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import type { Session } from "next-auth";
import { auth } from "@/auth";
import LoginPage from "./page";

vi.mock("@/auth", () => ({ auth: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("./LoginForm", () => ({ LoginForm: () => <form aria-label="Sign in" /> }));

describe("LoginPage", () => {
  it("underlines the sign-up link so it is not distinguished by colour alone", async () => {
    vi.mocked(auth as unknown as () => Promise<Session | null>).mockResolvedValue(null);
    render(await LoginPage());

    const link = screen.getByRole("link", { name: "Sign up" });
    expect(link).toHaveAttribute("href", "/signup");
    expect(link.className).toContain("underline");
    expect(link.className).toContain("text-blood-light");
  });
});
