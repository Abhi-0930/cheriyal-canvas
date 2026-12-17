const ACTION_STYLES: Record<string, string> = {
  ADMIN_LOGIN_SUCCESS: "bg-emerald-50 text-emerald-800 border-emerald-200",
  USER_LOGIN_SUCCESS: "bg-emerald-50 text-emerald-800 border-emerald-200",
  ADMIN_CREATED: "bg-amber-50 text-amber-900 border-amber-200",
  USER_CREATED: "bg-sky-50 text-sky-800 border-sky-200",
  TOKEN_REFRESHED: "bg-stone-100 text-stone-700 border-stone-200",
  PASSWORD_CHANGED: "bg-indigo-50 text-indigo-800 border-indigo-200",
  ADMIN_LOGOUT: "bg-stone-100 text-stone-600 border-stone-200",
  USER_LOGOUT: "bg-stone-100 text-stone-600 border-stone-200",
  ADMIN_LOGIN_FAILED: "bg-rose-50 text-rose-800 border-rose-200",
  USER_LOGIN_FAILED: "bg-rose-50 text-rose-800 border-rose-200",
  ADMIN_LOCKED: "bg-red-100 text-red-900 border-red-300",
  USER_LOCKED: "bg-red-100 text-red-900 border-red-300",
  TOKEN_REUSE_DETECTED: "bg-red-100 text-red-900 border-red-300",
};

export function AuditActionBadge({ action }: { action: string }) {
  const style =
    ACTION_STYLES[action] ?? "bg-parchment text-ink border-border";

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium ${style}`}
    >
      {action}
    </span>
  );
}
