import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ConfirmDialog } from "@/components/molecules/ConfirmDialog";

const onOpenChange = vi.fn();
const onConfirm = vi.fn();

function setup(open = true) {
  return render(
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Undo last win?"
      description="This removes your most recent win."
      confirmLabel="Undo win"
      onConfirm={onConfirm}
    />
  );
}

describe("ConfirmDialog", () => {
  beforeEach(() => vi.clearAllMocks());

  it("renders nothing when closed", () => {
    setup(false);
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });

  it("renders title, description and both buttons when open", () => {
    setup();
    expect(screen.getByRole("alertdialog", { name: "Undo last win?" })).toBeInTheDocument();
    expect(screen.getByText("This removes your most recent win.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Undo win" })).toBeInTheDocument();
  });

  it("confirm calls onConfirm then closes", () => {
    setup();
    fireEvent.click(screen.getByRole("button", { name: "Undo win" }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("cancel closes without confirming", () => {
    setup();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("escape closes without confirming", async () => {
    setup();
    await userEvent.keyboard("{Escape}");
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("renders the description with readable contrast", () => {
    setup();
    const description = screen.getByText("This removes your most recent win.");
    expect(description.className).toContain("text-gray-300");
    expect(description.className).not.toContain("text-muted");
  });

  it("lets the parent take over focus when the dialog closes", async () => {
    const onCloseAutoFocus = vi.fn((event: Event) => event.preventDefault());
    const { rerender } = render(
      <ConfirmDialog
        open
        onOpenChange={onOpenChange}
        title="Undo last win?"
        description="This removes your most recent win."
        confirmLabel="Undo win"
        onConfirm={onConfirm}
        onCloseAutoFocus={onCloseAutoFocus}
      />
    );
    rerender(
      <ConfirmDialog
        open={false}
        onOpenChange={onOpenChange}
        title="Undo last win?"
        description="This removes your most recent win."
        confirmLabel="Undo win"
        onConfirm={onConfirm}
        onCloseAutoFocus={onCloseAutoFocus}
      />
    );
    await waitFor(() => expect(onCloseAutoFocus).toHaveBeenCalledTimes(1));
  });

  it("focuses Cancel first", () => {
    setup();
    expect(screen.getByRole("button", { name: "Cancel" })).toHaveFocus();
  });
});
