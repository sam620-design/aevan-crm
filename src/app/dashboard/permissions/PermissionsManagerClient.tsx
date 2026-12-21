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
  Users,
  Eye,
  Search,
  ArrowRight,
  Phone,
  Mail,
  MapPin,
  X,
  Lock,
  Sparkles,
} from "lucide-react";
import StaffAccessManager from "./StaffAccessManager";

interface ModuleItem {
  key: string;
  label: string;
  group: string;
}

const MODULE_GROUPS: { group: string; items: ModuleItem[] }[] = [
  {
    group: "Services & Field Operations",
    items: [
      { key: "DASHBOARD", label: "Dashboard Overview", group: "Services & Field Operations" },
      { key: "SERVICES", label: "Cleaning Services", group: "Services & Field Operations" },
      { key: "FOLLOWUPS_TASKS", label: "Follow-ups & Tasks", group: "Services & Field Operations" },
    ],
  },
  {
    group: "Sales, Customers & Billing",
    items: [
      { key: "CUSTOMERS", label: "Customers", group: "Sales, Customers & Billing" },
      { key: "PRICE_LISTS", label: "Price Lists", group: "Sales, Customers & Billing" },
      { key: "QUOTATIONS", label: "Quotations", group: "Sales, Customers & Billing" },
      { key: "ORDERS", label: "Sales Orders", group: "Sales, Customers & Billing" },
      { key: "SALES", label: "Sales & Invoices", group: "Sales, Customers & Billing" },
      { key: "PAYMENTS", label: "Customer Payments", group: "Sales, Customers & Billing" },
      { key: "CUSTOMER_LEDGER", label: "Customer Ledger", group: "Sales, Customers & Billing" },
      { key: "RECEIVABLES", label: "Receivables & Aging", group: "Sales, Customers & Billing" },
    ],
  },
  {
    group: "Purchases, Suppliers & Expenses",
    items: [
      { key: "SUPPLIERS", label: "Suppliers", group: "Purchases, Suppliers & Expenses" },
      { key: "PURCHASE_ORDERS", label: "Purchase Orders", group: "Purchases, Suppliers & Expenses" },
      { key: "GOODS_RECEIPTS", label: "Goods Receiving (GRN)", group: "Purchases, Suppliers & Expenses" },
      { key: "SUPPLIER_BILLS", label: "Supplier Bills", group: "Purchases, Suppliers & Expenses" },
      { key: "PURCHASE_RETURNS", label: "Purchase Returns", group: "Purchases, Suppliers & Expenses" },
      { key: "SUPPLIER_PAYMENTS", label: "Supplier Payments", group: "Purchases, Suppliers & Expenses" },
      { key: "SUPPLIER_LEDGER", label: "Supplier Ledger", group: "Purchases, Suppliers & Expenses" },
      { key: "ACCOUNTS_PAYABLE", label: "Accounts Payable", group: "Purchases, Suppliers & Expenses" },
      { key: "EXPENSES", label: "Expenses", group: "Purchases, Suppliers & Expenses" },
    ],
  },
  {
    group: "Inventory & Warehouse",
    items: [
      { key: "INVENTORY", label: "Stock & Products", group: "Inventory & Warehouse" },
      { key: "INVENTORY_OUTWARD", label: "Inventory Outward", group: "Inventory & Warehouse" },
      { key: "STOCK_TRANSFERS", label: "Stock Transfers", group: "Inventory & Warehouse" },
    ],
  },
  {
    group: "Reports, Documents & Admin",
    items: [
      { key: "REPORTS", label: "Reports & Analytics", group: "Reports, Documents & Admin" },
      { key: "DOCUMENTS", label: "Documents", group: "Reports, Documents & Admin" },
      { key: "USER_PERMISSIONS", label: "Users & Permissions", group: "Reports, Documents & Admin" },
      { key: "COMPANY_CONFIG", label: "Company Settings", group: "Reports, Documents & Admin" },
    ],
  },
];

const ALL_MODULES = MODULE_GROUPS.flatMap((g) => g.items);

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

const SCOPE_OPTIONS = [
  {
    value: "OWN",
    title: "OWN",
    desc: "Only records created by this user",
  },
  {
    value: "ASSIGNED",
    title: "ASSIGNED",
    desc: "Created by or assigned to this user",
  },
  {
    value: "ALL",
    title: "ALL",
    desc: "All company records in this module",
  },
];

