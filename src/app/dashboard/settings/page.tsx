"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Settings,
  Building2,
  FileSpreadsheet,
  Save,
  CheckCircle2,
  AlertCircle,
  Phone,
  Mail,
  MapPin,
  FileText,
  RotateCcw,
  Globe,
} from "lucide-react";

type SettingsTab = "identity" | "prefixes" | "regional";

interface ConfigFormState {
  companyName: string;
  brandName: string;
  gstin: string;
  phone: string;
  email: string;
  address: string;
  logoUrl: string;
  currency: string;
  termsAndConditions: string;
  invoicePrefix: string;
  nextInvoiceNumber: number;
  orderPrefix: string;
  nextOrderNumber: number;
  salePrefix: string;
  nextSaleNumber: number;
  quotationPrefix: string;
  nextQuotationNumber: number;
  outwardPrefix: string;
  nextOutwardNumber: number;
  paymentPrefix: string;
  nextPaymentNumber: number;
  receiptPrefix: string;
  nextReceiptNumber: number;
  supplierPrefix: string;
  nextSupplierNumber: number;
  poPrefix: string;
  nextPoNumber: number;
  grnPrefix: string;
  nextGrnNumber: number;
  billPrefix: string;
  nextBillNumber: number;
  returnPrefix: string;
  nextReturnNumber: number;
  supplierPaymentPrefix: string;
  nextSupplierPaymentNumber: number;
  expensePrefix: string;
  nextExpenseNumber: number;
  servicePrefix: string;
  nextServiceNumber: number;
}

const DEFAULT_FORM: ConfigFormState = {
  companyName: "AEVAN Cleaning",
  brandName: "GOOD TOUCH",
  gstin: "",
  phone: "+91-7061101285",
  email: "info@aevancleaning.com",
  address: "Bihar Sharif, Nalanda, Bihar - 803111",
  logoUrl: "",
  currency: "INR",
  termsAndConditions: "",
  invoicePrefix: "INV-",
  nextInvoiceNumber: 1001,
  orderPrefix: "ORD-",
  nextOrderNumber: 1001,
  salePrefix: "SAL-",
  nextSaleNumber: 1001,
  quotationPrefix: "QUO-",
  nextQuotationNumber: 1001,
  outwardPrefix: "OUT-",
  nextOutwardNumber: 1001,
  paymentPrefix: "PAY-",
  nextPaymentNumber: 1001,
  receiptPrefix: "REC-",
  nextReceiptNumber: 1001,
  supplierPrefix: "SUP-",
  nextSupplierNumber: 1001,
  poPrefix: "PO-",
  nextPoNumber: 1001,
  grnPrefix: "GRN-",
  nextGrnNumber: 1001,
  billPrefix: "BIL-",
  nextBillNumber: 1001,
  returnPrefix: "PRT-",
  nextReturnNumber: 1001,
  supplierPaymentPrefix: "SPAY-",
  nextSupplierPaymentNumber: 1001,
  expensePrefix: "EXP-",
  nextExpenseNumber: 1001,
  servicePrefix: "SRV-",
  nextServiceNumber: 1001,
};

