import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { hasPermission, isSuperadmin } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import {
  ActionName,
  ExpenseStatus,
  FollowUpStatus,
  ModuleName,
  PaymentStatus,
  Role,
  ServiceStatus,
} from "@prisma/client";

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const canView =
      isSuperadmin(user) ||
      (await hasPermission(user, ModuleName.REPORTS, ActionName.VIEW)) ||
      (await hasPermission(user, ModuleName.REPORTS, ActionName.VIEW_REPORTS));

    if (!canView) {
      return NextResponse.json(
        { error: "Forbidden: You do not have permission to view performance reports." },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(req.url);
    const startDateParam = searchParams.get("startDate");
    const endDateParam = searchParams.get("endDate");
    const roleFilter = searchParams.get("role") || "ALL";
    const userIdFilter = searchParams.get("userId") || "";

    // Build inclusive date filter if provided
    const dateFilter: { gte?: Date; lte?: Date } | undefined =
      startDateParam || endDateParam
        ? {
            ...(startDateParam ? { gte: new Date(`${startDateParam}T00:00:00.000Z`) } : {}),
            ...(endDateParam ? { lte: new Date(`${endDateParam}T23:59:59.999Z`) } : {}),
          }
        : undefined;

    // Fetch users matching role/userId filter
    const userWhere: any = { isActive: true };
    if (roleFilter === "ADMIN") userWhere.role = Role.ADMIN;
    else if (roleFilter === "STAFF") userWhere.role = Role.STAFF;
    else if (roleFilter === "SUPERADMIN") userWhere.role = Role.SUPERADMIN;
    if (userIdFilter) userWhere.id = userIdFilter;

    const [users, sales, payments, services, customers, followUps, expenses] =
      await Promise.all([
        prisma.user.findMany({
          where: userWhere,
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            role: true,
            createdAt: true,
          },
          orderBy: [{ role: "asc" }, { name: "asc" }],
        }),
        prisma.sale.findMany({
          where: dateFilter ? { saleDate: dateFilter } : undefined,
          select: {
            id: true,
            grandTotal: true,
            paidAmount: true,
            balanceAmount: true,
            isFinalized: true,
            createdById: true,
            finalizedById: true,
            saleDate: true,
          },
        }),
        prisma.payment.findMany({
          where: {
            status: { not: PaymentStatus.REVERSED },
            ...(dateFilter ? { receivedAt: dateFilter } : {}),
          },
          select: {
            id: true,
            amount: true,
            createdById: true,
            receivedAt: true,
          },
        }),
        prisma.cleaningService.findMany({
          where: dateFilter ? { scheduledDate: dateFilter } : undefined,
          select: {
            id: true,
            status: true,
            estimatedPrice: true,
            finalPrice: true,
            billingStatus: true,
            assignedStaffId: true,
            createdById: true,
            scheduledDate: true,
          },
        }),
        prisma.customer.findMany({
          where: dateFilter ? { createdAt: dateFilter } : undefined,
          select: {
            id: true,
            createdById: true,
            assignedToId: true,
          },
        }),
        prisma.followUp.findMany({
          where: dateFilter ? { scheduledDate: dateFilter } : undefined,
          select: {
            id: true,
            status: true,
            assignedToId: true,
            createdById: true,
          },
        }),
        prisma.expense.findMany({
          where: {
            status: { in: [ExpenseStatus.APPROVED, ExpenseStatus.POSTED] },
            ...(dateFilter ? { expenseDate: dateFilter } : {}),
          },
          select: {
            id: true,
            totalAmount: true,
            createdById: true,
          },
        }),
      ]);

    // 1. Company-Wide Totals
    const finalizedSales = sales.filter((s) => s.isFinalized);
    const totalSalesRevenue = finalizedSales.reduce(
      (sum, s) => sum + Number(s.grandTotal || 0),
      0
    );
    const totalPendingDue = finalizedSales.reduce(
      (sum, s) => sum + Number(s.balanceAmount || 0),
      0
    );
    const totalPaymentsCollected = payments.reduce(
      (sum, p) => sum + Number(p.amount || 0),
      0
    );
    const totalExpenses = expenses.reduce(
      (sum, e) => sum + Number(e.totalAmount || 0),
      0
    );

    const completedServices = services.filter(
      (s) => s.status === ServiceStatus.COMPLETED
    );
    const cancelledServices = services.filter(
      (s) => s.status === ServiceStatus.CANCELLED
    );
    const activeServices = services.filter(
      (s) =>
        s.status === ServiceStatus.SCHEDULED ||
        s.status === ServiceStatus.ARRIVED ||
        s.status === ServiceStatus.IN_PROGRESS ||
        s.status === ServiceStatus.RESCHEDULED
    );
    const serviceRevenue = completedServices.reduce(
      (sum, s) => sum + Number(s.finalPrice ?? s.estimatedPrice ?? 0),
      0
    );
    const serviceCompletionRate =
      services.length > 0
        ? Math.round((completedServices.length / services.length) * 100)
        : 0;

    const completedFollowUps = followUps.filter(
      (f) => f.status === FollowUpStatus.COMPLETED
    ).length;

    // 2. Per-User (Superadmin, Admin, Staff) Performance Breakdown
    const memberPerformance = users.map((u) => {
      const userSales = finalizedSales.filter(
        (s) => s.createdById === u.id || s.finalizedById === u.id
      );
      const userSalesRevenue = userSales.reduce(
        (sum, s) => sum + Number(s.grandTotal || 0),
        0
      );
      const userPayments = payments.filter((p) => p.createdById === u.id);
      const userCollected = userPayments.reduce(
        (sum, p) => sum + Number(p.amount || 0),
        0
      );

      const assignedJobs = services.filter((s) => s.assignedStaffId === u.id);
      const createdJobs = services.filter((s) => s.createdById === u.id);
      const completedJobs = assignedJobs.filter(
        (s) => s.status === ServiceStatus.COMPLETED
      );
      const jobRevenue = completedJobs.reduce(
        (sum, s) => sum + Number(s.finalPrice ?? s.estimatedPrice ?? 0),
        0
      );
      const jobCompletionRate =
        assignedJobs.length > 0
          ? Math.round((completedJobs.length / assignedJobs.length) * 100)
          : 0;

      const customersAdded = customers.filter((c) => c.createdById === u.id).length;
      const userFollowUps = followUps.filter((f) => f.assignedToId === u.id);
      const userFollowUpsCompleted = userFollowUps.filter(
        (f) => f.status === FollowUpStatus.COMPLETED
      ).length;

      return {
        id: u.id,
        name: u.name,
        email: u.email,
        phone: u.phone,
        role: u.role,
        salesCount: userSales.length,
        salesRevenue: Math.round(userSalesRevenue * 100) / 100,
        paymentsCount: userPayments.length,
        paymentsCollected: Math.round(userCollected * 100) / 100,
        jobsAssigned: assignedJobs.length,
        jobsCreated: createdJobs.length,
        jobsCompleted: completedJobs.length,
        jobCompletionRate,
        jobRevenue: Math.round(jobRevenue * 100) / 100,
        customersAdded,
        followUpsTotal: userFollowUps.length,
        followUpsCompleted: userFollowUpsCompleted,
      };
    });

    // 3. Daily Trend (Sales + Collections + Jobs)
    const trendMap: Record<
      string,
      { date: string; salesRevenue: number; collected: number; jobsCompleted: number }
    > = {};

    const ensureDay = (d: Date) => {
      const key = new Date(d).toISOString().split("T")[0];
      if (!trendMap[key]) {
        trendMap[key] = { date: key, salesRevenue: 0, collected: 0, jobsCompleted: 0 };
      }
      return trendMap[key];
    };

    finalizedSales.forEach((s) => {
      ensureDay(s.saleDate).salesRevenue += Number(s.grandTotal || 0);
    });
    payments.forEach((p) => {
      ensureDay(p.receivedAt).collected += Number(p.amount || 0);
    });
    completedServices.forEach((s) => {
      ensureDay(s.scheduledDate).jobsCompleted += 1;
    });

    const dailyTrend = Object.values(trendMap)
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-14);

    return NextResponse.json({
      success: true,
      filters: {
        startDate: startDateParam || null,
        endDate: endDateParam || null,
        role: roleFilter,
        userId: userIdFilter || null,
      },
      company: {
        totalSalesCount: finalizedSales.length,
        draftSalesCount: sales.length - finalizedSales.length,
        totalSalesRevenue: Math.round(totalSalesRevenue * 100) / 100,
        totalPaymentsCollected: Math.round(totalPaymentsCollected * 100) / 100,
        totalPendingDue: Math.round(totalPendingDue * 100) / 100,
        totalExpenses: Math.round(totalExpenses * 100) / 100,
        netCashflow: Math.round((totalPaymentsCollected - totalExpenses) * 100) / 100,
        totalJobs: services.length,
        completedJobs: completedServices.length,
        activeJobs: activeServices.length,
        cancelledJobs: cancelledServices.length,
        serviceCompletionRate,
        serviceRevenue: Math.round(serviceRevenue * 100) / 100,
        customersAdded: customers.length,
        followUpsTotal: followUps.length,
        followUpsCompleted: completedFollowUps,
      },
      members: memberPerformance,
      dailyTrend,
    });
  } catch (error: any) {
    console.error("GET /api/reports/performance error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to load performance report" },
      { status: 500 }
    );
  }
}
