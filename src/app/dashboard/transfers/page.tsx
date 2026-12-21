"use client";

import { useState, useEffect, useCallback } from "react";
import {
  ArrowLeftRight,
  Search,
  Plus,
  X,
  AlertCircle,
  CheckCircle2,
  Loader2,
} from "lucide-react";

interface LocationOption {
  id: string;
  name: string;
  code: string;
  isActive: boolean;
}

interface ProductOption {
  id: string;
  name: string;
  sku: string;
  unit: string;
}

interface StockTransferRecord {
  id: string;
  transferNumber: string;
  quantity: number;
  status: string;
  notes: string | null;
  createdAt: string;
  product: ProductOption;
  sourceLocation: { id: string; name: string; code: string };
  destinationLocation: { id: string; name: string; code: string };
}

export default function StockTransfersPage() {
  const [search, setSearch] = useState("");
  const [transfers, setTransfers] = useState<StockTransferRecord[]>([]);
  const [locations, setLocations] = useState<LocationOption[]>([]);
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Modal state
  const [showModal, setShowModal] = useState(false);
  const [sourceLocationId, setSourceLocationId] = useState("");
  const [destinationLocationId, setDestinationLocationId] = useState("");
  const [productId, setProductId] = useState("");
  const [quantity, setQuantity] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [trfRes, locRes, prodRes] = await Promise.all([
        fetch("/api/inventory/transfers"),
        fetch("/api/locations"),
        fetch("/api/products?limit=200"),
      ]);

      if (trfRes.ok) {
        const trfData = await trfRes.json();
        setTransfers(trfData.transfers || []);
      } else {
        const errData = await trfRes.json().catch(() => ({}));
        setError(errData.error || "Failed to load stock transfers.");
      }

      if (locRes.ok) {
        const locData = await locRes.json();
        const activeLocs = (locData.locations || []).filter((l: LocationOption) => l.isActive !== false);
        setLocations(activeLocs);
      }

      if (prodRes.ok) {
        const prodData = await prodRes.json();
        setProducts(prodData.products || prodData.data || []);
      }
    } catch {
      setError("Network error while loading stock transfers.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function openNewTransferModal() {
    setFormError(null);
    setSourceLocationId(locations[0]?.id || "");
    setDestinationLocationId(locations[1]?.id || "");
    setProductId(products[0]?.id || "");
    setQuantity("");
    setNotes("");
    setShowModal(true);
  }

  async function handleCreateTransfer(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    if (!sourceLocationId || !destinationLocationId || !productId) {
      setFormError("Please select source location, destination location, and product.");
      return;
    }

    if (sourceLocationId === destinationLocationId) {
      setFormError("Source and destination locations must be different.");
      return;
    }

    const qty = parseInt(quantity, 10);
    if (!Number.isInteger(qty) || qty <= 0) {
      setFormError("Quantity must be a positive whole number.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/inventory/transfers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sourceLocationId,
          destinationLocationId,
          productId,
          quantity: qty,
          notes: notes.trim() || null,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        const detailText =
          Array.isArray(data.details) && data.details.length > 0
            ? `: ${data.details.map((d: any) => d.message).join(", ")}`
            : "";
        setFormError(`${data.error || "Failed to execute stock transfer"}${detailText}`);
        return;
      }

      setShowModal(false);
      setBanner({
        type: "success",
        text: `Stock transfer ${data.transfer?.transferNumber || ""} completed successfully.`,
      });
      await loadData();
    } catch {
      setFormError("Network error while creating stock transfer.");
    } finally {
      setSubmitting(false);
    }
  }

  const filteredTransfers = transfers.filter((t) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      t.transferNumber.toLowerCase().includes(q) ||
      t.product?.name?.toLowerCase().includes(q) ||
      t.product?.sku?.toLowerCase().includes(q) ||
      t.sourceLocation?.name?.toLowerCase().includes(q) ||
      t.destinationLocation?.name?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-5 max-w-7xl pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <ArrowLeftRight className="w-5 h-5 text-brand-700" />
            <h1 className="text-lg sm:text-xl font-bold text-slate-900">
              Multi-Location Stock Transfers
            </h1>
          </div>
          <p className="text-xs text-slate-500">
            Atomic transfer ledger between warehouses and distribution points.
          </p>
        </div>

        <button
          type="button"
          onClick={openNewTransferModal}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-brand-700 hover:bg-brand-600 active:bg-brand-800 text-white rounded-xl text-xs font-semibold shadow transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>New Stock Transfer</span>
        </button>
      </div>

      {banner && (
        <div
          className={`flex items-center justify-between gap-2 px-4 py-3 rounded-xl border text-xs font-medium ${
            banner.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-red-50 border-red-200 text-red-800"
          }`}
        >
          <div className="flex items-center gap-2">
            {banner.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{banner.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setBanner(null)}
            className="text-slate-400 hover:text-slate-600"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search transfer number (TRF-...), SKU, product, or location..."
          className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-brand-600 shadow-sm"
        />
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12 text-xs text-slate-500 gap-2">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>Loading stock transfers...</span>
        </div>
      ) : error ? (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-4 text-xs text-red-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      ) : filteredTransfers.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-xs text-slate-500">
          {transfers.length === 0
            ? "No stock transfers recorded yet. Click \"New Stock Transfer\" to transfer inventory between locations."
            : "No stock transfers match your search."}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredTransfers.map((t) => (
            <div
              key={t.id}
              className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm hover:border-slate-300 transition-all space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[10px] font-mono font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
                    {t.transferNumber}
                  </span>
                  <h3 className="font-bold text-slate-900 text-sm mt-1">
                    {t.product?.name} {t.product?.sku ? `(${t.product.sku})` : ""}
                  </h3>
                  <p className="text-xs font-bold text-brand-800 mt-0.5">
                    Quantity: {t.quantity} {t.product?.unit || "units"}
                  </p>
                </div>

                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    t.status === "COMPLETED"
                      ? "bg-emerald-100 text-emerald-800"
                      : t.status === "DISCREPANCY_REPORTED"
                        ? "bg-amber-100 text-amber-800"
                        : "bg-blue-100 text-blue-800"
                  }`}
                >
                  {t.status}
                </span>
              </div>

              <div className="p-2.5 bg-slate-50 border border-slate-100 rounded-xl text-xs space-y-1">
                <div className="flex items-center gap-2 text-slate-700">
                  <span className="font-semibold text-slate-500 text-[10px] uppercase">From:</span>
                  <span className="font-medium truncate">
                    {t.sourceLocation?.name} ({t.sourceLocation?.code})
                  </span>
                </div>
                <div className="flex items-center gap-2 text-slate-700">
                  <span className="font-semibold text-slate-500 text-[10px] uppercase">To:</span>
                  <span className="font-medium truncate">
                    {t.destinationLocation?.name} ({t.destinationLocation?.code})
                  </span>
                </div>
                {t.notes && (
                  <div className="flex items-center gap-2 text-slate-600 pt-1">
                    <span className="font-semibold text-slate-500 text-[10px] uppercase">Notes:</span>
                    <span className="truncate">{t.notes}</span>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between text-xs pt-1">
                <span className="text-slate-400">
                  {new Date(t.createdAt).toLocaleString()}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* New Stock Transfer Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-md p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ArrowLeftRight className="w-4 h-4 text-brand-700" />
                <h2 className="text-sm font-bold text-slate-900">New Stock Transfer</h2>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{formError}</span>
              </div>
            )}

            {locations.length < 2 ? (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800">
                At least 2 active locations are required to perform a stock transfer. Create another location in Inventory first.
              </div>
            ) : (
              <form onSubmit={handleCreateTransfer} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Source Location
                  </label>
                  <select
                    required
                    value={sourceLocationId}
                    onChange={(e) => setSourceLocationId(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-brand-600"
                  >
                    <option value="">Select source location</option>
                    {locations.map((loc) => (
                      <option key={loc.id} value={loc.id}>
                        {loc.name} ({loc.code})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Destination Location
                  </label>
                  <select
                    required
                    value={destinationLocationId}
                    onChange={(e) => setDestinationLocationId(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-brand-600"
                  >
                    <option value="">Select destination location</option>
                    {locations.map((loc) => (
                      <option key={loc.id} value={loc.id}>
                        {loc.name} ({loc.code})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Product
                  </label>
                  <select
                    required
                    value={productId}
                    onChange={(e) => setProductId(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-brand-600"
                  >
                    <option value="">Select product</option>
                    {products.map((prod) => (
                      <option key={prod.id} value={prod.id}>
                        {prod.name} ({prod.sku})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Quantity
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    step={1}
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    placeholder="Enter quantity to transfer"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-brand-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Notes (Optional)
                  </label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Reason or dispatch reference"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-brand-600"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-brand-700 hover:bg-brand-600 text-white rounded-xl text-xs font-semibold shadow disabled:opacity-50"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Transferring...</span>
                      </>
                    ) : (
                      <span>Execute Transfer</span>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
