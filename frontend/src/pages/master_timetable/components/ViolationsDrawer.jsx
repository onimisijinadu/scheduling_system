import React, { useMemo, useState } from "react";
import {
  X,
  AlertOctagon,
  AlertTriangle,
  Search,
  CheckCircle2,
  Sparkles,
  Filter,
} from "lucide-react";


function formatConstraint(code) {
  return String(code || "CONSTRAINT").replaceAll("_", " ");
}

export default function ViolationsDrawer({
  isOpen,
  onClose,
  violations = [],
  warnings = [],
}) {
  const [activeTab, setActiveTab] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedConstraint, setSelectedConstraint] = useState("ALL");

  const combinedItems = useMemo(() => {
    const hard = violations.map((item, index) => ({
      id: `hard-${index}-${item.constraint}`,
      severity: item.severity,
      constraint: item.constraint,
      message: item.message,
    }));

    const soft = warnings.map((item, index) => ({
      id: `soft-${index}-${item.constraint}`,
      severity: item.severity,
      constraint: item.constraint,
      message: item.message,
    }));

    return [...hard, ...soft];
  }, [violations, warnings]);

  const constraintOptions = useMemo(() => {
    const pool =
      activeTab === "all"
        ? combinedItems
        : combinedItems.filter((item) => item.severity === activeTab);
    return Array.from(new Set(pool.map((item) => item.constraint)));
  }, [combinedItems, activeTab]);

  const filteredItems = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return combinedItems.filter((item) => {
      if (activeTab !== "all" && item.severity !== activeTab) return false;
      if (selectedConstraint !== "ALL" && item.constraint !== selectedConstraint) {
        return false;
      }
      if (!q) return true;
      return (
        item.message.toLowerCase().includes(q) ||
        item.constraint.toLowerCase().includes(q) ||
        formatConstraint(item.constraint).toLowerCase().includes(q)
      );
    });
  }, [combinedItems, activeTab, selectedConstraint, searchTerm]);

  if (!isOpen) return null;

  const hardCount = violations.length;
  const softCount = warnings.length;
  const totalCount = hardCount + softCount;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-[1px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Timetable Constraint Audit"
    >
      <aside
        className="flex h-full w-full max-w-lg flex-col bg-white shadow-2xl border-l border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Constraint Audit Log
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {hardCount === 0
                ? "Zero blocking hard conflicts. Review soft advisories below."
                : `${hardCount} blocking conflict${hardCount > 1 ? "s" : ""} require attention before publishing.`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close audit panel"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center gap-2 border-b border-slate-200 bg-slate-50 px-5 py-3">
          {[
            { id: "all", label: `All (${totalCount})` },
            { id: "hard", label: `Hard (${hardCount})` },
            { id: "soft", label: `Soft (${softCount})` },
          ].map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  setSelectedConstraint("ALL");
                }}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
                  isActive
                    ? tab.id === "hard"
                      ? "bg-rose-600 text-white shadow-sm"
                      : tab.id === "soft"
                        ? "bg-amber-500 text-white shadow-sm"
                        : "bg-slate-900 text-white shadow-sm"
                    : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Search & Constraint Filter */}
        <div className="flex flex-col gap-2.5 border-b border-slate-100 px-5 py-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search course code, cohort, or day..."
              className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-8 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-200"
            />
          </div>

          <div className="relative sm:w-48">
            <Filter className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <select
              value={selectedConstraint}
              onChange={(e) => setSelectedConstraint(e.target.value)}
              className="w-full appearance-none rounded-lg border border-slate-200 bg-white py-2 pl-8 pr-6 text-xs text-slate-700 focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-200"
            >
              <option value="ALL">All constraint types</option>
              {constraintOptions.map((code) => (
                <option key={code} value={code}>
                  {formatConstraint(code)}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Results List */}
        <div className="flex-1 space-y-2.5 overflow-y-auto px-5 py-4">
          {filteredItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 px-6 py-12 text-center">
              <CheckCircle2 className="mb-2 h-8 w-8 text-emerald-500" />
              <p className="text-sm font-medium text-slate-800">
                No matching items
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Try clearing your search or switching filter tabs.
              </p>
            </div>
          ) : (
            filteredItems.map((item) => {
              const isHard = item.severity === "hard";
              return (
                <div
                  key={item.id}
                  className={`rounded-xl border p-3.5 transition ${
                    isHard
                      ? "border-rose-200 bg-rose-50/70"
                      : "border-amber-200 bg-amber-50/60"
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    {isHard ? (
                      <AlertOctagon className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                    ) : (
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                            isHard
                              ? "bg-rose-100 text-rose-700"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {isHard ? "Hard Blocker" : "Soft Warning"}
                        </span>
                        <span className="text-xs font-semibold text-slate-700">
                          {formatConstraint(item.constraint)}
                        </span>
                      </div>

                      <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
                        {item.message}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-5 py-3 text-xs text-slate-500">
          <span>
            Showing <strong className="text-slate-700">{filteredItems.length}</strong> of{" "}
            <strong className="text-slate-700">{totalCount}</strong>
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-medium text-slate-700 transition hover:bg-slate-100"
          >
            Done
          </button>
        </div>
      </aside>
    </div>
  );
}
