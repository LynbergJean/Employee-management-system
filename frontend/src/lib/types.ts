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

export interface CurrentUser {
  id: string;
  name: string;
  email: string;
  role: "admin" | "user";
  activity_logs: ActivityLog[];
}

export interface TokenClaims {
  sub: string;
  role: "admin" | "user";
  exp: number;
  iat?: number;
}
