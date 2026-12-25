import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { getCleaningServiceById } from "@/lib/services/cleaning-service.service";
import { getPaymentReceiptDocument, round2 } from "@/lib/services/payment.service";
import { generateUniqueSaleNumber } from "@/lib/services/sale.service";
import { logAuditEvent } from "@/lib/audit";
import {
  ActionName,
  AllocationType,
  LedgerEntryType,
  ModuleName,
  PaymentMethod,
  PaymentStatus,
  PaymentVerificationStatus,
  SaleApprovalStatus,
  SalePaymentStatus,
  ServiceBillingStatus,
} from "@prisma/client";

const servicePaymentSchema = z.object({
  amount: z.number().positive("Payment amount must be greater than zero"),
  paymentMethod: z.nativeEnum(PaymentMethod),
  referenceNumber: z.string().max(100).optional().nullable(),
  notes: z.string().max(500).optional().nullable(),
});

// GET /api/services/[id]/payment — Fetch latest receipt for a service
export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getSession();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const service = await getCleaningServiceById(user, params.id);
    if (!service.saleId) {
      return NextResponse.json(
        { error: "No payment recorded for this cleaning service yet." },
        { status: 404 }
      );
    }

    const allocation = await prisma.paymentAllocation.findFirst({
      where: { saleId: service.saleId, isReversed: false, paymentId: { not: null } },
      orderBy: { createdAt: "desc" },
    });

    if (!allocation?.paymentId) {
      return NextResponse.json(
        { error: "No active payment receipt found for this service." },
        { status: 404 }
      );
    }

    const receipt = await getPaymentReceiptDocument(user, allocation.paymentId);
    return NextResponse.json({ success: true, receipt });
  } catch (error: any) {
    const status = error.message?.includes("FORBIDDEN")
      ? 403
      : error.message?.includes("UNAUTHORIZED")
        ? 401
        : 400;
    return NextResponse.json(
      { error: error.message || "Failed to fetch service receipt" },
      { status }
    );
  }
}

// POST /api/services/[id]/payment — Collect payment & generate receipt for a cleaning service
export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getSession();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const canCollect =
      (await hasPermission(user, ModuleName.PAYMENTS, ActionName.RECORD_PAYMENT)) ||
      (await hasPermission(user, ModuleName.SERVICES, ActionName.EDIT)) ||
      (await hasPermission(user, ModuleName.SALES, ActionName.CREATE));

    if (!canCollect) {
      return NextResponse.json(
        { error: "FORBIDDEN: You do not have permission to collect service payments." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const parsed = servicePaymentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.errors },
        { status: 400 }
      );
    }

    // Enforce service access / IDOR check
    const service = await getCleaningServiceById(user, params.id);
    const payAmount = round2(parsed.data.amount);

    const result = await prisma.$transaction(async (tx) => {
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

      // 3. Generate Collision-Safe Receipt Number & Create Payment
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
          customerId,
          amount: payAmount,
          unallocatedAmount: unallocatedAmt,
          paymentMethod: parsed.data.paymentMethod,
          referenceNumber: parsed.data.referenceNumber || null,
          notes:
            parsed.data.notes ||
            `Payment for Cleaning Service ${service.serviceNumber}`,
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

      return { payment, saleId: sale.id, receiptNumber };
    });

    await logAuditEvent({
      userId: user.id,
      action: "SERVICE_PAYMENT_RECORDED",
      entityType: "CleaningService",
      entityId: service.id,
      newState: {
        serviceNumber: service.serviceNumber,
        receiptNumber: result.receiptNumber,
        amount: payAmount,
        paymentMethod: parsed.data.paymentMethod,
      },
    });

    const receipt = await getPaymentReceiptDocument(user, result.payment.id);
    return NextResponse.json(
      { success: true, payment: result.payment, receipt },
      { status: 201 }
    );
  } catch (error: any) {
    console.error("Service payment POST error:", error);
    const status = error.message?.includes("FORBIDDEN")
      ? 403
      : error.message?.includes("UNAUTHORIZED")
        ? 401
        : 400;
    return NextResponse.json(
      { error: error.message || "Failed to record service payment" },
      { status }
    );
  }
}
