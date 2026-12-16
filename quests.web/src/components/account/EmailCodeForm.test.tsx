import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";
import { LocaleContext } from "../../i18n/locale";
import { EmailCodeForm } from "./EmailCodeForm";

describe("EmailCodeForm", () => {
  it("asks for the address, then for the code that was mailed to it", async () => {
    const send = vi.fn().mockResolvedValue(undefined);
    const confirm = vi.fn().mockResolvedValue(undefined);
    render(
      <QueryClientProvider client={new QueryClient()}>
        <LocaleContext value={{ locale: "en", setLocale: () => {} }}>
          <EmailCodeForm
            send={send}
            confirm={confirm}
            submitLabel="Keep my account"
          />
        </LocaleContext>
      </QueryClientProvider>,
    );

    await userEvent.type(
      screen.getByLabelText("Your e-mail address"),
      "jess@example.com",
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Send me a code" }),
    );
    expect(send).toHaveBeenCalledWith("jess@example.com");

    expect(
      await screen.findByText(/We sent a code to jess@example.com/),
    ).toBeInTheDocument();
    await userEvent.type(
      screen.getByLabelText("Code from the e-mail"),
      "123456",
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Keep my account" }),
    );
    expect(confirm).toHaveBeenCalledWith("jess@example.com", "123456");
  });

  it("goes back to change the address", async () => {
    const send = vi.fn().mockResolvedValue(undefined);
    render(
      <QueryClientProvider client={new QueryClient()}>
        <LocaleContext value={{ locale: "en", setLocale: () => {} }}>
          <EmailCodeForm send={send} confirm={vi.fn()} submitLabel="Sign in" />
        </LocaleContext>
      </QueryClientProvider>,
    );

    await userEvent.type(
      screen.getByLabelText("Your e-mail address"),
      "jess@example.com",
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Send me a code" }),
    );
    await userEvent.click(
      await screen.findByRole("button", { name: "Use another address" }),
    );

    expect(screen.getByLabelText("Your e-mail address")).toHaveValue(
      "jess@example.com",
    );
  });
});
