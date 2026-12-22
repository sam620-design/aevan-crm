import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser, hashPassword } from "@/lib/auth";
import { hasPermission, isSuperadmin } from "@/lib/permissions";
import { getAuthorizedStaffIdsForUser } from "@/lib/services/staff-access.service";
import { prisma } from "@/lib/prisma";
import { ActionName, ModuleName, Role } from "@prisma/client";

const createUserSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters"),
  email: z.string().trim().email("Invalid email address").optional().nullable().or(z.literal("")),
  password: z.string().min(6, "Password must be at least 6 characters"),
  phone: z.string().trim().min(10, "Phone number must be at least 10 digits"),
  address: z.string().trim().min(3, "Address must be at least 3 characters"),
  role: z.enum([Role.ADMIN, Role.STAFF]).default(Role.STAFF),
});

export async function GET() {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (isSuperadmin(currentUser)) {
      const users = await prisma.user.findMany({
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          address: true,
          role: true,
          isActive: true,
          createdAt: true,
          _count: {
            select: { permissions: true },
          },
        },
        orderBy: { createdAt: "desc" },
      });

      return NextResponse.json({ users });
    }

    // Non-Superadmin: must have explicit permission on USER_PERMISSIONS, SERVICES, or FOLLOWUPS_TASKS
    const canViewUsers =
      (await hasPermission(currentUser, ModuleName.USER_PERMISSIONS, ActionName.VIEW)) ||
      (await hasPermission(currentUser, ModuleName.SERVICES, ActionName.VIEW)) ||
      (await hasPermission(currentUser, ModuleName.SERVICES, ActionName.ASSIGN)) ||
      (await hasPermission(currentUser, ModuleName.FOLLOWUPS_TASKS, ActionName.VIEW));

    if (!canViewUsers || currentUser.role !== Role.ADMIN) {
      return NextResponse.json(
        { error: "Forbidden: Insufficient permissions to view users." },
        { status: 403 }
      );
    }

    // Admin sees only Superadmin-authorized staff members (via StaffAccessGrant)
    const authorizedIds = await getAuthorizedStaffIdsForUser(currentUser);
    const users = await prisma.user.findMany({
      where: {
        isActive: true,
        id: { in: authorizedIds || [currentUser.id] },
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        isActive: true,
      },
      orderBy: { name: "asc" },
    });

    return NextResponse.json({ users });
  } catch (error) {
    console.error("GET users error:", error);
    return NextResponse.json({ error: "Failed to fetch users" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!isSuperadmin(currentUser)) {
      return NextResponse.json(
        { error: "Forbidden: Only Superadmin can create new system accounts." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const parseResult = createUserSchema.safeParse(body);

    if (!parseResult.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parseResult.error.errors },
        { status: 400 }
      );
    }

    const { name, email, password, phone, address, role } = parseResult.data;
    const normalizedEmail = email && email.trim() ? email.toLowerCase().trim() : null;

    if (normalizedEmail) {
      const existing = await prisma.user.findUnique({
        where: { email: normalizedEmail },
      });

      if (existing) {
        return NextResponse.json({ error: "A user with this email already exists" }, { status: 409 });
      }
    }

    const passwordHash = await hashPassword(password);

    const newUser = await prisma.user.create({
      data: {
        name,
        email: normalizedEmail,
        passwordHash,
        phone,
        address,
        role,
        isActive: true,
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        address: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    });

    return NextResponse.json({ success: true, user: newUser }, { status: 201 });
  } catch (error) {
    console.error("POST user error:", error);
    return NextResponse.json({ error: "Failed to create user" }, { status: 500 });
  }
}
