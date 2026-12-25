import { prisma } from "../prisma";
import { SessionUser } from "../auth";
import {
  Role,
  ModuleName,
  ActionName,
  Prisma,
  ServiceStatus,
  ServiceCategory,
  ServiceBillingStatus,
  StaffAccessType,
  AllocationType,
  LedgerEntryType,
  PaymentMethod,
  PaymentStatus,
  PaymentVerificationStatus,
  SaleApprovalStatus,
  SalePaymentStatus,
} from "@prisma/client";
import { hasPermission } from "../permissions";
import { getPaymentReceiptDocument, round2 } from "./payment.service";
import { generateUniqueSaleNumber } from "./sale.service";
import {
  canUserAccessStaffData,
  getAuthorizedStaffIdsForUser,
} from "./staff-access.service";
import { logAuditEvent } from "../audit";

export interface CreateServiceInput {
  customerId?: string | null;
  customerName: string;
  customerPhone: string;
  customerEmail?: string | null;
  serviceAddress: string;
  propertyType?: string | null;
  propertySize?: string | null;
  locationId?: string | null;
  category?: ServiceCategory;
  customCategory?: string | null;
  requirements?: string | null;
  scheduledDate: string | Date;
  timeSlot?: string | null;
  assignedStaffId?: string | null;
  estimatedPrice?: number;
}

export interface UpdateServiceStatusInput {
  status: ServiceStatus;
  reason?: string | null;
  finalPrice?: number | null;
  completionNotes?: string | null;
  beforePhotos?: string[];
  afterPhotos?: string[];
  materialsUsed?: any;
  followUpDate?: string | Date | null;
  paymentOption?: "FULL" | "PARTIAL" | "DUE";
  paidAmount?: number;
  paymentMethod?: PaymentMethod;
  referenceNumber?: string | null;
}

/**
 * Valid lifecycle transitions for cleaning services:
 * SCHEDULED -> ARRIVED -> IN_PROGRESS -> COMPLETED
 * Supports RESCHEDULED and CANCELLED
 */
const VALID_STATUS_TRANSITIONS: Record<ServiceStatus, ServiceStatus[]> = {
  SCHEDULED: [ServiceStatus.ARRIVED, ServiceStatus.RESCHEDULED, ServiceStatus.CANCELLED],
  ARRIVED: [ServiceStatus.IN_PROGRESS, ServiceStatus.CANCELLED],
  IN_PROGRESS: [ServiceStatus.COMPLETED, ServiceStatus.CANCELLED],
  RESCHEDULED: [ServiceStatus.SCHEDULED, ServiceStatus.ARRIVED, ServiceStatus.CANCELLED],
  COMPLETED: [], // Terminal state
  CANCELLED: [], // Terminal state
};

/**
 * Creates a new cleaning service job with atomic monotonic number sequencing.
 */
export async function createCleaningService(
  caller: SessionUser,
  data: CreateServiceInput
) {
  // Server-side authorization check
  const isAuthorized = await hasPermission(caller, ModuleName.SERVICES, ActionName.CREATE);
  if (!isAuthorized) {
    throw new Error("UNAUTHORIZED: Missing permission to create services");
  }

  // If assigning staff member, verify caller's operational assignment rights
  if (data.assignedStaffId && data.assignedStaffId !== caller.id) {
    const canAssign = await canUserAccessStaffData(
      caller,
      data.assignedStaffId,
      StaffAccessType.MANAGEMENT_ASSIGNMENT
    );
    if (!canAssign) {
      throw new Error("FORBIDDEN: You are not authorized to assign this staff member");
    }
  }

  // Atomic transactional number generation
  return prisma.$transaction(async (tx) => {
    const config = await tx.companyConfig.upsert({
      where: { id: "default" },
      update: { nextServiceNumber: { increment: 1 } },
      create: { id: "default", nextServiceNumber: 1002 },
    });

    const prefix = config.servicePrefix || "SRV-";
    const nextNum = (config.nextServiceNumber || 1001) - 1;
    const serviceNumber = `${prefix}${String(nextNum).padStart(6, "0")}`;

    const service = await tx.cleaningService.create({
      data: {
        serviceNumber,
        customerId: data.customerId || null,
        customerName: data.customerName,
        customerPhone: data.customerPhone,
        customerEmail: data.customerEmail || null,
        serviceAddress: data.serviceAddress,
        propertyType: data.propertyType || "Residential",
        propertySize: data.propertySize || null,
        locationId: data.locationId || null,
        category: data.category || ServiceCategory.DEEP_CLEANING,
        customCategory: data.customCategory || null,
        requirements: data.requirements || null,
        scheduledDate: new Date(data.scheduledDate),
        timeSlot: data.timeSlot || null,
        assignedStaffId: data.assignedStaffId || null,
        createdById: caller.id,
        status: ServiceStatus.SCHEDULED,
        estimatedPrice: data.estimatedPrice || 0,
        billingStatus: ServiceBillingStatus.UNBILLED,
      },
      include: {
        customer: true,
        assignedStaff: { select: { id: true, name: true, email: true, phone: true } },
        createdBy: { select: { id: true, name: true, email: true } },
      },
    });

    await logAuditEvent({
      userId: caller.id,
      action: "CREATE_SERVICE",
      entityType: "CleaningService",
      entityId: service.id,
      newState: {
        serviceNumber: service.serviceNumber,
        category: service.category,
        assignedStaffId: service.assignedStaffId,
        scheduledDate: service.scheduledDate,
      },
    });

    return service;
  });
}