const PREFIX_GROUPS: {
  group: string;
  fields: {
    label: string;
    key: keyof ConfigFormState;
    nextKey: keyof ConfigFormState;
  }[];
}[] = [
  {
    group: "Services, Sales & Customer Billing",
    fields: [
      { label: "Cleaning Service", key: "servicePrefix", nextKey: "nextServiceNumber" },
      { label: "Quotation", key: "quotationPrefix", nextKey: "nextQuotationNumber" },
      { label: "Sales Order", key: "orderPrefix", nextKey: "nextOrderNumber" },
      { label: "Sale Record", key: "salePrefix", nextKey: "nextSaleNumber" },
      { label: "Tax Invoice", key: "invoicePrefix", nextKey: "nextInvoiceNumber" },
      { label: "Customer Payment", key: "paymentPrefix", nextKey: "nextPaymentNumber" },
      { label: "Payment Receipt", key: "receiptPrefix", nextKey: "nextReceiptNumber" },
    ],
  },
  {
    group: "Purchases, Suppliers & Expenses",
    fields: [
      { label: "Supplier Code", key: "supplierPrefix", nextKey: "nextSupplierNumber" },
      { label: "Purchase Order", key: "poPrefix", nextKey: "nextPoNumber" },
      { label: "Goods Receipt (GRN)", key: "grnPrefix", nextKey: "nextGrnNumber" },
      { label: "Supplier Bill", key: "billPrefix", nextKey: "nextBillNumber" },
      { label: "Purchase Return", key: "returnPrefix", nextKey: "nextReturnNumber" },
      { label: "Supplier Payment", key: "supplierPaymentPrefix", nextKey: "nextSupplierPaymentNumber" },
      { label: "Expense Entry", key: "expensePrefix", nextKey: "nextExpenseNumber" },
    ],
  },
  {
    group: "Inventory & Warehouse",
    fields: [
      { label: "Inventory Outward", key: "outwardPrefix", nextKey: "nextOutwardNumber" },
    ],
  },
];

