import { apiFetch } from "./api";

export interface AdminAccount {
  id: string;
  email: string;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  actorType: "ADMIN" | "USER" | "SYSTEM";
  actorId: string | null;
  action: string;
  targetTable: string;
  targetId: string | null;
  ipAddress: string | null;
  userAgent: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
}

export interface HealthResponse {
  status: "ok" | "error";
  database: "connected" | "disconnected";
}

export async function loginAdmin(email: string, password: string): Promise<AdminAccount> {
  const data = await apiFetch<{ account: AdminAccount }>("/api/auth/admin/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
    skipAuthRefresh: true,
  });
  return data.account;
}

export async function logoutAdmin(): Promise<void> {
  await apiFetch<{ message: string }>("/api/auth/admin/logout", {
    method: "POST",
    skipAuthRefresh: true,
  });
}

export async function getAdminMe(): Promise<AdminAccount> {
  const data = await apiFetch<{ account: AdminAccount }>("/api/auth/admin/me");
  return data.account;
}

export async function createAdminAccount(
  email: string,
  password: string
): Promise<AdminAccount> {
  const data = await apiFetch<{ account: AdminAccount }>("/api/auth/admin/admins", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  return data.account;
}

export async function changeAdminPassword(
  currentPassword: string,
  newPassword: string
): Promise<string> {
  const data = await apiFetch<{ message: string }>("/api/auth/admin/change-password", {
    method: "POST",
    body: JSON.stringify({ currentPassword, newPassword }),
  });
  return data.message;
}

export async function getAuditLogs(
  limit = 25,
  offset = 0
): Promise<{ logs: AuditLogEntry[]; total: number }> {
  return apiFetch<{ logs: AuditLogEntry[]; total: number }>(
    `/api/auth/admin/audit-logs?limit=${limit}&offset=${offset}`
  );
}

export async function getBackendHealth(): Promise<HealthResponse> {
  return apiFetch<HealthResponse>("/health", { skipAuthRefresh: true });
}