/**
 * Lists cleaning service jobs with strict staff-level data isolation.
 */
export async function getCleaningServices(
  caller: SessionUser,
  filters: {
    status?: ServiceStatus;
    category?: ServiceCategory;
    staffId?: string;
    customerId?: string;
    search?: string;
    startDate?: string;
    endDate?: string;
    limit?: number;
    offset?: number;
  } = {}
) {
  const isAuthorized = await hasPermission(caller, ModuleName.SERVICES, ActionName.VIEW);
  if (!isAuthorized) {
    throw new Error("UNAUTHORIZED: Missing permission to view services");
  }

  // 1. Resolve authorized Staff IDs for the caller
  const authorizedStaffIds = await getAuthorizedStaffIdsForUser(caller);

  // 2. Build where clause enforcing strict staff-level data boundaries
  const andConditions: any[] = [];

  if (caller.role === Role.STAFF) {
    // Staff strictly see ONLY cleaning services assigned to them
    andConditions.push({ assignedStaffId: caller.id });
  } else if (authorizedStaffIds !== null) {
    // Admin sees services assigned to their authorized staff or created by themselves
    andConditions.push({
      OR: [
        { assignedStaffId: { in: authorizedStaffIds } },
        { createdById: caller.id },
      ],
    });
  }

  // If a specific staffId filter was requested, verify caller has access to that staff
  if (filters.staffId) {
    if (caller.role === Role.STAFF && filters.staffId !== caller.id) {
      throw new Error("FORBIDDEN: You do not have access to this staff member's records");
    }
    if (authorizedStaffIds !== null && !authorizedStaffIds.includes(filters.staffId)) {
      throw new Error("FORBIDDEN: You do not have access to this staff member's records");
    }
    andConditions.push({ assignedStaffId: filters.staffId });
  }

  if (filters.status) andConditions.push({ status: filters.status });
  if (filters.category) andConditions.push({ category: filters.category });
  if (filters.customerId) andConditions.push({ customerId: filters.customerId });

  if (filters.startDate || filters.endDate) {
    const dateFilter: any = {};
    if (filters.startDate) dateFilter.gte = new Date(filters.startDate);
    if (filters.endDate) dateFilter.lte = new Date(filters.endDate);
    andConditions.push({ scheduledDate: dateFilter });
  }

  if (filters.search) {
    andConditions.push({
      OR: [
        { serviceNumber: { contains: filters.search, mode: "insensitive" } },
        { customerName: { contains: filters.search, mode: "insensitive" } },
        { customerPhone: { contains: filters.search, mode: "insensitive" } },
        { serviceAddress: { contains: filters.search, mode: "insensitive" } },
      ],
    });
  }

  const where: any = andConditions.length > 0 ? { AND: andConditions } : {};

  try {
    const [items, total] = await Promise.all([
      prisma.cleaningService.findMany({
        where,
        include: {
          customer: { select: { id: true, name: true, phone: true } },
          assignedStaff: { select: { id: true, name: true, email: true, phone: true } },
          createdBy: { select: { id: true, name: true, email: true } },
        },
        orderBy: { scheduledDate: "asc" },
        take: filters.limit || 50,
        skip: filters.offset || 0,
      }),
      prisma.cleaningService.count({ where }),
    ]);

    return { items, total };
  } catch (error: any) {
    console.error("Error in getCleaningServices:", error);
    if (error.message?.includes("does not exist") || error.code === "P2021") {
      return { items: [], total: 0 };
    }
    throw error;
  }
}

