import { fireEvent, screen, within } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import api from "@/lib/api";
import { employees, fakeToken, renderApp } from "./utils";

function mockApi() {
  vi.spyOn(api, "get").mockImplementation(async (url: string) => ({
    data: url === "/employees" ? employees : { id: "1", name: "Admin Demo", email: "admin@demo.com", role: "admin", activity_logs: [] },
  }));
}

test("lists everyone and filters by search", async () => {
  localStorage.setItem("token", fakeToken("admin"));
  localStorage.setItem("people.view", "table");
  mockApi();
  renderApp("/people");

  expect(await screen.findByText("Jane Doe")).toBeInTheDocument();
  expect(screen.getByText("John Smith")).toBeInTheDocument();

  fireEvent.change(screen.getByRole("textbox", { name: /search people/i }), { target: { value: "finance" } });
  expect(await screen.findByText("Ana Lima")).toBeInTheDocument();
  expect(screen.queryByText("Jane Doe")).not.toBeInTheDocument();
});

test("filters arrive from the URL, e.g. from a dashboard click", async () => {
  localStorage.setItem("token", fakeToken("user"));
  mockApi();
  renderApp("/people?dept=Finance");
  expect(await screen.findByText("Ana Lima")).toBeInTheDocument();
  expect(screen.queryByText("John Smith")).not.toBeInTheDocument();
});

test("members don't see admin-only controls", async () => {
  localStorage.setItem("token", fakeToken("user", "joe@example.com"));
  mockApi();
  renderApp("/people");
  await screen.findByText("Jane Doe");
  expect(screen.queryByRole("button", { name: /add person/i })).not.toBeInTheDocument();
  expect(screen.queryByRole("checkbox", { name: /select all/i })).not.toBeInTheDocument();
});

test("opening a person shows their record", async () => {
  localStorage.setItem("token", fakeToken("admin"));
  mockApi();
  renderApp("/people?open=EMP0000012346");
  const dialog = await screen.findByRole("dialog");
  expect(within(dialog).getByRole("heading", { name: "John Smith" })).toBeInTheDocument();
  expect(within(dialog).getByText("EMP0000012346")).toBeInTheDocument();
});
