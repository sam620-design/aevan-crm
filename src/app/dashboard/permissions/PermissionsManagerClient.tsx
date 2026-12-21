"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ShieldPlus,
  Trash2,
  UserPlus,
  History,
  CheckCircle2,
  AlertCircle,
  Shield,
  Clock,
} from "lucide-react";
import StaffAccessManager from "./StaffAccessManager";

const MODULES = [
  "DASHBOARD",
  "SERVICES",
  "CUSTOMERS",
  "PRICE_LISTS",
  "QUOTATIONS",
  "ORDERS",
  "SALES",
  "PAYMENTS",
  "CUSTOMER_LEDGER",
  "RECEIVABLES",
  "SUPPLIERS",
  "PURCHASE_ORDERS",
  "GOODS_RECEIPTS",
  "SUPPLIER_BILLS",
  "PURCHASE_RETURNS",
  "SUPPLIER_PAYMENTS",
  "SUPPLIER_LEDGER",
  "ACCOUNTS_PAYABLE",
  "EXPENSES",
  "INVENTORY",
  "INVENTORY_OUTWARD",
  "STOCK_TRANSFERS",
  "FOLLOWUPS_TASKS",
  "REPORTS",
  "DOCUMENTS",
  "USER_PERMISSIONS",
  "COMPANY_CONFIG",
];

const CORE_ACTIONS = ["VIEW", "CREATE", "EDIT", "DELETE", "APPROVE", "ASSIGN"];

const EXTRA_ACTIONS = [
  "REJECT",
  "REOPEN",
  "CHANGE_PRICE",
  "APPLY_DISCOUNT",
  "APPROVE_EXCEPTION",
  "CREATE_SALE",
  "CONVERT_ORDER_TO_SALE",
  "MANAGE_CUSTOMERS",
  "RECORD_PAYMENT",
  "VERIFY_PAYMENT",
  "EDIT_PAYMENT",
  "ALLOCATE_PAYMENT",
  "REVERSE_PAYMENT",
  "MANAGE_INVENTORY",
  "CREATE_OUTWARD",
  "TRANSFER_STOCK",
  "APPROVE_DISCREPANCY",
  "MANAGE_LOCATIONS",
  "VIEW_REPORTS",
  "VIEW_PROFIT_MARGINS",
  "DOWNLOAD_DOCUMENTS",
  "EXPORT_DATA",
];

const PRESET_BUNDLES: { label: string; scope: string; pairs: [string, string][] }[] = [
  {
    label: "Field Staff",
    scope: "OWN",
    pairs: [
      ["SERVICES", "VIEW"],
      ["SERVICES", "CREATE"],
      ["SERVICES", "EDIT"],
      ["CUSTOMERS", "VIEW"],
      ["CUSTOMERS", "CREATE"],
      ["SALES", "VIEW"],
      ["SALES", "CREATE"],
      ["INVENTORY", "VIEW"],
    ],
  },
  {
    label: "Sales & Billing",
    scope: "ASSIGNED",
    pairs: [
      ["DASHBOARD", "VIEW"],
      ["CUSTOMERS", "VIEW"],
      ["CUSTOMERS", "CREATE"],
      ["CUSTOMERS", "EDIT"],
      ["QUOTATIONS", "VIEW"],
      ["QUOTATIONS", "CREATE"],
      ["ORDERS", "VIEW"],
      ["ORDERS", "CREATE"],
      ["SALES", "VIEW"],
      ["SALES", "CREATE"],
      ["PAYMENTS", "VIEW"],
      ["PAYMENTS", "RECORD_PAYMENT"],
      ["RECEIVABLES", "VIEW"],
    ],
  },
  {
    label: "Inventory & Dispatch",
    scope: "ALL",
    pairs: [
      ["INVENTORY", "VIEW"],
      ["INVENTORY", "MANAGE_INVENTORY"],
      ["INVENTORY_OUTWARD", "VIEW"],
      ["INVENTORY_OUTWARD", "CREATE_OUTWARD"],
      ["INVENTORY_OUTWARD", "EDIT"],
      ["STOCK_TRANSFERS", "VIEW"],
      ["STOCK_TRANSFERS", "CREATE"],
      ["STOCK_TRANSFERS", "TRANSFER_STOCK"],
    ],
  },
];