/**
 * IDOR-safe fetch of a single cleaning service record.
 */
export async function getCleaningServiceById(
  caller: SessionUser,
  id: string
) {
  const isAuthorized = await hasPermission(caller, ModuleName.SERVICES, ActionName.VIEW);
  if (!isAuthorized) {
    throw new Error("UNAUTHORIZED: Missing permission to view services");
  }

  const service = await prisma.cleaningService.findUnique({
    where: { id },
    include: {
      customer: true,
      location: true,
      assignedStaff: { select: { id: true, name: true, email: true, phone: true } },
      createdBy: { select: { id: true, name: true, email: true } },
      sale: true,
    },
  });

  if (!service) {
    throw new Error("Service record not found");
  }

  // IDOR check: Superadmin has universal bypass
  if (caller.role === Role.STAFF) {
    if (service.assignedStaffId !== caller.id) {
      throw new Error("FORBIDDEN: You are not authorized to view this service job");
    }
  } else if (caller.role !== Role.SUPERADMIN) {
    const isOwner = service.createdById === caller.id;
    const isAssigned = service.assignedStaffId === caller.id;
    let isSupervised = false;

    if (service.assignedStaffId) {
      isSupervised = await canUserAccessStaffData(
        caller,
        service.assignedStaffId,
        StaffAccessType.VIEW
      );
    }

    if (!isOwner && !isAssigned && !isSupervised) {
      throw new Error("FORBIDDEN: You are not authorized to view this service job");
    }
  }

  return service;
}