export default function SettingsPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<SettingsTab>("identity");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [form, setForm] = useState<ConfigFormState>(DEFAULT_FORM);
  const [savedSnapshot, setSavedSnapshot] = useState<ConfigFormState>(DEFAULT_FORM);

  useEffect(() => {
    fetchSettings();
  }, []);

  async function fetchSettings() {
    setLoading(true);
    try {
      const res = await fetch("/api/settings");
      const data = await res.json();
      if (res.ok && data.config) {
        const c = data.config;
        const normalized: ConfigFormState = {
          companyName: c.companyName ?? DEFAULT_FORM.companyName,
          brandName: c.brandName ?? DEFAULT_FORM.brandName,
          gstin: c.gstin ?? "",
          phone: c.phone ?? DEFAULT_FORM.phone,
          email: c.email ?? DEFAULT_FORM.email,
          address: c.address ?? DEFAULT_FORM.address,
          logoUrl: c.logoUrl ?? "",
          currency: c.currency ?? "INR",
          termsAndConditions: c.termsAndConditions ?? "",
          invoicePrefix: c.invoicePrefix ?? "INV-",
          nextInvoiceNumber: c.nextInvoiceNumber ?? 1001,
          orderPrefix: c.orderPrefix ?? "ORD-",
          nextOrderNumber: c.nextOrderNumber ?? 1001,
          salePrefix: c.salePrefix ?? "SAL-",
          nextSaleNumber: c.nextSaleNumber ?? 1001,
          quotationPrefix: c.quotationPrefix ?? "QUO-",
          nextQuotationNumber: c.nextQuotationNumber ?? 1001,
          outwardPrefix: c.outwardPrefix ?? "OUT-",
          nextOutwardNumber: c.nextOutwardNumber ?? 1001,
          paymentPrefix: c.paymentPrefix ?? "PAY-",
          nextPaymentNumber: c.nextPaymentNumber ?? 1001,
          receiptPrefix: c.receiptPrefix ?? "REC-",
          nextReceiptNumber: c.nextReceiptNumber ?? 1001,
          supplierPrefix: c.supplierPrefix ?? "SUP-",
          nextSupplierNumber: c.nextSupplierNumber ?? 1001,
          poPrefix: c.poPrefix ?? "PO-",
          nextPoNumber: c.nextPoNumber ?? 1001,
          grnPrefix: c.grnPrefix ?? "GRN-",
          nextGrnNumber: c.nextGrnNumber ?? 1001,
          billPrefix: c.billPrefix ?? "BIL-",
          nextBillNumber: c.nextBillNumber ?? 1001,
          returnPrefix: c.returnPrefix ?? "PRT-",
          nextReturnNumber: c.nextReturnNumber ?? 1001,
          supplierPaymentPrefix: c.supplierPaymentPrefix ?? "SPAY-",
          nextSupplierPaymentNumber: c.nextSupplierPaymentNumber ?? 1001,
          expensePrefix: c.expensePrefix ?? "EXP-",
          nextExpenseNumber: c.nextExpenseNumber ?? 1001,
          servicePrefix: c.servicePrefix ?? "SRV-",
          nextServiceNumber: c.nextServiceNumber ?? 1001,
        };
        setForm(normalized);
        setSavedSnapshot(normalized);
      }
    } catch {
      setErrorMsg("Failed to load company configuration.");
    } finally {
      setLoading(false);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save settings");

      setSavedSnapshot(form);
      setSuccessMsg("CRM configuration saved. Exact text and casing are now active across the CRM.");
      router.refresh();
      setTimeout(() => setSuccessMsg(null), 5000);
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to update settings");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="p-12 text-center text-xs text-slate-400 bg-white border border-slate-200 rounded-2xl max-w-5xl mx-auto">
        Loading CRM configuration...
      </div>
    );
  }

  return (
    <div className="space-y-5 max-w-5xl mx-auto pb-16">
      {/* Header */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="p-2.5 bg-brand-50 text-brand-800 rounded-xl shrink-0">
            <Settings className="w-6 h-6" />
          </span>
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-slate-900">
              CRM &amp; Company Configuration
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Every field preserves your exact casing (UPPERCASE, lowercase, or Title Case) across the CRM.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setForm(savedSnapshot)}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 self-start sm:self-auto"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset Unsaved</span>
        </button>
      </div>

      {/* Live Authentic Preview Card (Exact Case) */}
      <div className="bg-slate-900 text-white rounded-2xl p-5 border border-slate-800 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5 min-w-0">
          <span className="text-[10px] font-semibold text-slate-400 tracking-wide">
            Live CRM &amp; Invoice Header Preview (Exact Casing)
          </span>
          <div className="flex flex-wrap items-baseline gap-2.5">
            <h2 className="text-lg font-bold text-white">{form.companyName || "Company Name"}</h2>
            {form.brandName && (
              <span className="px-2.5 py-0.5 rounded-lg bg-brand-800/80 border border-brand-600/40 text-xs font-semibold text-brand-200">
                {form.brandName}
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-300">
            {form.phone && (
              <span className="inline-flex items-center gap-1">
                <Phone className="w-3.5 h-3.5 text-slate-400" />
                {form.phone}
              </span>
            )}
            {form.email && (
              <span className="inline-flex items-center gap-1">
                <Mail className="w-3.5 h-3.5 text-slate-400" />
                {form.email}
              </span>
            )}
            {form.gstin && (
              <span className="font-mono text-emerald-300">GSTIN: {form.gstin}</span>
            )}
          </div>
          {form.address && (
            <p className="text-xs text-slate-400 inline-flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 shrink-0" />
              <span>{form.address}</span>
            </p>
          )}
        </div>

        <div className="bg-slate-800/80 border border-slate-700 rounded-xl p-3 text-xs space-y-1 shrink-0 font-mono">
          <div className="text-[10px] font-sans text-slate-400">Sample Document Numbers</div>
          <div>
            Invoice:{" "}
            <span className="text-emerald-300 font-bold">
              {form.invoicePrefix}
              {form.nextInvoiceNumber}
            </span>
          </div>
          <div>
            Service:{" "}
            <span className="text-brand-300 font-bold">
              {form.servicePrefix}
              {String(form.nextServiceNumber).padStart(6, "0")}
            </span>
          </div>
          <div>
            Currency: <span className="text-white font-bold">{form.currency || "INR"}</span>
          </div>
        </div>
      </div>

      {/* Alerts */}
      {successMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="bg-white border border-slate-200 rounded-2xl p-1.5 shadow-sm flex flex-wrap gap-1">
        {[
          { id: "identity" as SettingsTab, label: "Company Identity", icon: Building2 },
          { id: "prefixes" as SettingsTab, label: "Document Prefixes (15)", icon: FileSpreadsheet },
          { id: "regional" as SettingsTab, label: "Currency & Terms", icon: Globe },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 min-w-[150px] inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                active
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

      <form onSubmit={handleSave} className="space-y-5">
        {/* TAB 1: COMPANY IDENTITY */}
        {activeTab === "identity" && (
          <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <Building2 className="w-4 h-4 text-brand-700" />
                <span>Company Legal &amp; Brand Identity</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Text is stored and shown exactly as typed (no automatic uppercase or lowercase conversion).
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Company Name *
                </label>
                <input
                  type="text"
                  required
                  value={form.companyName}
                  onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-brand-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Brand / Tagline *
                </label>
                <input
                  type="text"
                  required
                  value={form.brandName}
                  onChange={(e) => setForm({ ...form, brandName: e.target.value })}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-brand-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  GSTIN Registration Number
                </label>
                <input
                  type="text"
                  value={form.gstin}
                  onChange={(e) => setForm({ ...form, gstin: e.target.value })}
                  placeholder="Optional"
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold focus:outline-none focus:border-brand-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Official Support Phone *
                </label>
                <input
                  type="text"
                  required
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-brand-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Official Business Email *
                </label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-brand-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Logo URL (Optional)
                </label>
                <input
                  type="text"
                  value={form.logoUrl}
                  onChange={(e) => setForm({ ...form, logoUrl: e.target.value })}
                  placeholder="https://..."
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-brand-600"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Registered Operating Address
                </label>
                <input
                  type="text"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-brand-600"
                />
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: DOCUMENT PREFIXES */}
        {activeTab === "prefixes" && (
          <div className="space-y-4">
            {PREFIX_GROUPS.map((grp) => (
              <div
                key={grp.group}
                className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm space-y-4"
              >
                <div className="border-b border-slate-100 pb-2.5">
                  <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                    <FileSpreadsheet className="w-4 h-4 text-brand-700" />
                    <span>{grp.group}</span>
                  </h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {grp.fields.map((field) => {
                    const prefixVal = String(form[field.key] ?? "");
                    const nextNum = form[field.nextKey];
                    return (
                      <div
                        key={String(field.key)}
                        className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <label className="text-xs font-semibold text-slate-700">
                            {field.label}
                          </label>
                          <span className="text-[10px] font-mono font-bold text-brand-700 bg-brand-50 px-2 py-0.5 rounded border border-brand-100">
                            Next: {prefixVal}
                            {nextNum}
                          </span>
                        </div>
                        <input
                          type="text"
                          value={prefixVal}
                          onChange={(e) =>
                            setForm({ ...form, [field.key]: e.target.value })
                          }
                          className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono font-bold focus:outline-none focus:border-brand-600"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* TAB 3: CURRENCY & TERMS */}
        {activeTab === "regional" && (
          <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <FileText className="w-4 h-4 text-brand-700" />
                <span>Currency &amp; Invoice Terms</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Configure default currency code and standard terms printed on quotations and invoices.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Currency Code
                </label>
                <input
                  type="text"
                  value={form.currency}
                  onChange={(e) => setForm({ ...form, currency: e.target.value })}
                  placeholder="INR"
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold focus:outline-none focus:border-brand-600"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Standard Terms &amp; Conditions
              </label>
              <textarea
                rows={5}
                value={form.termsAndConditions}
                onChange={(e) => setForm({ ...form, termsAndConditions: e.target.value })}
                placeholder="Enter standard payment, service, or warranty terms..."
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-brand-600"
              />
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={saving}
          className="w-full py-3.5 px-4 bg-brand-800 hover:bg-brand-900 active:bg-brand-950 text-white rounded-xl text-sm font-bold transition-colors shadow-sm flex items-center justify-center gap-2 disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? "Saving CRM Configuration..." : "Save System Configuration"}</span>
        </button>
      </form>
    </div>
  );
}
