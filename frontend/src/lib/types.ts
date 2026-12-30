export interface Employee {
  employeeID: string;
  name: string;
  email: string;
  department: string;
  role: string;
  status: string;
  createdAt: string;
  updatedAt?: string | null;
}

export type EmployeeCreate = Omit<Employee, "createdAt" | "updatedAt">;
export type EmployeeUpdate = Partial<Omit<EmployeeCreate, "employeeID">>;

export interface ActivityLog {
  action: string;
  detail?: string;
  timestamp?: string | null;
}

export type Permission = "employees:read" | "employees:create" | "employees:update" | "employees:delete" | "users:manage";

export const PERMISSIONS: { key: Permission; label: string; hint: string }[] = [
  { key: "employees:read", label: "View", hint: "See people and reports" },
  { key: "employees:create", label: "Add", hint: "Add new people" },
  { key: "employees:update", label: "Edit", hint: "Change people's details and status" },
  { key: "employees:delete", label: "Delete", hint: "Remove people" },
  { key: "users:manage", label: "Manage logins", hint: "Create logins and set permissions" },
];

export interface Workspace {
  id: string;
  name: string;
}

export interface CurrentUser {
  id: string;
  name: string;
  email: string;
  permissions: Permission[];
  is_owner: boolean;
  workspace: Workspace | null;
  activity_logs: ActivityLog[];
}

/** A login inside your workspace, as the Team page sees it. */
export interface Member {
  name: string;
  email: string;
  permissions: Permission[];
  is_owner: boolean;
  createdAt?: string | null;
}

export interface MemberCreate {
  name: string;
  email: string;
  password: string;
  permissions: Permission[];
}

export interface TokenClaims {
  sub: string;
  exp: number;
  iat?: number;
}
