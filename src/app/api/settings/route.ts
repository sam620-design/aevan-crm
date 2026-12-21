import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { logAuditEvent } from "@/lib/audit";
import { ModuleName, ActionName } from "@prisma/client";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    let config = await prisma.companyConfig.findUnique({
      where: { id: "default" },
    });

    if (!config) {
      config = await prisma.companyConfig.create({
        data: {
          id: "default",
          companyName: "AEVAN Cleaning",
          brandName: "GOOD TOUCH",
          gstin: "10XXXXX0000X1Z5",
          phone: "+91-7061101285",
          email: "info@aevancleaning.com",
          address: "Bihar Sharif, Nalanda, Bihar - 803111",
        },
      });
    }

    return NextResponse.json({ success: true, config });
  } catch (error: any) {
    console.error("GET /api/settings error:", error);
    return NextResponse.json({ error: error.message || "Failed to fetch settings" }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const canEdit = await hasPermission(user, ModuleName.COMPANY_CONFIG, ActionName.EDIT);
    if (!canEdit) {
      return NextResponse.json(
        { error: "Forbidden: You do not have permission to modify CRM configuration." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const {
      companyName,
      brandName,
      gstin,
      phone,
      email,
      address,
      logoUrl,
      currency,
      termsAndConditions,
      invoicePrefix,
      orderPrefix,
      salePrefix,
      quotationPrefix,
      outwardPrefix,
      paymentPrefix,
      receiptPrefix,
      supplierPrefix,
      poPrefix,
      grnPrefix,
      billPrefix,
      returnPrefix,
      supplierPaymentPrefix,
      expensePrefix,
      servicePrefix,
    } = body;

    const existing = await prisma.companyConfig.findUnique({ where: { id: "default" } });

    const updated = await prisma.companyConfig.upsert({
      where: { id: "default" },
      create: {
        id: "default",
        companyName: companyName || "AEVAN Cleaning",
        brandName: brandName || "GOOD TOUCH",
        gstin: gstin || null,
        phone: phone || "+91-7061101285",
        email: email || "info@aevancleaning.com",
        address: address || "Bihar Sharif, Nalanda, Bihar",
        logoUrl: logoUrl || null,
        currency: currency || "INR",
        termsAndConditions: termsAndConditions || null,
        invoicePrefix: invoicePrefix || "INV-",
        orderPrefix: orderPrefix || "ORD-",
        salePrefix: salePrefix || "SAL-",
        quotationPrefix: quotationPrefix || "QUO-",
        outwardPrefix: outwardPrefix || "OUT-",
        paymentPrefix: paymentPrefix || "PAY-",
        receiptPrefix: receiptPrefix || "REC-",
        supplierPrefix: supplierPrefix || "SUP-",
        poPrefix: poPrefix || "PO-",
        grnPrefix: grnPrefix || "GRN-",
        billPrefix: billPrefix || "BIL-",
        returnPrefix: returnPrefix || "PRT-",
        supplierPaymentPrefix: supplierPaymentPrefix || "SPAY-",
        expensePrefix: expensePrefix || "EXP-",
        servicePrefix: servicePrefix || "SRV-",
      },
      update: {
        ...(companyName !== undefined && { companyName }),
        ...(brandName !== undefined && { brandName }),
        ...(gstin !== undefined && { gstin: gstin || null }),
        ...(phone !== undefined && { phone }),
        ...(email !== undefined && { email }),
        ...(address !== undefined && { address }),
        ...(logoUrl !== undefined && { logoUrl: logoUrl || null }),
        ...(currency !== undefined && { currency }),
        ...(termsAndConditions !== undefined && { termsAndConditions: termsAndConditions || null }),
        ...(invoicePrefix !== undefined && { invoicePrefix }),
        ...(orderPrefix !== undefined && { orderPrefix }),
        ...(salePrefix !== undefined && { salePrefix }),
        ...(quotationPrefix !== undefined && { quotationPrefix }),
        ...(outwardPrefix !== undefined && { outwardPrefix }),
        ...(paymentPrefix !== undefined && { paymentPrefix }),
        ...(receiptPrefix !== undefined && { receiptPrefix }),
        ...(supplierPrefix !== undefined && { supplierPrefix }),
        ...(poPrefix !== undefined && { poPrefix }),
        ...(grnPrefix !== undefined && { grnPrefix }),
        ...(billPrefix !== undefined && { billPrefix }),
        ...(returnPrefix !== undefined && { returnPrefix }),
        ...(supplierPaymentPrefix !== undefined && { supplierPaymentPrefix }),
        ...(expensePrefix !== undefined && { expensePrefix }),
        ...(servicePrefix !== undefined && { servicePrefix }),
      },
    });

    await logAuditEvent({
      userId: user.id,
      action: "UPDATE_COMPANY_CONFIG",
      entityType: "COMPANY_CONFIG",
      entityId: "default",
      previousState: existing,
      newState: updated,
    });

    return NextResponse.json({ success: true, config: updated });
  } catch (error: any) {
    console.error("PUT /api/settings error:", error);
    return NextResponse.json({ error: error.message || "Failed to update settings" }, { status: 500 });
  }
}