const PRESET_BUNDLES: { label: string; desc: string; scope: string; pairs: [string, string][] }[] = [
  {
    label: "Field Staff",
    desc: "Cleaning jobs, own sales, view stock & add customers",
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
    desc: "Customers, quotations, orders, invoices & payments",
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
    desc: "Manage stock, outward dispatches & transfers",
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

type TabId = "users" | "permissions" | "staff-access" | "audit";

export default function PermissionsManagerClient({
  initialUsers,
  initialAuditLogs,
}: {
  initialUsers: any[];
  initialAuditLogs: any[];
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabId>("users");

  // Users Directory filter
  const [userSearch, setUserSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<"ALL" | "STAFF" | "ADMIN" | "SUPERADMIN">("ALL");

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
    initialUsers.find((u) => u.role !== "SUPERADMIN")?.id || initialUsers[0]?.id || ""
  );
  const [selectedScope, setSelectedScope] = useState("OWN");
  const [selectedPairs, setSelectedPairs] = useState<Record<string, boolean>>({});
  const [moduleSearch, setModuleSearch] = useState("");
  const [showExtraActions, setShowExtraActions] = useState(false);
  const [auditReason, setAuditReason] = useState("");
  const [grantingPermission, setGrantingPermission] = useState(false);

  // Inline Revoke Modal State
  const [revokeTarget, setRevokeTarget] = useState<{
    userId: string;
    userName: string;
    module: string;
    action: string;
  } | null>(null);
  const [revokeReason, setRevokeReason] = useState("");
  const [revoking, setRevoking] = useState(false);

  // Audit Log Filter State
  const [auditSearch, setAuditSearch] = useState("");
  const [auditTypeFilter, setAuditTypeFilter] = useState<"ALL" | "GRANT" | "MODIFY" | "REVOKE">("ALL");

  // Global status banner
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const staffCount = initialUsers.filter((u) => u.role === "STAFF").length;
  const adminCount = initialUsers.filter((u) => u.role === "ADMIN").length;
  const totalGrantedPerms = initialUsers.reduce(
    (sum, u) => sum + (u.permissions?.length || 0),
    0
  );

  const selectedUser = initialUsers.find((u) => u.id === selectedUserId);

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
        const detailText =
          Array.isArray(data.details) && data.details.length > 0
            ? `: ${data.details.map((d: any) => `${d.path?.join(".") || "field"} (${d.message})`).join(", ")}`
            : "";
        setMessage({ type: "error", text: `${data.error || "Failed to create staff."}${detailText}` });
        setCreatingUser(false);
        return;
      }

      setMessage({
        type: "success",
        text: `${userRole} account "${userName.trim()}" created successfully.`,
      });
      setUserName("");
      setUserPhone("");
      setUserAddress("");
      setUserEmail("");
      setUserPassword("");
      if (data.user?.id) {
        setSelectedUserId(data.user.id);
      }
      router.refresh();
    } catch {
      setMessage({ type: "error", text: "Network error during staff creation." });
    } finally {
      setCreatingUser(false);
    }
  }

  async function handleGrantPermission(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedUserId || selectedUser?.role === "SUPERADMIN") {
      setMessage({ type: "error", text: "Please select a Staff or Admin user." });
      return;
    }
    if (activeItems.length === 0) {
      setMessage({ type: "error", text: "Please select at least one module action to grant." });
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
        text: `${data.count || activeItems.length} permission(s) granted to ${selectedUser?.name} (${selectedScope} scope).`,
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

  async function handleConfirmRevoke(e: React.FormEvent) {
    e.preventDefault();
    if (!revokeTarget) return;
    if (!revokeReason.trim() || revokeReason.trim().length < 5) {
      setMessage({
        type: "error",
        text: "Revocation cancelled: Audit reason must be at least 5 characters.",
      });
      return;
    }

    setRevoking(true);
    setMessage(null);
    try {
      const res = await fetch("/api/permissions", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetUserId: revokeTarget.userId,
          module: revokeTarget.module,
          action: revokeTarget.action,
          reason: revokeReason.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setMessage({ type: "error", text: data.error || "Failed to revoke permission." });
        return;
      }

      setMessage({
        type: "success",
        text: `Revoked ${revokeTarget.action} on ${revokeTarget.module} for ${revokeTarget.userName}.`,
      });
      setRevokeTarget(null);
      setRevokeReason("");
      router.refresh();
    } catch {
      setMessage({ type: "error", text: "Network error during revocation." });
    } finally {
      setRevoking(false);
    }
  }

  const filteredUsers = initialUsers.filter((u) => {
    if (roleFilter !== "ALL" && u.role !== roleFilter) return false;
    const q = userSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      u.name?.toLowerCase().includes(q) ||
      (u.email || "").toLowerCase().includes(q) ||
      (u.phone || "").toLowerCase().includes(q) ||
      (u.address || "").toLowerCase().includes(q)
    );
  });

  const filteredAuditLogs = initialAuditLogs.filter((log: any) => {
    if (auditTypeFilter !== "ALL" && log.changeType !== auditTypeFilter) return false;
    const q = auditSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      (log.targetUser?.name || "").toLowerCase().includes(q) ||
      (log.module || "").toLowerCase().includes(q) ||
      (log.action || "").toLowerCase().includes(q) ||
      (log.reason || "").toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-5">
      {/* Quick Overview Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => setActiveTab("users")}
          className="text-left bg-white border border-slate-200 hover:border-brand-300 rounded-2xl p-4 shadow-sm transition-all"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Team Accounts
            </span>
            <Users className="w-4 h-4 text-slate-500" />
          </div>
          <p className="text-xl font-bold text-slate-900 mt-1">{initialUsers.length}</p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            {staffCount} Staff • {adminCount} Admin
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("permissions")}
          className="text-left bg-white border border-slate-200 hover:border-brand-300 rounded-2xl p-4 shadow-sm transition-all"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Active Grants
            </span>
            <ShieldPlus className="w-4 h-4 text-brand-700" />
          </div>
          <p className="text-xl font-bold text-slate-900 mt-1">{totalGrantedPerms}</p>
          <p className="text-[11px] text-slate-500 mt-0.5">Across {ALL_MODULES.length} CRM modules</p>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("staff-access")}
          className="text-left bg-white border border-slate-200 hover:border-indigo-300 rounded-2xl p-4 shadow-sm transition-all"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Admin Visibility
            </span>
            <Eye className="w-4 h-4 text-indigo-600" />
          </div>
          <p className="text-sm font-bold text-slate-900 mt-1.5">Staff Access Control</p>
          <p className="text-[11px] text-slate-500 mt-0.5">Which Admin sees which Staff</p>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("audit")}
          className="text-left bg-white border border-slate-200 hover:border-slate-300 rounded-2xl p-4 shadow-sm transition-all"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Audit History
            </span>
            <History className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-xl font-bold text-slate-900 mt-1">{initialAuditLogs.length}</p>
          <p className="text-[11px] text-slate-500 mt-0.5">Recent permission changes</p>
        </button>
      </div>

      {/* Navigation Tabs */}
      <div className="bg-white border border-slate-200 rounded-2xl p-1.5 shadow-sm flex flex-wrap gap-1">
        {[
          { id: "users" as TabId, label: "Staff & Users", icon: Users },
          { id: "permissions" as TabId, label: "Assign Permissions", icon: ShieldPlus },
          { id: "staff-access" as TabId, label: "Admin-to-Staff Access", icon: Eye },
          { id: "audit" as TabId, label: "Audit Log", icon: History },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 min-w-[140px] inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                isActive
                  ? "bg-slate-900 text-white shadow-sm"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Global Status Banner */}
      {message && (
        <div
          className={`p-3.5 rounded-2xl flex items-center justify-between gap-3 text-xs font-medium border ${
            message.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-red-50 border-red-200 text-red-800"
          }`}
        >
          <div className="flex items-center gap-2.5">
            {message.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
            )}
            <span>{message.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setMessage(null)}
            className="text-slate-400 hover:text-slate-600"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* TAB 1: STAFF & USERS DIRECTORY + CREATE NEW STAFF */}
      {activeTab === "users" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left: Staff & Users Directory (7 cols) */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm sm:text-base font-bold text-slate-900">
                  Team Directory
                </h3>
                <p className="text-xs text-slate-500">
                  Click &ldquo;Permissions&rdquo; on any member to assign or review their access.
                </p>
              </div>
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl self-start">
                {(["ALL", "STAFF", "ADMIN", "SUPERADMIN"] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRoleFilter(r)}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-colors ${
                      roleFilter === r
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search by name, phone, email, or address..."
                className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-brand-600"
              />
            </div>

            <div className="space-y-2.5 max-h-[540px] overflow-y-auto pr-1">
              {filteredUsers.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                  No team members match your filter.
                </div>
              ) : (
                filteredUsers.map((u) => {
                  const isSuper = u.role === "SUPERADMIN";
                  const permCount = u.permissions?.length || 0;
                  return (
                    <div
                      key={u.id}
                      className="p-3.5 rounded-2xl border border-slate-200 hover:border-slate-300 bg-slate-50/50 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-sm text-slate-900">{u.name}</span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              isSuper
                                ? "bg-emerald-100 text-emerald-800 border border-emerald-200"
                                : u.role === "ADMIN"
                                  ? "bg-indigo-100 text-indigo-800 border border-indigo-200"
                                  : "bg-slate-200 text-slate-700"
                            }`}
                          >
                            {u.role}
                          </span>
                          {!isSuper && (
                            <span className="text-[10px] font-semibold text-brand-700 bg-brand-50 px-2 py-0.5 rounded-full border border-brand-100">
                              {permCount} permission{permCount === 1 ? "" : "s"}
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-600">
                          {u.phone && (
                            <span className="inline-flex items-center gap-1">
                              <Phone className="w-3 h-3 text-slate-400" />
                              {u.phone}
                            </span>
                          )}
                          {u.email && (
                            <span className="inline-flex items-center gap-1">
                              <Mail className="w-3 h-3 text-slate-400" />
                              {u.email}
                            </span>
                          )}
                          {u.address && (
                            <span className="inline-flex items-center gap-1 truncate max-w-xs">
                              <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                              {u.address}
                            </span>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setSelectedUserId(u.id);
                          setActiveTab("permissions");
                        }}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 hover:border-brand-600 hover:text-brand-700 text-xs font-semibold text-slate-700 shadow-xs transition-colors shrink-0"
                      >
                        <span>{isSuper ? "View Root" : "Permissions"}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Right: Create New Staff Form (5 cols) */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-sm">
            <div className="flex items-center gap-2 mb-2">
              <UserPlus className="w-5 h-5 text-brand-700" />
              <h3 className="text-sm sm:text-base font-bold text-slate-900">
                Create New Staff
              </h3>
            </div>
            <p className="text-xs text-slate-500 mb-4">
              New Staff and Admins start with <strong>zero permissions</strong> until you grant them.
            </p>

            <form onSubmit={handleCreateUser} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={userName}
                    onChange={(e) => setUserName(e.target.value)}
                    placeholder="e.g. Rahul Kumar"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-brand-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Phone Number *
                  </label>
                  <input
                    type="tel"
                    required
                    minLength={10}
                    value={userPhone}
                    onChange={(e) => setUserPhone(e.target.value)}
                    placeholder="e.g. +91-9876543210"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-brand-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Address *
                </label>
                <input
                  type="text"
                  required
                  minLength={3}
                  value={userAddress}
                  onChange={(e) => setUserAddress(e.target.value)}
                  placeholder="e.g. Bihar Sharif, Nalanda, Bihar"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-brand-600"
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
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-brand-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Initial Password *
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={userPassword}
                    onChange={(e) => setUserPassword(e.target.value)}
                    placeholder="Min 6 characters"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-brand-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Assigned Role *
                  </label>
                  <select
                    value={userRole}
                    onChange={(e) => setUserRole(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-brand-600"
                  >
                    <option value="STAFF">STAFF</option>
                    <option value="ADMIN">ADMIN</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                disabled={creatingUser}
                className="w-full py-2.5 px-4 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold transition-colors disabled:opacity-50 shadow"
              >
                {creatingUser ? "Creating Staff..." : "Create Staff"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* TAB 2: ASSIGN & INSPECT PERMISSIONS */}
      {activeTab === "permissions" && (
        <div className="space-y-5">
          {/* Step-by-Step Permission Builder */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 shadow-sm space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2.5">
                <ShieldPlus className="w-5 h-5 text-brand-700" />
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-slate-900">
                    Grant / Modify Permissions
                  </h3>
                  <p className="text-xs text-slate-500">
                    Pick a user, choose how much data they can see, then check modules &amp; actions.
                  </p>
                </div>
              </div>
              {activeItems.length > 0 && (
                <span className="px-3 py-1 rounded-full bg-brand-50 text-brand-700 border border-brand-200 text-xs font-bold self-start sm:self-auto">
                  {activeItems.length} action{activeItems.length === 1 ? "" : "s"} selected
                </span>
              )}
            </div>

            <form onSubmit={handleGrantPermission} className="space-y-5">
              {/* Step 1: User & Scope */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                <div className="lg:col-span-5">
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    1. Select Staff or Admin
                  </label>
                  <select
                    value={selectedUserId}
                    onChange={(e) => setSelectedUserId(e.target.value)}
                    className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:border-brand-600"
                  >
                    {initialUsers.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name} ({u.email || u.phone || "No email"}) — [{u.role}]
                      </option>
                    ))}
                  </select>
                </div>

                <div className="lg:col-span-7">
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    2. Data Visibility Scope (How much data can they access?)
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {SCOPE_OPTIONS.map((opt) => {
                      const active = selectedScope === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setSelectedScope(opt.value)}
                          className={`p-2.5 rounded-xl border text-left transition-all ${
                            active
                              ? "bg-slate-900 text-white border-slate-900 shadow-xs"
                              : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                          }`}
                        >
                          <div className="text-xs font-bold">{opt.title}</div>
                          <div
                            className={`text-[10px] mt-0.5 leading-tight ${
                              active ? "text-slate-300" : "text-slate-500"
                            }`}
                          >
                            {opt.desc}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {selectedUser?.role === "SUPERADMIN" ? (
                <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center gap-3 text-xs text-emerald-900">
                  <Lock className="w-5 h-5 text-emerald-700 shrink-0" />
                  <span>
                    <strong>{selectedUser.name}</strong> is a <strong>SUPERADMIN</strong> and already has unrestricted access to all {ALL_MODULES.length} modules. Select a Staff or Admin account above to assign permissions.
                  </span>
                </div>
              ) : (
                <>
                  {/* Step 2: Quick Templates */}
                  <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-3.5 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700">
                        <Sparkles className="w-3.5 h-3.5 text-brand-700" />
                        Quick Role Templates (One-Click Fill)
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedPairs({})}
                        className="text-[11px] font-semibold text-red-600 hover:underline"
                      >
                        Clear All
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {PRESET_BUNDLES.map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => applyPreset(preset)}
                          className="p-2.5 rounded-xl bg-white hover:bg-brand-50 border border-slate-200 hover:border-brand-300 text-left transition-colors"
                        >
                          <div className="text-xs font-bold text-slate-900">+ {preset.label}</div>
                          <div className="text-[10px] text-slate-500 mt-0.5">{preset.desc}</div>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Step 3: Grouped Module x Action Selector */}
                  <div className="space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <label className="text-xs font-bold text-slate-700">
                        3. Choose Modules &amp; Actions (Green = already active)
                      </label>
                      <div className="flex items-center gap-2">
                        <div className="relative flex-1 sm:w-64">
                          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
                          <input
                            type="text"
                            value={moduleSearch}
                            onChange={(e) => setModuleSearch(e.target.value)}
                            placeholder="Search module..."
                            className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-brand-600"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => setShowExtraActions((v) => !v)}
                          className="px-3 py-1.5 rounded-xl border border-slate-200 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 shrink-0"
                        >
                          {showExtraActions ? "Core Actions Only" : "+ Advanced Actions"}
                        </button>
                      </div>
                    </div>

                    <div className="max-h-96 overflow-y-auto border border-slate-200 rounded-2xl divide-y divide-slate-200 bg-slate-50/40">
                      {MODULE_GROUPS.map((grp) => {
                        const q = moduleSearch.trim().toLowerCase();
                        const visibleModules = grp.items.filter(
                          (m) =>
                            !q ||
                            m.label.toLowerCase().includes(q) ||
                            m.key.toLowerCase().includes(q)
                        );
                        if (visibleModules.length === 0) return null;

                        return (
                          <div key={grp.group} className="p-3 space-y-2.5">
                            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                              {grp.group}
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                              {visibleModules.map((mod) => {
                                const visibleActions = showExtraActions
                                  ? [...CORE_ACTIONS, ...EXTRA_ACTIONS]
                                  : CORE_ACTIONS;
                                const allCoreChecked = CORE_ACTIONS.every(
                                  (act) => selectedPairs[pairKey(mod.key, act)]
                                );
                                const existingPerms = (selectedUser?.permissions || []).filter(
                                  (p: any) => p.module === mod.key
                                );

                                return (
                                  <div
                                    key={mod.key}
                                    className="p-3 rounded-xl border border-slate-200 bg-white space-y-2"
                                  >
                                    <div className="flex items-center justify-between gap-2">
                                      <div className="min-w-0">
                                        <div className="flex items-center gap-1.5">
                                          <span className="text-xs font-bold text-slate-900 truncate">
                                            {mod.label}
                                          </span>
                                          {existingPerms.length > 0 && (
                                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold">
                                              {existingPerms.length} active
                                            </span>
                                          )}
                                        </div>
                                        <span className="text-[10px] font-mono text-slate-400">
                                          {mod.key}
                                        </span>
                                      </div>

                                      <button
                                        type="button"
                                        onClick={() => toggleModuleCore(mod.key, !allCoreChecked)}
                                        className="text-[11px] font-semibold text-brand-700 hover:underline shrink-0"
                                      >
                                        {allCoreChecked ? "Unselect Core" : "Select Core"}
                                      </button>
                                    </div>

                                    <div className="flex flex-wrap gap-1.5">
                                      {visibleActions.map((act) => {
                                        const checked = !!selectedPairs[pairKey(mod.key, act)];
                                        const alreadyHas = existingPerms.some(
                                          (p: any) => p.action === act
                                        );
                                        return (
                                          <button
                                            key={act}
                                            type="button"
                                            aria-pressed={checked}
                                            onClick={() => togglePair(mod.key, act)}
                                            className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[10px] font-semibold cursor-pointer select-none transition-colors ${
                                              checked
                                                ? "bg-brand-700 text-white border-brand-700"
                                                : alreadyHas
                                                  ? "bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100"
                                                  : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                                            }`}
                                          >
                                            <span>{act}</span>
                                          </button>
                                        );
                                      })}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Step 4: Audit Reason & Submit */}
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end pt-1">
                    <div className="sm:col-span-8 space-y-1.5">
                      <div className="flex items-center justify-between flex-wrap gap-1">
                        <label className="text-xs font-bold text-slate-700">
                          4. Audit Reason (Required)
                        </label>
                        <div className="flex flex-wrap gap-1.5">
                          {["Standard role onboarding", "Operational access update"].map(
                            (quickReason) => (
                              <button
                                key={quickReason}
                                type="button"
                                onClick={() => setAuditReason(quickReason)}
                                className="px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-[10px] text-slate-600 font-medium"
                              >
                                + {quickReason}
                              </button>
                            )
                          )}
                        </div>
                      </div>
                      <input
                        type="text"
                        required
                        minLength={5}
                        value={auditReason}
                        onChange={(e) => setAuditReason(e.target.value)}
                        placeholder="e.g. Field dispatch lead for Nalanda district (min 5 chars)"
                        className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-brand-600"
                      />
                    </div>

                    <div className="sm:col-span-4">
                      <button
                        type="submit"
                        disabled={grantingPermission || activeItems.length === 0}
                        className="w-full py-2.5 px-4 bg-brand-700 hover:bg-brand-600 text-white rounded-xl text-xs font-semibold transition-colors disabled:opacity-50 shadow"
                      >
                        {grantingPermission
                          ? "Saving..."
                          : `Save (${activeItems.length}) Permission${activeItems.length === 1 ? "" : "s"}`}
                      </button>
                    </div>
                  </div>
                </>
              )}
            </form>
          </div>

          {/* Current Active Permissions for Selected User */}
          {selectedUser && (
            <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 shadow-sm space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-slate-900">
                    Current Permissions for {selectedUser.name}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Role: <strong>{selectedUser.role}</strong> •{" "}
                    {selectedUser.role === "SUPERADMIN"
                      ? "All 27 modules unlocked (Root)"
                      : `${selectedUser.permissions?.length || 0} explicit permission(s) granted`}
                  </p>
                </div>
              </div>

              {selectedUser.role === "SUPERADMIN" ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                  {ALL_MODULES.map((m) => (
                    <div
                      key={m.key}
                      className="bg-emerald-50/70 border border-emerald-200 p-2.5 rounded-xl text-[11px] flex items-center justify-between"
                    >
                      <span className="font-semibold text-slate-800 truncate">{m.label}</span>
                      <span className="text-[10px] font-black text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded ml-1 shrink-0">
                        ALL
                      </span>
                    </div>
                  ))}
                </div>
              ) : selectedUser.permissions?.length === 0 ? (
                <div className="p-6 rounded-2xl bg-slate-50 text-slate-500 text-xs text-center border border-dashed border-slate-200">
                  No explicit permissions granted yet. Use the form above to assign permissions.
                </div>
              ) : (
                <div className="overflow-x-auto">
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
                          <td className="py-2.5 px-3 text-brand-800 font-mono font-medium">
                            {p.action}
                          </td>
                          <td className="py-2.5 px-3">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">
                              {p.scope}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                setRevokeReason("");
                                setRevokeTarget({
                                  userId: selectedUser.id,
                                  userName: selectedUser.name,
                                  module: p.module,
                                  action: p.action,
                                });
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-red-600 hover:bg-red-50 rounded-lg text-[11px] font-semibold transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Revoke</span>
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: ADMIN-TO-STAFF DATA VISIBILITY */}
      {activeTab === "staff-access" && <StaffAccessManager users={initialUsers} />}

      {/* TAB 4: PERMISSION AUDIT LOG */}
      {activeTab === "audit" && (
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <History className="w-5 h-5 text-slate-700" />
              <div>
                <h3 className="text-sm sm:text-base font-bold text-slate-900">
                  Permission Audit Trail
                </h3>
                <p className="text-xs text-slate-500">
                  Tamper-evident log of all permission grants, modifications, and revocations.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl self-start">
              {(["ALL", "GRANT", "MODIFY", "REVOKE"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setAuditTypeFilter(t)}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-colors ${
                    auditTypeFilter === t
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={auditSearch}
              onChange={(e) => setAuditSearch(e.target.value)}
              placeholder="Search audit log by user, module, action, or reason..."
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-brand-600"
            />
          </div>

          {filteredAuditLogs.length === 0 ? (
            <p className="text-xs text-slate-400 italic py-4 text-center">
              No matching permission audit records found.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 uppercase tracking-wider">
                    <th className="py-2.5 px-3">Timestamp</th>
                    <th className="py-2.5 px-3">Target User</th>
                    <th className="py-2.5 px-3">Type</th>
                    <th className="py-2.5 px-3">Module &amp; Action</th>
                    <th className="py-2.5 px-3">Scope Change</th>
                    <th className="py-2.5 px-3">Reason</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredAuditLogs.map((log: any) => (
                    <tr key={log.id} className="hover:bg-slate-50">
                      <td className="py-2.5 px-3 text-slate-500 text-[11px] whitespace-nowrap">
                        {new Date(log.createdAt).toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3 font-medium text-slate-800">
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
                      <td className="py-2.5 px-3 text-slate-900 font-mono text-[11px] font-semibold">
                        {log.module} • {log.action}
                      </td>
                      <td className="py-2.5 px-3 text-slate-600 font-mono text-[11px]">
                        {log.previousScope || "NONE"} &rarr; {log.newScope || "NONE"}
                      </td>
                      <td className="py-2.5 px-3 text-slate-600 italic">&quot;{log.reason}&quot;</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Inline Revoke Confirmation Modal */}
      {revokeTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-md p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-red-700">
                <Shield className="w-4 h-4" />
                <h4 className="text-sm font-bold">Revoke Permission</h4>
              </div>
              <button
                type="button"
                onClick={() => setRevokeTarget(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600">
              Revoking <strong>{revokeTarget.action}</strong> on{" "}
              <strong>{revokeTarget.module}</strong> for{" "}
              <strong>{revokeTarget.userName}</strong>.
            </p>

            <form onSubmit={handleConfirmRevoke} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Mandatory Audit Reason (min 5 chars)
                </label>
                <input
                  type="text"
                  required
                  minLength={5}
                  value={revokeReason}
                  onChange={(e) => setRevokeReason(e.target.value)}
                  placeholder="e.g. Role changed to field-only"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-red-500"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRevokeTarget(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={revoking}
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-semibold disabled:opacity-50"
                >
                  {revoking ? "Revoking..." : "Confirm Revoke"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