export async function recordServicePaymentInTx(
  tx: Prisma.TransactionClient,
  user: SessionUser,
  service: {
    id: string;
    serviceNumber: string;
    category: ServiceCategory;
    customerId: string | null;
    customerName: string;
    customerPhone: string;
    customerEmail: string | null;
    serviceAddress: string;
    estimatedPrice: any;
    finalPrice: any;
    saleId: string | null;
  },
  input: {
    amount: number;
    paymentMethod: PaymentMethod;
    referenceNumber?: string | null;
    notes?: string | null;
  }
) {
  const payAmount = round2(input.amount);
  if (payAmount <= 0) throw new Error("Payment amount must be greater than zero.");

  // 1. Ensure Customer exists
  let customerId = service.customerId;
  if (!customerId) {
    const existingCustomer = await tx.customer.findFirst({
      where: { phone: service.customerPhone },
    });
    if (existingCustomer) {
      customerId = existingCustomer.id;
    } else {
      const count = await tx.customer.count();
      let codeNum = 1001 + count;
      let customerCode = `CUST-${String(codeNum).padStart(4, "0")}`;
      while (await tx.customer.findUnique({ where: { customerCode } })) {
        codeNum++;
        customerCode = `CUST-${String(codeNum).padStart(4, "0")}`;
      }
      const createdCustomer = await tx.customer.create({
        data: {
          customerCode,
          name: service.customerName,
          phone: service.customerPhone,
          email: service.customerEmail || null,
          billingAddress: service.serviceAddress,
          shippingAddress: service.serviceAddress,
          createdById: user.id,
        },
      });
      customerId = createdCustomer.id;
    }
  }

  // 2. Ensure Sale / Invoice exists for this Cleaning Service
  let sale = service.saleId
    ? await tx.sale.findUnique({ where: { id: service.saleId } })
    : null;

  if (!sale) {
    const saleNumber = await generateUniqueSaleNumber(tx);
    const config = await tx.companyConfig.upsert({
      where: { id: "default" },
      update: { nextInvoiceNumber: { increment: 1 } },
      create: { id: "default", nextInvoiceNumber: 1002 },
    });

    let invNum = (config.nextInvoiceNumber || 1001) - 1;
    const invPrefix = config.invoicePrefix || "INV-";
    let invoiceNumber = `${invPrefix}${String(invNum).padStart(4, "0")}`;
    while (await tx.sale.findUnique({ where: { invoiceNumber }, select: { id: true } })) {
      invNum++;
      invoiceNumber = `${invPrefix}${String(invNum).padStart(4, "0")}`;
    }
    if (invNum >= config.nextInvoiceNumber) {
      await tx.companyConfig.update({
        where: { id: "default" },
        data: { nextInvoiceNumber: invNum + 1 },
      });
    }

    const serviceTotal = round2(
      Number(service.finalPrice ?? service.estimatedPrice ?? 0) || payAmount
    );

    sale = await tx.sale.create({
      data: {
        saleNumber,
        invoiceNumber,
        customerId,
        customerName: service.customerName,
        billingAddress: service.serviceAddress,
        shippingAddress: service.serviceAddress,
        subtotal: serviceTotal,
        discount: 0,
        tax: 0,
        deliveryCharges: 0,
        grandTotal: serviceTotal,
        paidAmount: 0,
        balanceAmount: serviceTotal,
        isFinalized: true,
        finalizedAt: new Date(),
        finalizedById: user.id,
        paymentStatus: SalePaymentStatus.UNPAID,
        approvalStatus: SaleApprovalStatus.AUTO_APPROVED,
        createdById: user.id,
        notes: `Cleaning Service ${service.serviceNumber} (${service.category})`,
      },
    });

    const lastLedger = await tx.customerLedger.findFirst({
      where: { customerId },
      orderBy: { createdAt: "desc" },
    });
    const prevBalance = lastLedger ? Number(lastLedger.balance) : 0;

    await tx.customerLedger.create({
      data: {
        customerId,
        entryType: LedgerEntryType.SALE_INVOICE,
        referenceId: sale.id,
        referenceNumber: invoiceNumber,
        debit: serviceTotal,
        credit: 0,
        balance: round2(prevBalance + serviceTotal),
        description: `Service Invoice ${invoiceNumber} for ${service.serviceNumber}`,
        createdById: user.id,
      },
    });
  }

  const currentBalance = round2(Number(sale.balanceAmount));
  const allocateAmt = round2(Math.min(payAmount, Math.max(0, currentBalance)));
  const unallocatedAmt = round2(Math.max(0, payAmount - allocateAmt));

  // 3. Collision-safe Receipt Number & Payment
  const payConfig = await tx.companyConfig.upsert({
    where: { id: "default" },
    update: { nextReceiptNumber: { increment: 1 } },
    create: { id: "default", nextReceiptNumber: 1002 },
  });
  let recNum = (payConfig.nextReceiptNumber || 1001) - 1;
  const recPrefix = payConfig.receiptPrefix || "REC-";
  let receiptNumber = `${recPrefix}${String(recNum).padStart(4, "0")}`;
  while (await tx.payment.findUnique({ where: { receiptNumber }, select: { id: true } })) {
    recNum++;
    receiptNumber = `${recPrefix}${String(recNum).padStart(4, "0")}`;
  }
  if (recNum >= payConfig.nextReceiptNumber) {
    await tx.companyConfig.update({
      where: { id: "default" },
      data: { nextReceiptNumber: recNum + 1 },
    });
  }

  const payment = await tx.payment.create({
    data: {
      receiptNumber,
      paymentReference: receiptNumber,
      customerId,
      amount: payAmount,
      unallocatedAmount: unallocatedAmt,
      paymentMethod: input.paymentMethod,
      referenceNumber: input.referenceNumber || null,
      notes: input.notes || `Payment for Cleaning Service ${service.serviceNumber}`,
      status: PaymentStatus.POSTED,
      verificationStatus: PaymentVerificationStatus.VERIFIED,
      verifiedById: user.id,
      verifiedAt: new Date(),
      createdById: user.id,
    },
  });

  if (allocateAmt > 0) {
    await tx.paymentAllocation.create({
      data: {
        paymentId: payment.id,
        saleId: sale.id,
        customerId,
        allocatedAmount: allocateAmt,
        allocationType: AllocationType.MANUAL,
        createdById: user.id,
      },
    });
  }

  if (unallocatedAmt > 0) {
    await tx.customer.update({
      where: { id: customerId },
      data: { advanceBalance: { increment: unallocatedAmt } },
    });
  }

  const newPaid = round2(Number(sale.paidAmount) + allocateAmt);
  const newBalance = round2(Math.max(0, Number(sale.grandTotal) - newPaid));
  const newSalePaymentStatus =
    newBalance <= 0.01
      ? SalePaymentStatus.PAID
      : newPaid > 0
        ? SalePaymentStatus.PARTIAL
        : SalePaymentStatus.UNPAID;

  await tx.sale.update({
    where: { id: sale.id },
    data: {
      paidAmount: newPaid,
      balanceAmount: newBalance,
      paymentStatus: newSalePaymentStatus,
    },
  });

  const latestLedger = await tx.customerLedger.findFirst({
    where: { customerId },
    orderBy: { createdAt: "desc" },
  });
  const prevLedgerBal = latestLedger ? Number(latestLedger.balance) : 0;

  await tx.customerLedger.create({
    data: {
      customerId,
      entryType: LedgerEntryType.PAYMENT_RECEIPT,
      referenceId: payment.id,
      referenceNumber: receiptNumber,
      debit: 0,
      credit: payAmount,
      balance: round2(prevLedgerBal - payAmount),
      description: `Payment ${receiptNumber} for ${service.serviceNumber}`,
      createdById: user.id,
    },
  });

  const newServiceBillingStatus =
    newBalance <= 0.01
      ? ServiceBillingStatus.PAID
      : ServiceBillingStatus.PARTIALLY_PAID;

  await tx.cleaningService.update({
    where: { id: service.id },
    data: {
      customerId,
      saleId: sale.id,
      billingStatus: newServiceBillingStatus,
    },
  });

  return { payment, saleId: sale.id, receiptNumber, billingStatus: newServiceBillingStatus };
}

