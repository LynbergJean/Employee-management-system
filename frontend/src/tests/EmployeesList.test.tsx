import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { expect, test, vi } from "vitest";
import api from "../api/axios";
import { AuthProvider } from "../context/AuthContext";
import { EmployeesList } from "../pages/EmployeesList";

vi.mock("../api/axios");

const mockEmployees = [
    {
        employeeID: "EMP0000012345",
        name: "Jane Doe",
        email: "jane.doe@company.com",
        department: "Engineering",
        role: "Backend Developer",
        status: "Active",
    },
];

test("renders employee list", async () => {
    api.get = vi.fn().mockResolvedValue({ data: mockEmployees });

    render(
        <AuthProvider>
            <MemoryRouter>
                <EmployeesList />
            </MemoryRouter>
        </AuthProvider>
    );

    await waitFor(() => {
        expect(screen.getByText(/Employees List/i)).toBeInTheDocument();
        expect(screen.getByText(/Jane Doe/i)).toBeInTheDocument();
    });
});
