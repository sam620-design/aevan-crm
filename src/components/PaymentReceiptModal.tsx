"use client";

import { Receipt, Printer, X } from "lucide-react";

interface PaymentReceiptModalProps {
  open: boolean;
  receiptDoc: any | null;
  onClose: () => void;
}

export default function PaymentReceiptModal({
  open,
  receiptDoc,
  onClose,
}: PaymentReceiptModalProps) {
  if (!open || !receiptDoc) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm overflow-y-auto print:bg-white print:p-0">
      <div className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-8 print:shadow-none print:border-0 print:my-0">
        {/* Modal Header (Hidden on Print) */}
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between print:hidden">
          <div className="flex items-center gap-2">
            <Receipt className="w-5 h-5 text-emerald-600" />
            <h3 className="text-base font-bold text-slate-900">
              Official Payment Receipt
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 shadow-sm"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Receipt</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="text-slate-400 hover:text-slate-600 p-1"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Receipt Body */}
        <div className="p-6 sm:p-8 space-y-6 text-sm text-slate-800">
          <div className="flex flex-col sm:flex-row justify-between gap-4 border-b border-slate-200 pb-6">
            <div>
              <h2 className="text-xl font-black text-slate-900">
                {receiptDoc.company.name}
              </h2>
              <p className="text-xs font-semibold text-brand-700 mt-0.5">
                {receiptDoc.company.brand}
              </p>
              <p className="text-xs text-slate-500 mt-1">{receiptDoc.company.address}</p>
              <p className="text-xs text-slate-500">
                Phone: {receiptDoc.company.phone}
                {receiptDoc.company.gstin ? ` • GSTIN: ${receiptDoc.company.gstin}` : ""}
              </p>
            </div>
            <div className="sm:text-right">
              <div className="inline-block px-3 py-1 bg-emerald-100 text-emerald-800 text-xs font-bold rounded-lg mb-2">
                {receiptDoc.receipt.receiptNumber}
              </div>
              <p className="text-xs text-slate-500">
                Date:{" "}
                <strong className="text-slate-800">
                  {new Date(receiptDoc.receipt.receivedAt).toLocaleDateString("en-IN")}
                </strong>
              </p>
              <p className="text-xs text-slate-500">
                Status: <strong className="text-slate-800">{receiptDoc.receipt.status}</strong>
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-100">
            <div>
              <p className="text-[11px] font-bold uppercase text-slate-400">
                Received From
              </p>
              <p className="font-bold text-slate-900 mt-0.5">
                {receiptDoc.receipt.customer.name}
              </p>
              <p className="text-xs text-slate-600">
                Code: {receiptDoc.receipt.customer.code} | Phone:{" "}
                {receiptDoc.receipt.customer.phone}
              </p>
              {receiptDoc.receipt.customer.billingAddress && (
                <p className="text-xs text-slate-500 mt-0.5">
                  {receiptDoc.receipt.customer.billingAddress}
                </p>
              )}
            </div>
            <div className="sm:text-right">
              <p className="text-[11px] font-bold uppercase text-slate-400">
                Payment Details
              </p>
              <p className="text-xs text-slate-600 mt-0.5">
                Method:{" "}
                <span className="font-bold text-slate-900">
                  {receiptDoc.receipt.paymentMethod}
                </span>
              </p>
              {receiptDoc.receipt.referenceNumber && (
                <p className="text-xs text-slate-600">
                  Ref:{" "}
                  <span className="font-mono font-bold text-slate-800">
                    {receiptDoc.receipt.referenceNumber}
                  </span>
                </p>
              )}
              <p className="text-xl font-black text-emerald-700 mt-1">
                ₹{Number(receiptDoc.receipt.amount).toLocaleString("en-IN")}
              </p>
            </div>
          </div>

          {Array.isArray(receiptDoc.receipt.allocations) &&
            receiptDoc.receipt.allocations.length > 0 && (
              <div>
                <h4 className="text-xs font-bold uppercase text-slate-500 mb-2">
                  Invoices / Bills Covered
                </h4>
                <table className="w-full text-xs border border-slate-200 rounded-lg overflow-hidden">
                  <thead className="bg-slate-50 border-b border-slate-200">
                    <tr>
                      <th className="py-2 px-3 text-left font-semibold text-slate-600">
                        Invoice / Ref #
                      </th>
                      <th className="py-2 px-3 text-left font-semibold text-slate-600">
                        Type
                      </th>
                      <th className="py-2 px-3 text-right font-semibold text-slate-600">
                        Amount Paid
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {receiptDoc.receipt.allocations.map((a: any) => (
                      <tr key={a.id}>
                        <td className="py-2 px-3 font-mono font-medium">
                          {a.invoiceNumber}
                        </td>
                        <td className="py-2 px-3">{a.allocationType}</td>
                        <td className="py-2 px-3 text-right font-bold">
                          ₹{Number(a.allocatedAmount).toLocaleString("en-IN")}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

          {Number(receiptDoc.receipt.unallocatedAmount) > 0 && (
            <div className="p-3 bg-indigo-50 border border-indigo-100 rounded-xl flex justify-between items-center text-xs text-indigo-900">
              <span>Unallocated Amount Credited as Customer Advance:</span>
              <span className="font-bold">
                ₹{Number(receiptDoc.receipt.unallocatedAmount).toLocaleString("en-IN")}
              </span>
            </div>
          )}

          {receiptDoc.receipt.notes && (
            <div className="text-xs text-slate-500 bg-slate-50 p-3 rounded-xl border border-slate-100">
              <strong>Notes:</strong> {receiptDoc.receipt.notes}
            </div>
          )}

          <div className="pt-4 border-t border-slate-200 flex justify-between items-center text-xs text-slate-400">
            <span>Receipt Generated by {receiptDoc.receipt.createdBy}</span>
            <span>Thank you for your business!</span>
          </div>
        </div>
      </div>
    </div>
  );
}
