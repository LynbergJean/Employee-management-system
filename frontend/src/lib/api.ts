import axios, { AxiosError } from "axios";

export const TOKEN_KEY = "token";
export const AUTH_EXPIRED_EVENT = "ems:auth-expired";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  timeout: 20000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    const url = error.config?.url ?? "";
    // A 401 from the login form is a wrong password, not an expired session.
    if (error.response?.status === 401 && !url.startsWith("/auth/login")) {
      localStorage.removeItem(TOKEN_KEY);
      window.dispatchEvent(new CustomEvent(AUTH_EXPIRED_EVENT));
    }
    return Promise.reject(error);
  },
);

export default api;

interface ValidationIssue {
  loc?: (string | number)[];
  msg: string;
}

export interface ParsedApiError {
  message: string;
  status?: number;
  /** Field-level messages from FastAPI 422 responses, keyed by field name. */
  fields: Record<string, string>;
  /** Seconds until a rate limit resets (429). */
  retryAfter?: number;
}

function cleanMsg(msg: string) {
  return msg.replace(/^Value error,\s*/i, "").replace(/^String should match pattern.*/i, "Has the wrong format");
}

export function parseApiError(err: unknown, fallback = "Something went wrong. Please try again."): ParsedApiError {
  if (!axios.isAxiosError(err)) return { message: fallback, fields: {} };
  if (!err.response) {
    return {
      message: err.code === "ECONNABORTED" ? "The server took too long to respond." : "Can't reach the server. Check that the API is running.",
      fields: {},
    };
  }
  const { status, data, headers } = err.response as { status: number; data: { detail?: unknown }; headers: Record<string, string> };
  const detail = data?.detail;
  const fields: Record<string, string> = {};
  let message = fallback;

  if (typeof detail === "string") {
    message = detail;
  } else if (Array.isArray(detail)) {
    const issues = detail as ValidationIssue[];
    for (const issue of issues) {
      const field = issue.loc?.filter((p) => p !== "body").at(-1);
      if (typeof field === "string" && !fields[field]) fields[field] = cleanMsg(issue.msg);
    }
    message = issues.length === 1 ? cleanMsg(issues[0].msg) : "Some fields need attention.";
  }

  // The server's own reason is clearer when it has one ("You can't remove the workspace owner").
  if (status === 403 && (typeof detail !== "string" || detail === "Insufficient permissions")) {
    message = "You don't have permission to do that. Ask an admin.";
  }
  const retryAfter = status === 429 ? Number(headers?.["retry-after"]) || 60 : undefined;
  return { message, status, fields, retryAfter };
}