const SCOPES = ["OWN", "ASSIGNED", "ALL"];

export default function PermissionsManagerClient({
  initialUsers,
  initialAuditLogs,
}: {
  initialUsers: any[];
  initialAuditLogs: any[];
}) {
  const router = useRouter();

  // Create Staff Form State
  const [userName, setUserName] = useState("");
  const [userPhone, setUserPhone] = useState("");
  const [userAddress, setUserAddress] = useState("");
  const [userEmail, setUserEmail] = useState("");
  const [userPassword, setUserPassword] = useState("");
  const [userRole, setUserRole] = useState("STAFF");
  const [creatingUser, setCreatingUser] = useState(false);

  // Grant Permission Form State (Multi-Select)
  const [selectedUserId, setSelectedUserId] = useState(
    initialUsers.find((u) => u.role !== "SUPERADMIN")?.id || ""
  );
  const [selectedScope, setSelectedScope] = useState(SCOPES[0]);
  const [selectedPairs, setSelectedPairs] = useState<Record<string, boolean>>({});
  const [moduleSearch, setModuleSearch] = useState("");
  const [showExtraActions, setShowExtraActions] = useState(false);
  const [auditReason, setAuditReason] = useState("");
  const [grantingPermission, setGrantingPermission] = useState(false);

  // Status message
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  async function handleCreateUser(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    setCreatingUser(true);

    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: userName.trim(),
          phone: userPhone.trim(),
          address: userAddress.trim(),
          email: userEmail.trim() || null,
          password: userPassword,
          role: userRole,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        const detailText = Array.isArray(data.details) && data.details.length > 0
          ? `: ${data.details.map((d: any) => `${d.path?.join(".") || "field"} (${d.message})`).join(", ")}`
          : "";
        setMessage({ type: "error", text: `${data.error || "Failed to create staff."}${detailText}` });
        setCreatingUser(false);
        return;
      }

      setMessage({ type: "success", text: `Staff ${userName} created successfully.` });
      setUserName("");
      setUserPhone("");
      setUserAddress("");
      setUserEmail("");
      setUserPassword("");
      router.refresh();
    } catch {
      setMessage({ type: "error", text: "Network error during user creation." });
    } finally {
      setCreatingUser(false);
    }
  }

  function pairKey(mod: string, act: string) {
    return `${mod}::${act}`;
  }

  function togglePair(mod: string, act: string) {
    const key = pairKey(mod, act);
    setSelectedPairs((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  function toggleModuleCore(mod: string, selectAll: boolean) {
    setSelectedPairs((prev) => {
      const next = { ...prev };
      CORE_ACTIONS.forEach((act) => {
        next[pairKey(mod, act)] = selectAll;
      });
      return next;
    });
  }

  function applyPreset(preset: { label: string; scope: string; pairs: [string, string][] }) {
    const next: Record<string, boolean> = {};
    preset.pairs.forEach(([m, a]) => {
      next[pairKey(m, a)] = true;
    });
    setSelectedPairs(next);
    setSelectedScope(preset.scope);
    if (!auditReason.trim()) {
      setAuditReason(`Applied ${preset.label} permission preset`);
    }
  }

  const activeItems = Object.entries(selectedPairs)
    .filter(([, checked]) => checked)
    .map(([key]) => {
      const [mod, act] = key.split("::");
      return { module: mod, action: act, scope: selectedScope };
    });

  async function handleGrantPermission(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedUserId) {
      setMessage({ type: "error", text: "Please select a target user." });
      return;
    }
    if (activeItems.length === 0) {
      setMessage({ type: "error", text: "Please check at least one module action to grant." });
      return;
    }
    if (!auditReason.trim() || auditReason.trim().length < 5) {
      setMessage({
        type: "error",
        text: "Mandatory audit reason must be at least 5 characters.",
      });
      return;
    }

    setMessage(null);
    setGrantingPermission(true);

    try {
      const res = await fetch("/api/permissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetUserId: selectedUserId,
          items: activeItems,
          reason: auditReason.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setMessage({ type: "error", text: data.error || "Failed to grant permissions." });
        setGrantingPermission(false);
        return;
      }

      setMessage({
        type: "success",
        text: `${data.count || activeItems.length} permission(s) granted/updated with scope ${selectedScope}!`,
      });
      setSelectedPairs({});
      setAuditReason("");
      router.refresh();
    } catch {
      setMessage({ type: "error", text: "Network error during permission update." });
    } finally {
      setGrantingPermission(false);
    }
  }

  async function handleRevokePermission(targetUserId: string, module: string, action: string) {
    const reason = prompt(
      `Enter mandatory audit reason for revoking ${action} on ${module}:`
    );
    if (!reason || reason.trim().length < 5) {
      alert("Revocation cancelled: A valid audit reason of at least 5 characters is required.");
      return;
    }

    try {
      const res = await fetch("/api/permissions", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetUserId,
          module,
          action,
          reason,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        alert(data.error || "Failed to revoke permission.");
        return;
      }

      alert("Permission revoked successfully with audit log.");
      router.refresh();
    } catch {
      alert("Network error during revocation.");
    }
  }

  const selectedUser = initialUsers.find((u) => u.id === selectedUserId);

  return (
    <div className="space-y-6 sm:space-y-8">
      {message && (
        <div
          className={`p-4 rounded-xl flex items-center gap-3 text-xs sm:text-sm ${
            message.type === "success"
              ? "bg-emerald-50 border border-emerald-200 text-emerald-800"
              : "bg-red-50 border border-red-200 text-red-800"
          }`}
        >
          {message.type === "success" ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
          )}
          <span>{message.text}</span>
        </div>
      )}

      {/* Master Superadmin Unlocked Status Card */}
      <div className="bg-emerald-950 text-white rounded-3xl p-5 sm:p-6 border border-emerald-800 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-emerald-800/80 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-emerald-900 text-emerald-300 rounded-2xl border border-emerald-700/50">
              <Shield className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-extrabold text-white text-base sm:text-lg">
                  Superadmin Account: 100% Master Access Unlocked
                </h3>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px] font-bold">
                  Root Authority
                </span>
              </div>
              <p className="text-xs text-emerald-300/80 mt-0.5">
                No permissions required for Superadmin. Unrestricted control over all 15 modules, financial ledgers, margins, and policies.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs font-mono bg-emerald-900/60 px-3 py-1.5 rounded-xl border border-emerald-800 self-start sm:self-auto">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span className="text-emerald-200">Zero Permission Restrictions</span>
          </div>
        </div>

        <div>
          <p className="text-[11px] uppercase tracking-wider text-emerald-400 font-bold mb-2">
            System Modules Controlled by Root Superadmin:
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
            {[
              "1. Dashboard",
              "2. Customers",
              "3. Orders",
              "4. Sales",
              "5. Quotations",
              "6. Customer Payments",
              "7. Customer Ledger",
              "8. Receivables & Aging",
              "9. Suppliers",
              "10. Purchase Orders",
              "11. Goods Receiving (GRN)",
              "12. Supplier Bills",
              "13. Purchase Returns",
              "14. Supplier Payments",
              "15. Supplier Ledger",
              "16. Accounts Payable",
              "17. Operational Expenses",
              "18. Inventory & SKUs",
              "19. Stock Outward",
              "20. Stock Transfers",
            ].map((modName, idx) => (
              <div
                key={idx}
                className="bg-emerald-900/40 border border-emerald-800/60 rounded-xl px-2.5 py-1.5 flex items-center justify-between text-[11px]"
              >
                <span className="text-emerald-100 font-medium truncate">{modName}</span>
                <span className="text-[9px] text-emerald-400 font-bold ml-1">Unlocked</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Grid: Create User & Grant Permission Forms */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8">
        {/* Form 1: Create Admin / Staff */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-3">
            <UserPlus className="w-5 h-5 text-slate-700" />
            <h3 className="text-sm sm:text-base font-bold text-slate-900">
              Create New Staff
            </h3>
          </div>
          <p className="text-xs text-slate-500 mb-4">
            Staff and Admins are created with <strong>zero permissions</strong> by default.
          </p>

          <form onSubmit={handleCreateUser} className="space-y-3.5 sm:space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={userName}
                  onChange={(e) => setUserName(e.target.value)}
                  placeholder="e.g. Rahul Kumar"
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm sm:text-xs focus:outline-none focus:border-brand-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Phone Number
                </label>
                <input
                  type="tel"
                  required
                  minLength={10}
                  value={userPhone}
                  onChange={(e) => setUserPhone(e.target.value)}
                  placeholder="e.g. +91-9876543210"
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm sm:text-xs focus:outline-none focus:border-brand-600"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Address
              </label>
              <input
                type="text"
                required
                minLength={3}
                value={userAddress}
                onChange={(e) => setUserAddress(e.target.value)}
                placeholder="e.g. Bihar Sharif, Nalanda, Bihar"
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm sm:text-xs focus:outline-none focus:border-brand-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Email Address <span className="text-slate-400 font-normal">(Optional)</span>
              </label>
              <input
                type="email"
                value={userEmail}
                onChange={(e) => setUserEmail(e.target.value)}
                placeholder="staff@aevancleaning.com"
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm sm:text-xs focus:outline-none focus:border-brand-600"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Initial Password
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={userPassword}
                  onChange={(e) => setUserPassword(e.target.value)}
                  placeholder="Min 6 characters"
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm sm:text-xs focus:outline-none focus:border-brand-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Assigned Role
                </label>
                <select
                  value={userRole}
                  onChange={(e) => setUserRole(e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm sm:text-xs focus:outline-none focus:border-brand-600"
                >
                  <option value="STAFF">STAFF (Zero Permissions)</option>
                  <option value="ADMIN">ADMIN (Zero Permissions)</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={creatingUser}
              className="w-full py-3 sm:py-2.5 px-4 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold transition-colors disabled:opacity-50 shadow"
            >
              {creatingUser ? "Creating Staff..." : "Create Staff"}
            </button>
          </form>
        </div>

        {/* Form 2: Grant / Modify Fine-Grained Permission (Multi-Select & Presets) */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 shadow-sm">
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2">
              <ShieldPlus className="w-5 h-5 text-brand-700" />
              <h3 className="text-sm sm:text-base font-bold text-slate-900">
                Grant / Modify Permission
              </h3>
            </div>
            {activeItems.length > 0 && (
              <span className="px-2.5 py-0.5 rounded-full bg-brand-50 text-brand-700 border border-brand-200 text-[11px] font-bold">
                {activeItems.length} selected
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 mb-4">
            Use a quick preset or check multiple modules &amp; actions to assign all at once.
          </p>

          <form onSubmit={handleGrantPermission} className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Target Staff / Admin
                </label>
                <select
                  value={selectedUserId}
                  onChange={(e) => setSelectedUserId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-brand-600"
                >
                  {initialUsers
                    .filter((u) => u.role !== "SUPERADMIN")
                    .map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name} ({u.email || u.phone || "No email"}) — [{u.role}]
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Data Scope
                </label>
                <select
                  value={selectedScope}
                  onChange={(e) => setSelectedScope(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-brand-600"
                >
                  {SCOPES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Quick Presets */}
            <div>
              <span className="block text-[11px] font-semibold text-slate-500 mb-1.5">
                Quick Presets:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {PRESET_BUNDLES.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => applyPreset(preset)}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-brand-50 hover:text-brand-700 text-slate-700 text-[11px] font-semibold border border-slate-200 transition-colors"
                  >
                    + {preset.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setSelectedPairs({})}
                  className="px-2.5 py-1 rounded-lg bg-white hover:bg-red-50 hover:text-red-700 text-slate-500 text-[11px] font-semibold border border-slate-200 transition-colors"
                >
                  Clear All
                </button>
              </div>
            </div>

            {/* Module Filter & Extra Actions Toggle */}
            <div className="flex items-center justify-between gap-2">
              <input
                type="text"
                value={moduleSearch}
                onChange={(e) => setModuleSearch(e.target.value)}
                placeholder="Filter modules (e.g. SERVICES, SALES, INVENTORY)..."
                className="flex-1 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-brand-600"
              />
              <button
                type="button"
                onClick={() => setShowExtraActions((v) => !v)}
                className="px-2.5 py-1.5 rounded-xl border border-slate-200 text-[11px] font-semibold text-slate-600 hover:bg-slate-50 shrink-0"
              >
                {showExtraActions ? "Core Actions Only" : "+ Advanced Actions"}
              </button>
            </div>

            {/* Multi-select Module x Action Matrix */}
            <div className="max-h-64 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100 bg-slate-50/50">
              {MODULES.filter((m) =>
                m.toLowerCase().includes(moduleSearch.trim().toLowerCase())
              ).map((mod) => {
                const visibleActions = showExtraActions
                  ? [...CORE_ACTIONS, ...EXTRA_ACTIONS]
                  : CORE_ACTIONS;
                const allCoreChecked = CORE_ACTIONS.every(
                  (act) => selectedPairs[pairKey(mod, act)]
                );
                const existingPerms = (selectedUser?.permissions || []).filter(
                  (p: any) => p.module === mod
                );

                return (
                  <div key={mod} className="p-2.5 space-y-1.5 bg-white">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-[11px] font-bold text-slate-800 truncate">
                          {mod}
                        </span>
                        {existingPerms.length > 0 && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold">
                            {existingPerms.length} active
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleModuleCore(mod, !allCoreChecked)}
                        className="text-[10px] font-semibold text-brand-700 hover:underline shrink-0"
                      >
                        {allCoreChecked ? "Unselect Core" : "Select Core"}
                      </button>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {visibleActions.map((act) => {
                        const checked = !!selectedPairs[pairKey(mod, act)];
                        const alreadyHas = existingPerms.some((p: any) => p.action === act);
                        return (
                          <label
                            key={act}
                            className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[10px] font-semibold cursor-pointer select-none transition-colors ${
                              checked
                                ? "bg-brand-700 text-white border-brand-700"
                                : alreadyHas
                                  ? "bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100"
                                  : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => togglePair(mod, act)}
                              className="sr-only"
                            />
                            <span>{act}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Mandatory Audit Reason
              </label>
              <div className="flex flex-wrap gap-1.5 mb-1.5">
                {["Standard role onboarding", "Operational access update"].map((quickReason) => (
                  <button
                    key={quickReason}
                    type="button"
                    onClick={() => setAuditReason(quickReason)}
                    className="px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-[10px] text-slate-600 font-medium"
                  >
                    {quickReason}
                  </button>
                ))}
              </div>
              <input
                type="text"
                required
                minLength={5}
                value={auditReason}
                onChange={(e) => setAuditReason(e.target.value)}
                placeholder="e.g. Field dispatch lead for Nalanda district (min 5 chars)"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-brand-600"
              />
            </div>

            <button
              type="submit"
              disabled={grantingPermission || activeItems.length === 0}
              className="w-full py-3 sm:py-2.5 px-4 bg-brand-700 hover:bg-brand-600 text-white rounded-xl text-xs font-semibold transition-colors disabled:opacity-50 shadow"
            >
              {grantingPermission
                ? "Saving Permissions..."
                : `Authorize & Record (${activeItems.length}) Permission${activeItems.length === 1 ? "" : "s"}`}
            </button>
          </form>
        </div>
      </div>

      {/* Permissions Matrix for Selected User */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900">
              User Permission Inspection Matrix
            </h3>
            <p className="text-xs text-slate-500">
              Inspect active authorities and explicit permissions for any system account.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400 font-medium">Select User:</span>
            <select
              value={selectedUserId}
              onChange={(e) => setSelectedUserId(e.target.value)}
              className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:border-brand-600"
            >
              {initialUsers.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.role})
                </option>
              ))}
            </select>
          </div>
        </div>

        {selectedUser && selectedUser.role === "SUPERADMIN" ? (
          <div className="p-4 sm:p-5 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-emerald-950 uppercase tracking-wide">
                  Account: {selectedUser.name} ({selectedUser.email})
                </span>
                <p className="text-xs text-emerald-800 mt-0.5">
                  Role: <strong>ROOT SUPERADMIN</strong> • Status: <strong>100% UNLOCKED</strong>
                </p>
              </div>
              <span className="px-3 py-1 rounded-full bg-emerald-200 text-emerald-900 text-[10px] font-black border border-emerald-300">
                ROOT PRIVILEGES
              </span>
            </div>

            <p className="text-xs text-emerald-900 leading-relaxed">
              Superadmin is the supreme system authority. By architectural design, Superadmin requires zero database permission records because all 15 modules, profit margins, cost prices, financial ledgers, and database operations are permanently unlocked.
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 pt-2">
              {MODULES.map((m) => (
                <div
                  key={m}
                  className="bg-white border border-emerald-200 p-2 rounded-xl text-[11px] flex items-center justify-between shadow-xs"
                >
                  <span className="font-semibold text-slate-800">{m}</span>
                  <span className="text-[10px] font-black text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded">
                    ALL (ROOT)
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : selectedUser ? (
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-slate-800">
                {selectedUser.name} ({selectedUser.email}) — [{selectedUser.role}]
              </span>
              <span className="text-xs text-slate-500">
                Explicitly granted permissions: {selectedUser.permissions?.length || 0}
              </span>
            </div>

            {selectedUser.permissions?.length === 0 ? (
              <div className="p-6 rounded-2xl bg-slate-50 text-slate-500 text-xs text-center border border-dashed border-slate-200">
                No permissions granted yet. This user has ZERO implicit permissions and is strictly restricted until Superadmin grants explicit access above.
              </div>
            ) : (
              <div>
                {/* Mobile Cards (Phones) */}
                <div className="grid grid-cols-1 gap-2.5 md:hidden">
                  {selectedUser.permissions.map((p: any) => (
                    <div
                      key={p.id}
                      className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between"
                    >
                      <div>
                        <p className="font-semibold text-slate-900 text-xs">{p.module}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-[11px] font-mono text-brand-800 font-bold">
                            {p.action}
                          </span>
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-slate-200 text-slate-700">
                            {p.scope}
                          </span>
                        </div>
                      </div>
                      <button
                        onClick={() => handleRevokePermission(selectedUser.id, p.module, p.action)}
                        className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                        title="Revoke Permission"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>

                {/* Desktop Table */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500 uppercase tracking-wider">
                        <th className="py-2.5 px-3">Module</th>
                        <th className="py-2.5 px-3">Action</th>
                        <th className="py-2.5 px-3">Scope</th>
                        <th className="py-2.5 px-3 text-right">Revoke</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {selectedUser.permissions.map((p: any) => (
                        <tr key={p.id} className="hover:bg-slate-50">
                          <td className="py-2.5 px-3 font-semibold text-slate-800">{p.module}</td>
                          <td className="py-2.5 px-3 text-brand-800 font-mono font-medium">{p.action}</td>
                          <td className="py-2.5 px-3">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">
                              {p.scope}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            <button
                              onClick={() => handleRevokePermission(selectedUser.id, p.module, p.action)}
                              className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                              title="Revoke Permission"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        ) : null}
      </div>

      {/* Admin-to-Staff Data Visibility & Supervision Control */}
      <StaffAccessManager users={initialUsers} />

      {/* Permission Audit Trail Log */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 shadow-sm">
        <div className="flex items-center gap-2 mb-3">
          <History className="w-5 h-5 text-slate-700" />
          <h3 className="text-sm sm:text-base font-bold text-slate-900">
            Permission Audit Trail
          </h3>
        </div>
        <p className="text-xs text-slate-500 mb-4">
          Tamper-evident audit log of all permission grants, modifications, and revocations.
        </p>

        {initialAuditLogs.length === 0 ? (
          <p className="text-xs text-slate-400 italic">No permission alterations recorded yet.</p>
        ) : (
          <div>
            {/* Mobile Cards for Audit Trail (Phones) */}
            <div className="grid grid-cols-1 gap-2.5 md:hidden">
              {initialAuditLogs.map((log: any) => (
                <div
                  key={log.id}
                  className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        log.changeType === "GRANT"
                          ? "bg-emerald-100 text-emerald-800"
                          : log.changeType === "MODIFY"
                          ? "bg-blue-100 text-blue-800"
                          : "bg-red-100 text-red-800"
                      }`}
                    >
                      {log.changeType}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {new Date(log.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="font-semibold text-slate-900">
                    {log.module} • {log.action}
                  </p>
                  <p className="text-[11px] text-slate-600">
                    Target: <strong>{log.targetUser?.name || "User"}</strong> | Scope:{" "}
                    {log.previousScope || "NONE"} &rarr; {log.newScope || "NONE"}
                  </p>
                  <p className="text-[11px] text-slate-500 italic bg-white p-1.5 rounded border border-slate-100">
                    &quot;{log.reason}&quot;
                  </p>
                </div>
              ))}
            </div>

            {/* Desktop Table (Tablets / Laptops) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 uppercase tracking-wider">
                    <th className="py-2.5 px-3">Timestamp</th>
                    <th className="py-2.5 px-3">Author</th>
                    <th className="py-2.5 px-3">Target User</th>
                    <th className="py-2.5 px-3">Type</th>
                    <th className="py-2.5 px-3">Module & Action</th>
                    <th className="py-2.5 px-3">Scope Change</th>
                    <th className="py-2.5 px-3">Reason</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono">
                  {initialAuditLogs.map((log: any) => (
                    <tr key={log.id} className="hover:bg-slate-50">
                      <td className="py-2.5 px-3 text-slate-500 text-[11px]">
                        {new Date(log.createdAt).toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3 font-sans text-slate-700">
                        {log.changedByUser?.name || "Superadmin"}
                      </td>
                      <td className="py-2.5 px-3 font-sans text-slate-700">
                        {log.targetUser?.name || "Unknown"}
                      </td>
                      <td className="py-2.5 px-3">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            log.changeType === "GRANT"
                              ? "bg-emerald-100 text-emerald-800"
                              : log.changeType === "MODIFY"
                              ? "bg-blue-100 text-blue-800"
                              : "bg-red-100 text-red-800"
                          }`}
                        >
                          {log.changeType}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-slate-900 font-semibold">
                        {log.module} • {log.action}
                      </td>
                      <td className="py-2.5 px-3 text-slate-600">
                        {log.previousScope || "NONE"} &rarr; {log.newScope || "NONE"}
                      </td>
                      <td className="py-2.5 px-3 font-sans text-slate-600 italic">
                        &quot;{log.reason}&quot;
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
