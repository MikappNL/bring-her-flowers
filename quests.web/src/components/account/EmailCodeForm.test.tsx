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
            noCode="No code? Sign in instead."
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

    // The API answers the same whether a code went out, so the form says what to do when none comes.
    expect(
      await screen.findByText(
        "Check jess@example.com for a code. It can take a minute; look in the spam folder too. No code? Sign in instead.",
      ),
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
          <EmailCodeForm send={send} confirm={vi.fn()} submitLabel="Sign in" noCode="No code?" />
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

  it("takes a code from the authenticator app without mailing one", async () => {
    const send = vi.fn().mockResolvedValue(undefined);
    const confirm = vi.fn().mockResolvedValue(undefined);
    render(
      <QueryClientProvider client={new QueryClient()}>
        <LocaleContext value={{ locale: "en", setLocale: () => {} }}>
          <EmailCodeForm send={send} confirm={confirm} submitLabel="Sign in" noCode="No code?" appCode />
        </LocaleContext>
      </QueryClientProvider>,
    );

    await userEvent.type(screen.getByLabelText("Your e-mail address"), "jess@example.com");
    await userEvent.click(screen.getByRole("button", { name: "Use my authenticator app" }));
    expect(send).not.toHaveBeenCalled();

    await userEvent.type(screen.getByLabelText("Code from your authenticator app"), "654321");
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));
    expect(confirm).toHaveBeenCalledWith("jess@example.com", "654321");

    await userEvent.click(screen.getByRole("button", { name: "Mail me a code instead" }));
    expect(send).toHaveBeenCalledWith("jess@example.com");
    expect(await screen.findByLabelText("Code from the e-mail")).toBeInTheDocument();
  });
});
