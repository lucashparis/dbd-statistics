import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { KillerCard } from "@/components/organisms/KillerCard";
import type { KillerStats } from "@/types/killer";

vi.mock("next/image", () => ({
  default: ({ src, alt }: { src: string; alt: string }) => (
    <img src={src} alt={alt} />
  ),
}));

const killer: KillerStats = {
  id: 1,
  name: "Trapper",
  imageUrl: "https://example.com/trapper.png",
  wins: 6,
  losses: 4,
  total: 10,
  winRate: 60,
  createdAt: "2024-01-01T00:00:00.000Z",
  updatedAt: "2024-01-01T00:00:00.000Z",
};

const handlers = {
  onWin: vi.fn(),
  onLoss: vi.fn(),
  onUndoWin: vi.fn(),
  onUndoLoss: vi.fn(),
};

describe("KillerCard", () => {
  beforeEach(() => vi.clearAllMocks());

  it("renders the killer name", () => {
    render(<KillerCard killer={killer} {...handlers} />);
    expect(screen.getByText("Trapper")).toBeInTheDocument();
  });

  it("renders killer image with correct alt text", () => {
    render(<KillerCard killer={killer} {...handlers} />);
    expect(screen.getByRole("img", { name: "Trapper" })).toBeInTheDocument();
  });

  it("calls onWin with killer id when Win button is clicked", () => {
    render(<KillerCard killer={killer} {...handlers} />);
    fireEvent.click(screen.getByLabelText("Register win"));
    expect(handlers.onWin).toHaveBeenCalledWith(1);
  });

  it("calls onLoss with killer id when Loss button is clicked", () => {
    render(<KillerCard killer={killer} {...handlers} />);
    fireEvent.click(screen.getByLabelText("Register loss"));
    expect(handlers.onLoss).toHaveBeenCalledWith(1);
  });

  it("calls onKillerClick with killer when the image area is clicked", () => {
    const onKillerClick = vi.fn();
    render(
      <KillerCard killer={killer} {...handlers} onKillerClick={onKillerClick} />
    );
    fireEvent.click(screen.getByLabelText("View Trapper statistics"));
    expect(onKillerClick).toHaveBeenCalledWith(killer);
  });

  it("does not render a clickable area when onKillerClick is not provided", () => {
    render(<KillerCard killer={killer} {...handlers} />);
    expect(
      screen.queryByLabelText("View Trapper statistics")
    ).not.toBeInTheDocument();
  });

  it("exposes a visible focus ring on the clickable area", () => {
    render(
      <KillerCard killer={killer} {...handlers} onKillerClick={vi.fn()} />
    );
    const clickable = screen.getByLabelText("View Trapper statistics");
    expect(clickable).toHaveAttribute("tabindex", "0");
    expect(clickable.className).toContain("focus-visible:ring-blood");
  });

  it("activates onKillerClick from the keyboard", () => {
    const onKillerClick = vi.fn();
    render(
      <KillerCard killer={killer} {...handlers} onKillerClick={onKillerClick} />
    );
    fireEvent.keyDown(screen.getByLabelText("View Trapper statistics"), {
      key: "Enter",
    });
    expect(onKillerClick).toHaveBeenCalledWith(killer);
  });

  describe("undo confirmation", () => {
    it("opens a confirmation instead of undoing a win", () => {
      render(<KillerCard killer={killer} {...handlers} />);
      fireEvent.click(screen.getByLabelText("Undo win"));
      const dialog = screen.getByRole("alertdialog", { name: "Undo last win?" });
      expect(dialog).toHaveTextContent("most recent win logged with Trapper");
      expect(handlers.onUndoWin).not.toHaveBeenCalled();
    });

    it("undoes the win only after confirming", () => {
      render(<KillerCard killer={killer} {...handlers} />);
      fireEvent.click(screen.getByLabelText("Undo win"));
      const dialog = screen.getByRole("alertdialog");
      fireEvent.click(within(dialog).getByRole("button", { name: "Undo win" }));
      expect(handlers.onUndoWin).toHaveBeenCalledTimes(1);
      expect(handlers.onUndoWin).toHaveBeenCalledWith(1);
      expect(handlers.onUndoLoss).not.toHaveBeenCalled();
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    });

    it("opens a confirmation for a loss and confirms with onUndoLoss", () => {
      render(<KillerCard killer={killer} {...handlers} />);
      fireEvent.click(screen.getByLabelText("Undo loss"));
      const dialog = screen.getByRole("alertdialog", { name: "Undo last loss?" });
      expect(dialog).toHaveTextContent("most recent loss logged with Trapper");
      fireEvent.click(within(dialog).getByRole("button", { name: "Undo loss" }));
      expect(handlers.onUndoLoss).toHaveBeenCalledWith(1);
      expect(handlers.onUndoWin).not.toHaveBeenCalled();
    });

    it("cancel keeps the match", () => {
      render(<KillerCard killer={killer} {...handlers} />);
      fireEvent.click(screen.getByLabelText("Undo win"));
      fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
      expect(handlers.onUndoWin).not.toHaveBeenCalled();
      expect(handlers.onUndoLoss).not.toHaveBeenCalled();
    });

    it("escape keeps the match", async () => {
      render(<KillerCard killer={killer} {...handlers} />);
      fireEvent.click(screen.getByLabelText("Undo win"));
      await userEvent.keyboard("{Escape}");
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
      expect(handlers.onUndoWin).not.toHaveBeenCalled();
    });

    it("confirming twice fires the handler once", () => {
      render(<KillerCard killer={killer} {...handlers} />);
      fireEvent.click(screen.getByLabelText("Undo win"));
      const confirm = within(screen.getByRole("alertdialog")).getByRole("button", {
        name: "Undo win",
      });
      fireEvent.click(confirm);
      fireEvent.click(confirm);
      expect(handlers.onUndoWin).toHaveBeenCalledTimes(1);
    });

    it("does not open in a read-only season", () => {
      render(<KillerCard killer={killer} {...handlers} readOnly />);
      fireEvent.click(screen.getByLabelText("Undo win"));
      fireEvent.click(screen.getByLabelText("Undo loss"));
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
      expect(handlers.onUndoWin).not.toHaveBeenCalled();
      expect(handlers.onUndoLoss).not.toHaveBeenCalled();
    });

    it("disables Undo win when there are no wins", () => {
      render(<KillerCard killer={{ ...killer, wins: 0 }} {...handlers} />);
      const undoWin = screen.getByLabelText("Undo win");
      expect(undoWin).toBeDisabled();
      fireEvent.click(undoWin);
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
      expect(screen.getByLabelText("Undo loss")).toBeEnabled();
    });

    it("disables Undo loss when there are no losses", () => {
      render(<KillerCard killer={{ ...killer, losses: 0 }} {...handlers} />);
      const undoLoss = screen.getByLabelText("Undo loss");
      expect(undoLoss).toBeDisabled();
      fireEvent.click(undoLoss);
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
      expect(screen.getByLabelText("Undo win")).toBeEnabled();
    });

    it("does not promise that crew matches are protected from the undo", () => {
      render(<KillerCard killer={killer} {...handlers} />);
      fireEvent.click(screen.getByLabelText("Undo win"));
      expect(screen.getByRole("alertdialog")).not.toHaveTextContent(/crew/i);
    });

    it("returns focus to the undo button after cancelling", async () => {
      render(<KillerCard killer={killer} {...handlers} />);
      await userEvent.click(screen.getByLabelText("Undo win"));
      await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
      expect(screen.getByLabelText("Undo win")).toHaveFocus();
    });

    it("returns focus to the undo button after escape", async () => {
      render(<KillerCard killer={killer} {...handlers} />);
      await userEvent.click(screen.getByLabelText("Undo loss"));
      await userEvent.keyboard("{Escape}");
      expect(screen.getByLabelText("Undo loss")).toHaveFocus();
    });
  });
});