/**
 * Validates and transitions a service's lifecycle status.
 * SCHEDULED -> ARRIVED -> IN_PROGRESS -> COMPLETED
 */
export async function updateServiceStatus(
  caller: SessionUser,
  id: string,
  input: UpdateServiceStatusInput
) {
  const service = await getCleaningServiceById(caller, id);

  // Validate state machine transition
  const allowedNext = VALID_STATUS_TRANSITIONS[service.status];
  const isSuper = caller.role === Role.SUPERADMIN;

  if (!allowedNext.includes(input.status) && !isSuper) {
    throw new Error(
      `INVALID_TRANSITION: Cannot transition service from ${service.status} to ${input.status}`
    );
  }

  // Terminal state protection: Completed or Cancelled cannot be changed without Superadmin override
  if (
    (service.status === ServiceStatus.COMPLETED || service.status === ServiceStatus.CANCELLED) &&
    !isSuper
  ) {
    throw new Error("FORBIDDEN: Only Superadmin can reopen a finalized or cancelled service");
  }

  const { updated, followUpService, paymentId } = await prisma.$transaction(async (tx) => {
    const updatedService = await tx.cleaningService.update({
      where: { id },
      data: {
        status: input.status,
        previousStatus: service.status,
        statusReason: input.reason || null,
        finalPrice: input.finalPrice !== undefined && input.finalPrice !== null ? input.finalPrice : service.finalPrice,
        completionNotes: input.completionNotes || service.completionNotes,
        beforePhotos: input.beforePhotos?.length ? input.beforePhotos : service.beforePhotos,
        afterPhotos: input.afterPhotos?.length ? input.afterPhotos : service.afterPhotos,
        materialsUsed: input.materialsUsed !== undefined ? input.materialsUsed : service.materialsUsed,
        completedAt: input.status === ServiceStatus.COMPLETED ? new Date() : service.completedAt,
        followUpDate: input.followUpDate ? new Date(input.followUpDate) : service.followUpDate,
      },
      include: {
        customer: true,
        assignedStaff: { select: { id: true, name: true, email: true, phone: true } },
      },
    });

    let recordedPaymentId: string | null = null;
    if (input.status === ServiceStatus.COMPLETED) {
      const total = round2(
        Number(updatedService.finalPrice ?? updatedService.estimatedPrice ?? 0)
      );
      const opt = input.paymentOption || "DUE";
      let payAmt = 0;

      if (opt === "FULL") {
        payAmt = total;
      } else if (opt === "PARTIAL") {
        const reqAmt = round2(Number(input.paidAmount || 0));
        if (reqAmt <= 0 || reqAmt >= total) {
          throw new Error(
            `Partial payment amount must be greater than ₹0 and less than ₹${total}.`
          );
        }
        payAmt = reqAmt;
      }

      if (payAmt > 0) {
        const payResult = await recordServicePaymentInTx(tx, caller, updatedService, {
          amount: payAmt,
          paymentMethod: input.paymentMethod || PaymentMethod.CASH,
          referenceNumber: input.referenceNumber || null,
          notes: `Payment on completion of ${updatedService.serviceNumber}`,
        });
        recordedPaymentId = payResult.payment.id;
        updatedService.billingStatus = payResult.billingStatus;
      }
    }

    let createdFollowUp = null;
    if (input.status === ServiceStatus.COMPLETED && input.followUpDate) {
      const config = await tx.companyConfig.upsert({
        where: { id: "default" },
        update: { nextServiceNumber: { increment: 1 } },
        create: { id: "default", nextServiceNumber: 1002 },
      });

      const prefix = config.servicePrefix || "SRV-";
      const nextNum = (config.nextServiceNumber || 1001) - 1;
      const newServiceNumber = `${prefix}${String(nextNum).padStart(6, "0")}`;

      createdFollowUp = await tx.cleaningService.create({
        data: {
          serviceNumber: newServiceNumber,
          customerId: service.customerId,
          customerName: service.customerName,
          customerPhone: service.customerPhone,
          customerEmail: service.customerEmail,
          serviceAddress: service.serviceAddress,
          propertyType: service.propertyType,
          propertySize: service.propertySize,
          locationId: service.locationId,
          category: service.category,
          customCategory: service.customCategory,
          requirements: `Follow-up from ${service.serviceNumber}${input.completionNotes ? ` — ${input.completionNotes}` : service.requirements ? ` — ${service.requirements}` : ""}`,
          scheduledDate: new Date(input.followUpDate),
          timeSlot: service.timeSlot,
          assignedStaffId: service.assignedStaffId,
          createdById: caller.id,
          status: ServiceStatus.SCHEDULED,
          estimatedPrice: service.estimatedPrice,
          billingStatus: ServiceBillingStatus.UNBILLED,
          followUpNotes: `Auto-scheduled follow-up lead from ${service.serviceNumber}`,
        },
        include: {
          customer: true,
          assignedStaff: { select: { id: true, name: true, email: true, phone: true } },
        },
      });
    }

    return { updated: updatedService, followUpService: createdFollowUp, paymentId: recordedPaymentId };
  });

  const receipt = paymentId ? await getPaymentReceiptDocument(caller, paymentId) : null;

  await logAuditEvent({
    userId: caller.id,
    action: `SERVICE_STATUS_${input.status}`,
    entityType: "CleaningService",
    entityId: id,
    previousState: { status: service.status },
    newState: {
      status: input.status,
      reason: input.reason,
      completedAt: updated.completedAt,
      followUpServiceNumber: followUpService?.serviceNumber || null,
    },
  });

  if (followUpService) {
    await logAuditEvent({
      userId: caller.id,
      action: "AUTO_SCHEDULE_FOLLOWUP_SERVICE",
      entityType: "CleaningService",
      entityId: followUpService.id,
      newState: {
        serviceNumber: followUpService.serviceNumber,
        sourceServiceNumber: service.serviceNumber,
        scheduledDate: followUpService.scheduledDate,
      },
    });
  }

  return { ...updated, followUpService, receipt };
}

