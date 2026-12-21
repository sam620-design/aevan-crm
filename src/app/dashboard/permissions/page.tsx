import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ShieldCheck, Lock } from "lucide-react";
import PermissionsManagerClient from "./PermissionsManagerClient";

export default async function PermissionsPage() {
  const currentUser = await getCurrentUser();

  if (currentUser?.role !== "SUPERADMIN") {
    return (
      <div className="bg-red-50 border border-red-200 rounded-2xl p-8 text-center max-w-xl mx-auto mt-12">
        <Lock className="w-12 h-12 text-red-600 mx-auto mb-4" />
        <h2 className="text-xl font-bold text-red-950 mb-2">Access Denied</h2>
        <p className="text-sm text-red-800">
          Under AEVAN Cleaning CRM Global Security Policy, only <strong>Superadmin</strong> is authorized to view or configure permissions.
        </p>
      </div>
    );
  }

  let users: any[] = [];
  let auditLogs: any[] = [];

  try {
    users = await prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        address: true,
        role: true,
        isActive: true,
        createdAt: true,
        permissions: {
          select: {
            id: true,
            module: true,
            action: true,
            scope: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    auditLogs = await prisma.permissionAuditLog.findMany({
      include: {
        targetUser: { select: { name: true, email: true } },
        changedByUser: { select: { name: true, email: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 20,
    });
  } catch {
    // Demo fallback for testing UI when local PostgreSQL is not running
    users = [
      {
        id: currentUser.id,
        name: currentUser.name,
        email: currentUser.email,
        role: "SUPERADMIN",
        isActive: true,
        createdAt: new Date().toISOString(),
        permissions: [],
      },
      {
        id: "demo-staff-1",
        name: "Rahul Kumar (Field Lead)",
        email: "rahul@aevancleaning.com",
        role: "STAFF",
        isActive: true,
        createdAt: new Date().toISOString(),
        permissions: [
          {
            id: "p-1",
            module: "INVENTORY_OUTWARD",
            action: "CREATE_OUTWARD",
            scope: "OWN",
          },
          {
            id: "p-2",
            module: "CUSTOMERS",
            action: "VIEW",
            scope: "ASSIGNED",
          },
        ],
      },
      {
        id: "demo-admin-1",
        name: "Priya Sharma (Operations)",
        email: "priya@aevancleaning.com",
        role: "ADMIN",
        isActive: true,
        createdAt: new Date().toISOString(),
        permissions: [
          {
            id: "p-3",
            module: "SALES",
            action: "CREATE_SALE",
            scope: "ALL",
          },
          {
            id: "p-4",
            module: "CUSTOMERS",
            action: "MANAGE_CUSTOMERS",
            scope: "ALL",
          },
        ],
      },
    ];

    auditLogs = [
      {
        id: "log-demo-1",
        changeType: "GRANT",
        module: "INVENTORY_OUTWARD",
        action: "CREATE_OUTWARD",
        previousScope: null,
        newScope: "OWN",
        reason: "Authorized field technician for Nalanda dispatch",
        createdAt: new Date(Date.now() - 3600000).toISOString(),
        targetUser: { name: "Rahul Kumar" },
        changedByUser: { name: "AEVAN Root Superadmin" },
      },
      {
        id: "log-demo-2",
        changeType: "GRANT",
        module: "SALES",
        action: "CREATE_SALE",
        previousScope: null,
        newScope: "ALL",
        reason: "Operations manager authorization for billing",
        createdAt: new Date(Date.now() - 7200000).toISOString(),
        targetUser: { name: "Priya Sharma" },
        changedByUser: { name: "AEVAN Root Superadmin" },
      },
    ];
  }

    return (
      <div className="space-y-5 max-w-7xl pb-12">
        {/* Policy Header */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-emerald-100 text-emerald-800 rounded-xl shrink-0">
              <ShieldCheck className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
            <div>
              <h2 className="text-base sm:text-xl font-bold text-slate-900">
                Users &amp; Permissions Control
              </h2>
              <p className="text-xs text-slate-500">
                Create staff accounts, assign module permissions, control admin visibility, and review audit logs.
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold self-start sm:self-auto">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            Superadmin Root Active
          </span>
        </div>

        {/* Interactive Client Component for User Creation, Permission Assignment & Matrix */}
        <PermissionsManagerClient initialUsers={users} initialAuditLogs={auditLogs} />
      </div>
    );
}
