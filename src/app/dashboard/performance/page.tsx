"use client";

import { useState, useEffect, useCallback } from "react";
import {
  TrendingUp,
  Users,
  Calendar,
  CircleDollarSign,
  Sparkles,
  CheckCircle2,
  Printer,
  Search,
  BarChart3,
  AlertCircle,
  Loader2,
  X,
  Phone,
  Mail,
} from "lucide-react";

interface MemberPerf {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  role: string;
  salesCount: number;
  salesRevenue: number;
  paymentsCount: number;
  paymentsCollected: number;
  jobsAssigned: number;
  jobsCreated: number;
  jobsCompleted: number;
  jobCompletionRate: number;
  jobRevenue: number;
  customersAdded: number;
  followUpsTotal: number;
  followUpsCompleted: number;
}

function toISODate(d: Date) {
  return d.toISOString().split("T")[0];
}

export default function TeamPerformancePage() {
  const today = toISODate(new Date());
  const firstOfMonth = toISODate(
    new Date(new Date().getFullYear(), new Date().getMonth(), 1)
  );

  const [startDate, setStartDate] = useState(firstOfMonth);
  const [endDate, setEndDate] = useState(today);
  const [roleFilter, setRoleFilter] = useState<"ALL" | "ADMIN" | "STAFF">("ALL");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<any | null>(null);
  const [selectedMember, setSelectedMember] = useState<MemberPerf | null>(null);

  const loadPerformance = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (startDate) params.set("startDate", startDate);
      if (endDate) params.set("endDate", endDate);
      if (roleFilter !== "ALL") params.set("role", roleFilter);

      const res = await fetch(`/api/reports/performance?${params.toString()}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to load performance report");
      setData(json);
    } catch (err: any) {
      setError(err.message || "Failed to load performance report");
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate, roleFilter]);

  useEffect(() => {
    loadPerformance();
  }, [loadPerformance]);

  function applyDatePreset(preset: "TODAY" | "7D" | "MONTH" | "30D" | "ALL") {
    const now = new Date();
    const end = toISODate(now);
    if (preset === "TODAY") {
      setStartDate(end);
      setEndDate(end);
    } else if (preset === "7D") {
      const d = new Date(now);
      d.setDate(d.getDate() - 6);
      setStartDate(toISODate(d));
      setEndDate(end);
    } else if (preset === "MONTH") {
      setStartDate(toISODate(new Date(now.getFullYear(), now.getMonth(), 1)));
      setEndDate(end);
    } else if (preset === "30D") {
      const d = new Date(now);
      d.setDate(d.getDate() - 29);
      setStartDate(toISODate(d));
      setEndDate(end);
    } else {
      setStartDate("");
      setEndDate("");
    }
  }

  const members: MemberPerf[] = (data?.members || []).filter((m: MemberPerf) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      m.name.toLowerCase().includes(q) ||
      (m.email || "").toLowerCase().includes(q) ||
      (m.phone || "").toLowerCase().includes(q)
    );
  });

  const maxMemberRevenue = Math.max(
    1,
    ...members.map((m) => m.salesRevenue + m.jobRevenue)
  );

  const company = data?.company;
  const dailyTrend: Array<{
    date: string;
    salesRevenue: number;
    collected: number;
    jobsCompleted: number;
  }> = data?.dailyTrend || [];

  return (
    <div className="space-y-5 max-w-7xl mx-auto pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-brand-700" />
            <h1 className="text-lg sm:text-xl font-bold text-slate-900">
              Company, Manager &amp; Staff Performance
            </h1>
          </div>
          <p className="text-xs text-slate-500">
            Track company revenue, money collected, cleaning jobs completed, and individual team performance by date.
          </p>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50 shadow-xs self-start sm:self-auto print:hidden"
        >
          <Printer className="w-3.5 h-3.5" />
          <span>Print Report</span>
        </button>
      </div>

      {/* Date & Role Filters */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-3 print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-semibold text-slate-500 mr-1 inline-flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" /> Quick Dates:
            </span>
            {[
              { id: "TODAY" as const, label: "Today" },
              { id: "7D" as const, label: "Last 7 Days" },
              { id: "MONTH" as const, label: "This Month" },
              { id: "30D" as const, label: "Last 30 Days" },
              { id: "ALL" as const, label: "All Time" },
            ].map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => applyDatePreset(p.id)}
                className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-brand-50 hover:text-brand-700 text-slate-700 text-[11px] font-semibold transition-colors"
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
            {(["ALL", "ADMIN", "STAFF"] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRoleFilter(r)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors ${
                  roleFilter === r
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                {r === "ALL" ? "All Team" : r === "ADMIN" ? "Admins" : "Staff"}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-3">
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              From Date
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-brand-600"
            />
          </div>
          <div className="sm:col-span-3">
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              To Date
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-brand-600"
            />
          </div>
          <div className="sm:col-span-6">
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Search Person
            </label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by staff or admin name, phone, email..."
                className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-brand-600"
              />
            </div>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 flex items-center justify-center gap-2 text-xs text-slate-500">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>Calculating company &amp; team performance...</span>
        </div>
      ) : error ? (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 text-xs text-rose-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      ) : company ? (
        <>
          {/* Company-Wide Performance Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
              <div className="flex items-center justify-between text-slate-400">
                <span className="text-[11px] font-bold uppercase">Total Sales Billed</span>
                <TrendingUp className="w-4 h-4 text-brand-700" />
              </div>
              <p className="text-xl sm:text-2xl font-black text-slate-900 mt-1 font-mono">
                ₹{Number(company.totalSalesRevenue).toLocaleString("en-IN")}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {company.totalSalesCount} finalized • {company.draftSalesCount} drafts
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
              <div className="flex items-center justify-between text-slate-400">
                <span className="text-[11px] font-bold uppercase">Money Collected</span>
                <CircleDollarSign className="w-4 h-4 text-emerald-600" />
              </div>
              <p className="text-xl sm:text-2xl font-black text-emerald-700 mt-1 font-mono">
                ₹{Number(company.totalPaymentsCollected).toLocaleString("en-IN")}
              </p>
              <p className="text-[11px] text-rose-600 font-semibold mt-0.5">
                Due: ₹{Number(company.totalPendingDue).toLocaleString("en-IN")}
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
              <div className="flex items-center justify-between text-slate-400">
                <span className="text-[11px] font-bold uppercase">Cleaning Jobs</span>
                <Sparkles className="w-4 h-4 text-purple-600" />
              </div>
              <p className="text-xl sm:text-2xl font-black text-slate-900 mt-1">
                {company.completedJobs} / {company.totalJobs}
              </p>
              <p className="text-[11px] text-emerald-700 font-semibold mt-0.5">
                {company.serviceCompletionRate}% completed • ₹
                {Number(company.serviceRevenue).toLocaleString("en-IN")}
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
              <div className="flex items-center justify-between text-slate-400">
                <span className="text-[11px] font-bold uppercase">Net Cashflow</span>
                <BarChart3 className="w-4 h-4 text-indigo-600" />
              </div>
              <p
                className={`text-xl sm:text-2xl font-black mt-1 font-mono ${
                  company.netCashflow >= 0 ? "text-slate-900" : "text-rose-600"
                }`}
              >
                ₹{Number(company.netCashflow).toLocaleString("en-IN")}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Expenses: ₹{Number(company.totalExpenses).toLocaleString("en-IN")}
              </p>
            </div>
          </div>

          {/* Secondary Company Activity Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs">
              <span className="text-slate-500">New Customers Added</span>
              <p className="text-base font-bold text-slate-900 mt-0.5">
                {company.customersAdded}
              </p>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs">
              <span className="text-slate-500">Active / Pending Jobs</span>
              <p className="text-base font-bold text-amber-700 mt-0.5">{company.activeJobs}</p>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs">
              <span className="text-slate-500">Cancelled Jobs</span>
              <p className="text-base font-bold text-rose-600 mt-0.5">
                {company.cancelledJobs}
              </p>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs">
              <span className="text-slate-500">Follow-ups Completed</span>
              <p className="text-base font-bold text-emerald-700 mt-0.5">
                {company.followUpsCompleted} / {company.followUpsTotal}
              </p>
            </div>
          </div>

          {/* Daily Trend Strip */}
          {dailyTrend.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3">
              <h2 className="text-sm font-bold text-slate-900">
                Recent Daily Activity (Sales, Collections &amp; Completed Jobs)
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10px]">
                    <tr>
                      <th className="py-2 px-3">Date</th>
                      <th className="py-2 px-3 text-right">Sales Billed</th>
                      <th className="py-2 px-3 text-right">Money Collected</th>
                      <th className="py-2 px-3 text-center">Jobs Completed</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {dailyTrend.map((day) => (
                      <tr key={day.date} className="hover:bg-slate-50">
                        <td className="py-2 px-3 font-medium text-slate-800">
                          {new Date(day.date).toLocaleDateString("en-IN", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                          })}
                        </td>
                        <td className="py-2 px-3 text-right font-mono font-semibold text-slate-900">
                          ₹{day.salesRevenue.toLocaleString("en-IN")}
                        </td>
                        <td className="py-2 px-3 text-right font-mono font-semibold text-emerald-700">
                          ₹{day.collected.toLocaleString("en-IN")}
                        </td>
                        <td className="py-2 px-3 text-center font-bold text-purple-700">
                          {day.jobsCompleted}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Individual Admin & Staff Performance */}
          <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-brand-700" />
                <h2 className="text-sm sm:text-base font-bold text-slate-900">
                  Team Performance Breakdown ({members.length})
                </h2>
              </div>
              <span className="text-xs text-slate-400">Click any person for full details</span>
            </div>

            {members.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                No team members match the current filter.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase text-[10px]">
                    <tr>
                      <th className="py-3 px-4">Team Member</th>
                      <th className="py-3 px-4 text-center">Cleaning Jobs</th>
                      <th className="py-3 px-4 text-right">Service Value</th>
                      <th className="py-3 px-4 text-right">Sales Billed</th>
                      <th className="py-3 px-4 text-right">Money Collected</th>
                      <th className="py-3 px-4 text-center">Customers</th>
                      <th className="py-3 px-4 text-center">Follow-ups</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {members.map((m) => {
                      const totalContribution = m.salesRevenue + m.jobRevenue;
                      const barPct = Math.round((totalContribution / maxMemberRevenue) * 100);
                      return (
                        <tr
                          key={m.id}
                          onClick={() => setSelectedMember(m)}
                          className="hover:bg-slate-50 cursor-pointer transition-colors"
                        >
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-slate-900">{m.name}</span>
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                  m.role === "SUPERADMIN"
                                    ? "bg-emerald-100 text-emerald-800"
                                    : m.role === "ADMIN"
                                      ? "bg-indigo-100 text-indigo-800"
                                      : "bg-slate-200 text-slate-700"
                                }`}
                              >
                                {m.role}
                              </span>
                            </div>
                            <div className="w-36 bg-slate-100 h-1.5 rounded-full mt-1.5 overflow-hidden">
                              <div
                                className="bg-brand-600 h-1.5 rounded-full"
                                style={{ width: `${barPct}%` }}
                              />
                            </div>
                          </td>
                          <td className="py-3 px-4 text-center">
                            <span className="font-bold text-slate-900">
                              {m.jobsCompleted} / {m.jobsAssigned}
                            </span>
                            <span className="block text-[10px] text-emerald-700 font-semibold">
                              {m.jobCompletionRate}% done
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right font-mono font-semibold text-slate-800">
                            ₹{m.jobRevenue.toLocaleString("en-IN")}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <span className="font-mono font-bold text-slate-900 block">
                              ₹{m.salesRevenue.toLocaleString("en-IN")}
                            </span>
                            <span className="text-[10px] text-slate-400">
                              {m.salesCount} invoices
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right">
                            <span className="font-mono font-bold text-emerald-700 block">
                              ₹{m.paymentsCollected.toLocaleString("en-IN")}
                            </span>
                            <span className="text-[10px] text-slate-400">
                              {m.paymentsCount} receipts
                            </span>
                          </td>
                          <td className="py-3 px-4 text-center font-bold text-slate-700">
                            {m.customersAdded}
                          </td>
                          <td className="py-3 px-4 text-center font-bold text-slate-700">
                            {m.followUpsCompleted} / {m.followUpsTotal}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      ) : null}

      {/* Person Detail Modal */}
      {selectedMember && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-5 space-y-4 shadow-xl">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-slate-900 text-base">{selectedMember.name}</h3>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">
                    {selectedMember.role}
                  </span>
                </div>
                <div className="flex flex-wrap gap-3 text-xs text-slate-500 mt-1">
                  {selectedMember.phone && (
                    <span className="inline-flex items-center gap-1">
                      <Phone className="w-3 h-3" /> {selectedMember.phone}
                    </span>
                  )}
                  {selectedMember.email && (
                    <span className="inline-flex items-center gap-1">
                      <Mail className="w-3 h-3" /> {selectedMember.email}
                    </span>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedMember(null)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-slate-500">Cleaning Jobs Completed</span>
                <p className="text-lg font-black text-slate-900 mt-0.5">
                  {selectedMember.jobsCompleted} / {selectedMember.jobsAssigned} (
                  {selectedMember.jobCompletionRate}%)
                </p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-slate-500">Service Value</span>
                <p className="text-lg font-black text-purple-700 mt-0.5 font-mono">
                  ₹{selectedMember.jobRevenue.toLocaleString("en-IN")}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-slate-500">Sales Billed ({selectedMember.salesCount})</span>
                <p className="text-lg font-black text-slate-900 mt-0.5 font-mono">
                  ₹{selectedMember.salesRevenue.toLocaleString("en-IN")}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                <span className="text-emerald-700">
                  Money Collected ({selectedMember.paymentsCount})
                </span>
                <p className="text-lg font-black text-emerald-800 mt-0.5 font-mono">
                  ₹{selectedMember.paymentsCollected.toLocaleString("en-IN")}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-slate-500">Customers Added</span>
                <p className="text-base font-bold text-slate-900 mt-0.5">
                  {selectedMember.customersAdded}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-slate-500">Follow-ups Done</span>
                <p className="text-base font-bold text-slate-900 mt-0.5">
                  {selectedMember.followUpsCompleted} / {selectedMember.followUpsTotal}
                </p>
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setSelectedMember(null)}
                className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-semibold hover:bg-slate-800"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