/**
 * Assigns or reassigns a staff member to an existing service job.
 */
export async function assignServiceStaff(
  caller: SessionUser,
  serviceId: string,
  staffId: string,
  notes?: string | null
) {
  const isAuthorized = await hasPermission(caller, ModuleName.SERVICES, ActionName.ASSIGN);
  if (!isAuthorized) {
    throw new Error("UNAUTHORIZED: Missing permission to assign services");
  }

  // Verify caller's authority to assign target staff member
  const canAssign = await canUserAccessStaffData(
    caller,
    staffId,
    StaffAccessType.MANAGEMENT_ASSIGNMENT
  );
  if (!canAssign) {
    throw new Error("FORBIDDEN: You do not have management authority over this staff member");
  }

  const service = await getCleaningServiceById(caller, serviceId);

  const updated = await prisma.cleaningService.update({
    where: { id: serviceId },
    data: {
      assignedStaffId: staffId,
      statusReason: notes ? `Assigned with note: ${notes}` : service.statusReason,
    },
    include: {
      assignedStaff: { select: { id: true, name: true, email: true, phone: true } },
    },
  });

  await logAuditEvent({
    userId: caller.id,
    action: "ASSIGN_SERVICE_STAFF",
    entityType: "CleaningService",
    entityId: serviceId,
    previousState: { assignedStaffId: service.assignedStaffId },
    newState: { assignedStaffId: staffId, notes },
  });

  return updated;
}
