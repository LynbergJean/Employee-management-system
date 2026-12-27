import { AxiosError, AxiosHeaders } from "axios";
import { describe, expect, test } from "vitest";
import { parseApiError } from "@/lib/api";
import { parseDate } from "@/lib/format";
import { departmentSlots, monthlySeries, nextEmployeeId, statusTone } from "@/lib/people";
import { decodeToken, isExpired } from "@/lib/session";
import type { Employee } from "@/lib/types";

const err = (status: number, data: unknown, headers: Record<string, string> = {}) =>
  new AxiosError("x", "ERR", { headers: new AxiosHeaders() } as never, null, { status, data, headers, statusText: "", config: { headers: new AxiosHeaders() } } as never);

const emp = (id: string, dept: string, createdAt: string): Employee => ({ employeeID: id, name: id, email: `${id}@x.com`, department: dept, role: "R", status: "Active", createdAt });

describe("parseApiError", () => {
  test("maps FastAPI 422 details to fields", () => {
    const p = parseApiError(err(422, { detail: [{ loc: ["body", "employeeID"], msg: "String should match pattern '^EMP[0-9]{10}$'" }, { loc: ["body", "email"], msg: "value is not a valid email address" }] }));
    expect(p.fields.employeeID).toBe("Has the wrong format");
    expect(p.fields.email).toMatch(/valid email/);
    expect(p.message).toMatch(/fields need attention/);
  });
  test("reads Retry-After on 429", () => {
    expect(parseApiError(err(429, { detail: "Too many" }, { "retry-after": "42" })).retryAfter).toBe(42);
  });
  test("explains a network failure", () => {
    expect(parseApiError(new AxiosError("Network Error", "ERR_NETWORK")).message).toMatch(/can't reach/i);
  });
});

describe("people helpers", () => {
  test("suggests the next ID after the highest", () => {
    expect(nextEmployeeId([emp("EMP0000000009", "A", "2026-01-01")])).toBe("EMP0000000010");
    expect(nextEmployeeId([])).toBe("EMP0000000001");
  });
  test("department colors follow names, not rank", () => {
    const a = departmentSlots([emp("1", "Sales", "2026-01-01"), emp("2", "Engineering", "2026-01-01"), emp("3", "Engineering", "2026-01-01")]);
    const b = departmentSlots([emp("1", "Sales", "2026-01-01"), emp("2", "Engineering", "2026-01-01")]);
    expect(a.get("Sales")).toBe(b.get("Sales"));
    expect(a.get("Engineering")).toBe(1);
  });
  test("monthly series accumulates headcount", () => {
    const now = new Date();
    const thisMonth = new Date(now.getFullYear(), now.getMonth(), 2).toISOString();
    const series = monthlySeries([emp("1", "A", "2000-01-01T00:00:00"), emp("2", "A", thisMonth)], 12);
    expect(series).toHaveLength(12);
    expect(series[0].headcount).toBe(1);
    expect(series[11].headcount).toBe(2);
    expect(series[11].hires).toBe(1);
  });
  test("status tones", () => {
    expect(statusTone("Active")).toBe("good");
    expect(statusTone("on leave")).toBe("warn");
    expect(statusTone("Inactive")).toBe("neutral");
  });
  test("naive API datetimes are read as UTC", () => {
    expect(parseDate("2026-05-19T17:52:36")?.toISOString()).toBe("2026-05-19T17:52:36.000Z");
  });
});

describe("session", () => {
  test("decodes claims and detects expiry", () => {
    const tok = `x.${btoa(JSON.stringify({ sub: "a@b.com", role: "admin", exp: Math.floor(Date.now() / 1000) + 60 }))}.y`;
    const c = decodeToken(tok);
    expect(c?.role).toBe("admin");
    expect(isExpired(c)).toBe(false);
    expect(decodeToken("garbage")).toBeNull();
  });
});
