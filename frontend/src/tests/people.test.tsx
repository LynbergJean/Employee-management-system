import { fireEvent, screen, within } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import api from "@/lib/api";
import { ALL, READ_ONLY, employees, fakeMe, fakeToken, renderApp } from "./utils";

function mockApi(permissions: string[] = ALL) {
  vi.spyOn(api, "get").mockImplementation(async (url: string) => ({
    data: url === "/employees" ? employees : fakeMe(permissions),
  }));
}

test("lists everyone and filters by search", async () => {
  localStorage.setItem("token", fakeToken());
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
  localStorage.setItem("token", fakeToken("joe@example.com"));
  mockApi(READ_ONLY);
  renderApp("/people?dept=Finance");
  expect(await screen.findByText("Ana Lima")).toBeInTheDocument();
  expect(screen.queryByText("John Smith")).not.toBeInTheDocument();
});

test("read-only members don't see add, edit or delete controls", async () => {
  localStorage.setItem("token", fakeToken("joe@example.com"));
  mockApi(READ_ONLY);
  renderApp("/people");
  await screen.findByText("Jane Doe");
  expect(screen.queryByRole("button", { name: /add person/i })).not.toBeInTheDocument();
  expect(screen.queryByRole("checkbox", { name: /select all/i })).not.toBeInTheDocument();
});

test("opening a person shows their record", async () => {
  localStorage.setItem("token", fakeToken());
  mockApi();
  renderApp("/people?open=EMP0000012346");
  const dialog = await screen.findByRole("dialog");
  expect(within(dialog).getByRole("heading", { name: "John Smith" })).toBeInTheDocument();
  expect(within(dialog).getByText("EMP0000012346")).toBeInTheDocument();
});

test("without the View permission, People explains how to get access", async () => {
  localStorage.setItem("token", fakeToken("joe@example.com"));
  const get = vi.spyOn(api, "get").mockImplementation(async (url: string) => ({ data: url === "/employees" ? employees : fakeMe([]) }));
  renderApp("/people");
  expect(await screen.findByRole("heading", { name: /no access to people yet/i })).toBeInTheDocument();
  expect(screen.queryByText("Jane Doe")).not.toBeInTheDocument();
  expect(get).not.toHaveBeenCalledWith("/employees");
});

test("edit-only members can edit but not delete", async () => {
  localStorage.setItem("token", fakeToken("joe@example.com"));
  mockApi(["employees:read", "employees:update"]);
  renderApp("/people?open=EMP0000012346");
  const dialog = await screen.findByRole("dialog");
  expect(within(dialog).getByRole("button", { name: /edit/i })).toBeInTheDocument();
  expect(within(dialog).queryByRole("button", { name: /delete/i })).not.toBeInTheDocument();
});
