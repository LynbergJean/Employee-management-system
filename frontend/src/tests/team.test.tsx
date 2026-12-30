import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import api from "@/lib/api";
import { ALL, READ_ONLY, employees, fakeMe, fakeToken, renderApp } from "./utils";

const members = [
  { name: "Admin Demo", email: "admin@demo.com", permissions: ALL, is_owner: true, createdAt: "2026-12-01T10:00:00" },
  { name: "Sam Lee", email: "sam@demo.com", permissions: READ_ONLY, is_owner: false, createdAt: "2026-12-02T10:00:00" },
];

function mockApi(permissions: string[] = ALL) {
  return vi.spyOn(api, "get").mockImplementation(async (url: string) => ({
    data: url === "/employees" ? employees : url === "/users" ? members : fakeMe(permissions),
  }));
}

test("owners see the Team page and every login's permissions", async () => {
  localStorage.setItem("token", fakeToken());
  mockApi();
  renderApp("/team");
  expect(await screen.findByText("sam@demo.com")).toBeInTheDocument();
  expect(screen.getByRole("checkbox", { name: "View for Sam Lee" })).toBeChecked();
  expect(screen.getByRole("checkbox", { name: "Delete for Sam Lee" })).not.toBeChecked();
  // Your own row, and the owner's, can't be changed.
  expect(screen.getByRole("checkbox", { name: "Delete for Admin Demo" })).toBeDisabled();
});

test("ticking a box sends the new permission list", async () => {
  localStorage.setItem("token", fakeToken());
  mockApi();
  const put = vi.spyOn(api, "put").mockResolvedValue({ data: { ...members[1], permissions: [...READ_ONLY, "employees:delete"] } });
  renderApp("/team");
  fireEvent.click(await screen.findByRole("checkbox", { name: "Delete for Sam Lee" }));
  await waitFor(() =>
    expect(put).toHaveBeenCalledWith("/users/sam%40demo.com/permissions", { permissions: ["employees:read", "employees:delete"] }),
  );
});

test("adding a login sends name, email, password and the ticked permissions", async () => {
  localStorage.setItem("token", fakeToken());
  mockApi();
  const post = vi.spyOn(api, "post").mockResolvedValue({ data: { name: "Kim Park", email: "kim@demo.com", permissions: READ_ONLY, is_owner: false } });
  renderApp("/team");
  fireEvent.click(await screen.findByRole("button", { name: /add login/i }));
  const dialog = await screen.findByRole("dialog");
  fireEvent.change(within(dialog).getByLabelText(/full name/i), { target: { value: "Kim Park" } });
  fireEvent.change(within(dialog).getByLabelText(/^email/i), { target: { value: "kim@demo.com" } });
  fireEvent.change(within(dialog).getByLabelText(/^password/i), { target: { value: "kimpass123" } });
  fireEvent.click(within(dialog).getByRole("button", { name: /create login/i }));
  await waitFor(() =>
    expect(post).toHaveBeenCalledWith("/users", { name: "Kim Park", email: "kim@demo.com", password: "kimpass123", permissions: ["employees:read"] }),
  );
});

test("people who can't manage logins don't get the Team page", async () => {
  localStorage.setItem("token", fakeToken("sam@demo.com"));
  const get = mockApi(READ_ONLY);
  renderApp("/team");
  expect(await screen.findByText("Jane Doe")).toBeInTheDocument();
  expect(screen.queryByRole("link", { name: /team/i })).not.toBeInTheDocument();
  expect(get).not.toHaveBeenCalledWith("/users");
});
