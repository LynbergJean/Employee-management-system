import { fireEvent, screen, waitFor } from "@testing-library/react";
import { AxiosError, AxiosHeaders } from "axios";
import { expect, test, vi } from "vitest";
import api from "@/lib/api";
import { employees, fakeToken, renderApp } from "./utils";

test("signed-out visitors land on the sign-in page", () => {
  renderApp("/people");
  expect(screen.getByRole("heading", { name: /welcome back/i })).toBeInTheDocument();
});

test("signing in stores the token and opens the app", async () => {
  const token = fakeToken("admin");
  const post = vi.spyOn(api, "post").mockResolvedValue({ data: { access_token: token, token_type: "bearer" } });
  vi.spyOn(api, "get").mockImplementation(async (url: string) => ({ data: url === "/employees" ? employees : { id: "1", name: "Admin Demo", email: "admin@demo.com", role: "admin", activity_logs: [] } }));

  renderApp("/login");
  fireEvent.change(screen.getByLabelText(/email/i), { target: { value: "admin@demo.com" } });
  fireEvent.change(screen.getByLabelText(/^password/i), { target: { value: "secret123" } });
  fireEvent.click(screen.getByRole("button", { name: /sign in/i }));

  await waitFor(() => expect(localStorage.getItem("token")).toBe(token));
  expect(post).toHaveBeenCalledWith("/auth/login", { email: "admin@demo.com", password: "secret123" });
  expect(await screen.findByText(/admin/i, { selector: "em" })).toBeInTheDocument();
});

test("a wrong password shows a clear message", async () => {
  const headers = new AxiosHeaders();
  vi.spyOn(api, "post").mockRejectedValue(
    new AxiosError("401", "ERR", { headers } as never, null, { status: 401, data: { detail: "Invalid email or password" }, headers: {}, statusText: "", config: { headers } } as never),
  );
  renderApp("/login");
  fireEvent.change(screen.getByLabelText(/email/i), { target: { value: "a@b.com" } });
  fireEvent.change(screen.getByLabelText(/^password/i), { target: { value: "nope" } });
  fireEvent.click(screen.getByRole("button", { name: /sign in/i }));
  expect(await screen.findByRole("alert")).toHaveTextContent(/don't match/i);
});

test("an expired token is discarded on load", () => {
  const b64 = (o: object) => btoa(JSON.stringify(o));
  localStorage.setItem("token", `${b64({})}.${b64({ sub: "x@y.com", role: "user", exp: 1 })}.s`);
  renderApp("/");
  expect(screen.getByRole("heading", { name: /welcome back/i })).toBeInTheDocument();
  expect(localStorage.getItem("token")).toBeNull();
});
