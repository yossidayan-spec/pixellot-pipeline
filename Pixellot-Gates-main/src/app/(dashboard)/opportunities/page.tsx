"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { StageBadge } from "@/components/ui/Badge";
import { Avatar } from "@/components/ui/Avatar";
import { EmptyState } from "@/components/ui/EmptyState";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Modal } from "@/components/ui/Modal";
import { formatCurrency, formatDate } from "@/lib/utils";
import { STAGE_LABELS, STAGE_ORDER, CONTRACT_TYPE_LABELS } from "@/types";
import type { Opportunity, Stage } from "@/types";
import {
  Plus, Download, Search, Filter, ArrowUpDown,
  ArrowUp, ArrowDown, Trash2, Edit, Briefcase, X
} from "lucide-react";
import toast from "react-hot-toast";

type SortField = "name" | "arr" | "tcv" | "targetSignatureDate" | "stage" | "createdAt" | "salesOwner";
type SortOrder = "asc" | "desc";

export default function OpportunitiesPage() {
  const router = useRouter();
  const { user } = useAuth();

  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  const [search, setSearch] = useState("");
  const [stageFilter, setStageFilter] = useState<Stage | "">("");
  const [sortBy, setSortBy] = useState<SortField>("createdAt");
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc");
  const [page, setPage] = useState(1);
  const pageSize = 20;

  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newOppName, setNewOppName] = useState("");

  const canDelete = user?.role === "ADMIN" || user?.role === "SUPER_ADMIN";
  const canCreate = user?.role !== "VIEWER";

  const fetchOpportunities = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: String(pageSize),
        sortBy,
        sortOrder,
      });
      if (search) params.set("search", search);
      if (stageFilter) params.set("stage", stageFilter);

      const res = await fetch(`/api/opportunities?${params}`);
      if (res.ok) {
        const data = await res.json();
        setOpportunities(data.data);
        setTotal(data.total);
      }
    } catch {
      toast.error("Failed to load opportunities");
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, search, stageFilter, sortBy, sortOrder]);

  useEffect(() => {
    fetchOpportunities();
  }, [fetchOpportunities]);

  // Debounce search
  useEffect(() => {
    setPage(1);
  }, [search, stageFilter]);

  function handleSort(field: SortField) {
    if (sortBy === field) {
      setSortOrder((o) => (o === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(field);
      setSortOrder("asc");
    }
    setPage(1);
  }

  function SortIcon({ field }: { field: SortField }) {
    if (sortBy !== field) return <ArrowUpDown className="w-3.5 h-3.5 text-gray-400" />;
    return sortOrder === "asc"
      ? <ArrowUp className="w-3.5 h-3.5 text-pixellot-blue" />
      : <ArrowDown className="w-3.5 h-3.5 text-pixellot-blue" />;
  }

  async function handleDelete() {
    if (!deleteId) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/opportunities/${deleteId}`, { method: "DELETE" });
      if (res.ok) {
        toast.success("Opportunity deleted");
        fetchOpportunities();
      } else {
        const data = await res.json();
        toast.error(data.error || "Failed to delete");
      }
    } catch {
      toast.error("Network error");
    } finally {
      setDeleting(false);
      setDeleteId(null);
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!newOppName.trim()) return;
    setCreating(true);
    try {
      const res = await fetch("/api/opportunities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newOppName.trim() }),
      });
      const data = await res.json();
      if (res.ok) {
        toast.success("Opportunity created");
        setShowCreateModal(false);
        setNewOppName("");
        router.push(`/opportunities/${data.data.id}`);
      } else {
        toast.error(data.error || "Failed to create");
      }
    } catch {
      toast.error("Network error");
    } finally {
      setCreating(false);
    }
  }

  async function handleExport() {
    setExporting(true);
    try {
      const res = await fetch("/api/opportunities/export");
      if (!res.ok) throw new Error();
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `pixellot-opportunities-${new Date().toISOString().slice(0, 10)}.xlsx`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("Exported to Excel");
    } catch {
      toast.error("Export failed");
    } finally {
      setExporting(false);
    }
  }

  const totalPages = Math.ceil(total / pageSize);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-gray-900">Opportunities</h2>
          <p className="text-sm text-gray-500 mt-0.5">{total} total opportunities</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleExport}
            disabled={exporting}
            className="btn-secondary flex items-center gap-2 text-sm"
          >
            <Download className="w-4 h-4" />
            Export
          </button>
          {canCreate && (
            <button
              onClick={() => setShowCreateModal(true)}
              className="btn-primary flex items-center gap-2 text-sm"
            >
              <Plus className="w-4 h-4" />
              New Opportunity
            </button>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="card p-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search opportunities..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input-field pl-9"
            />
            {search && (
              <button
                onClick={() => setSearch("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <div className="relative">
            <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <select
              value={stageFilter}
              onChange={(e) => setStageFilter(e.target.value as Stage | "")}
              className="input-field pl-9 pr-8 appearance-none cursor-pointer"
            >
              <option value="">All Stages</option>
              {STAGE_ORDER.map((s) => (
                <option key={s} value={s}>{STAGE_LABELS[s]}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 text-xs text-gray-500 uppercase tracking-wider">
                <th className="px-4 py-3 text-left font-medium w-10">Logo</th>
                <th className="px-4 py-3 text-left font-medium">
                  <button
                    onClick={() => handleSort("name")}
                    className="flex items-center gap-1 hover:text-gray-800"
                  >
                    Name <SortIcon field="name" />
                  </button>
                </th>
                <th className="px-4 py-3 text-left font-medium">
                  <button
                    onClick={() => handleSort("stage")}
                    className="flex items-center gap-1 hover:text-gray-800"
                  >
                    Stage <SortIcon field="stage" />
                  </button>
                </th>
                <th className="px-4 py-3 text-left font-medium">
                  <button
                    onClick={() => handleSort("targetSignatureDate")}
                    className="flex items-center gap-1 hover:text-gray-800"
                  >
                    Next Stage <SortIcon field="targetSignatureDate" />
                  </button>
                </th>
                <th className="px-4 py-3 text-left font-medium">
                  <button
                    onClick={() => handleSort("targetSignatureDate")}
                    className="flex items-center gap-1 hover:text-gray-800"
                  >
                    Signature <SortIcon field="targetSignatureDate" />
                  </button>
                </th>
                <th className="px-4 py-3 text-right font-medium">
                  <button
                    onClick={() => handleSort("arr")}
                    className="flex items-center gap-1 hover:text-gray-800 ml-auto"
                  >
                    ARR <SortIcon field="arr" />
                  </button>
                </th>
                <th className="px-4 py-3 text-right font-medium">
                  <button
                    onClick={() => handleSort("tcv")}
                    className="flex items-center gap-1 hover:text-gray-800 ml-auto"
                  >
                    TCV <SortIcon field="tcv" />
                  </button>
                </th>
                <th className="px-4 py-3 text-left font-medium">
                  <button
                    onClick={() => handleSort("salesOwner")}
                    className="flex items-center gap-1 hover:text-gray-800"
                  >
                    Sales Owner <SortIcon field="salesOwner" />
                  </button>
                </th>
                <th className="px-4 py-3 text-left font-medium">CS Owner</th>
                <th className="px-4 py-3 text-center font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                [...Array(5)].map((_, i) => (
                  <tr key={i} className="border-t border-gray-50">
                    {[...Array(10)].map((_, j) => (
                      <td key={j} className="px-4 py-3">
                        <div className="h-4 bg-gray-100 rounded animate-pulse" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : opportunities.length === 0 ? (
                <tr>
                  <td colSpan={10}>
                    <EmptyState
                      title="No opportunities found"
                      description={search || stageFilter ? "Try adjusting your filters" : "Create your first opportunity to get started"}
                      icon={Briefcase}
                      action={
                        canCreate && !search && !stageFilter ? (
                          <button
                            onClick={() => setShowCreateModal(true)}
                            className="btn-primary text-sm"
                          >
                            <Plus className="w-4 h-4 mr-1.5 inline" />
                            New Opportunity
                          </button>
                        ) : undefined
                      }
                    />
                  </td>
                </tr>
              ) : (
                opportunities.map((opp) => (
                  <tr
                    key={opp.id}
                    className="border-t border-gray-50 hover:bg-blue-50/30 cursor-pointer transition-colors"
                    onClick={() => router.push(`/opportunities/${opp.id}`)}
                  >
                    <td className="px-4 py-3">
                      <Avatar name={opp.name} src={opp.logoUrl} size="sm" />
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-medium text-gray-900 hover:text-pixellot-blue">
                        {opp.name}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <StageBadge stage={opp.stage} label={STAGE_LABELS[opp.stage]} />
                    </td>
                    <td className="px-4 py-3 text-gray-500 text-xs">
                      {formatDate(opp.targetNextStageDate)}
                    </td>
                    <td className="px-4 py-3 text-gray-500 text-xs">
                      {formatDate(opp.targetSignatureDate)}
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-gray-900">
                      {formatCurrency(opp.arr)}
                    </td>
                    <td className="px-4 py-3 text-right text-gray-500">
                      {formatCurrency(opp.tcv)}
                    </td>
                    <td className="px-4 py-3">
                      {opp.salesOwner ? (
                        <div className="flex items-center gap-1.5">
                          <Avatar name={opp.salesOwner.name} size="sm" />
                          <span className="text-xs text-gray-600 truncate max-w-[80px]">
                            {opp.salesOwner.name}
                          </span>
                        </div>
                      ) : (
                        <span className="text-xs text-gray-400">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {opp.csOwner ? (
                        <div className="flex items-center gap-1.5">
                          <Avatar name={opp.csOwner.name} size="sm" />
                          <span className="text-xs text-gray-600 truncate max-w-[80px]">
                            {opp.csOwner.name}
                          </span>
                        </div>
                      ) : (
                        <span className="text-xs text-gray-400">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-center gap-1">
                        <button
                          onClick={() => router.push(`/opportunities/${opp.id}`)}
                          className="p-1.5 rounded-lg hover:bg-blue-100 text-gray-400 hover:text-pixellot-blue transition-colors"
                          title="Edit"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        {canDelete && (
                          <button
                            onClick={() => setDeleteId(opp.id)}
                            className="p-1.5 rounded-lg hover:bg-red-100 text-gray-400 hover:text-red-600 transition-colors"
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100 text-sm">
            <span className="text-gray-500">
              Showing {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)} of {total}
            </span>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="px-3 py-1.5 rounded-lg border border-gray-200 disabled:opacity-40 hover:bg-gray-50"
              >
                Previous
              </button>
              <span className="px-3 py-1.5 text-gray-600">
                {page} / {totalPages}
              </span>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="px-3 py-1.5 rounded-lg border border-gray-200 disabled:opacity-40 hover:bg-gray-50"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Create Modal */}
      <Modal
        isOpen={showCreateModal}
        onClose={() => { setShowCreateModal(false); setNewOppName(""); }}
        title="New Opportunity"
        size="sm"
        footer={
          <>
            <button onClick={() => setShowCreateModal(false)} className="btn-secondary">Cancel</button>
            <button onClick={handleCreate} disabled={creating || !newOppName.trim()} className="btn-primary">
              {creating ? "Creating..." : "Create"}
            </button>
          </>
        }
      >
        <form onSubmit={handleCreate}>
          <label className="label">Opportunity Name *</label>
          <input
            type="text"
            value={newOppName}
            onChange={(e) => setNewOppName(e.target.value)}
            placeholder="e.g. FC Barcelona Digital Suite"
            className="input-field"
            autoFocus
          />
          <p className="mt-2 text-xs text-gray-400">
            You can fill in all other details after creating the opportunity.
          </p>
        </form>
      </Modal>

      {/* Delete Confirm */}
      <ConfirmDialog
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="Delete Opportunity"
        message="Are you sure you want to delete this opportunity? This action cannot be undone and will also delete all associated tasks."
        confirmLabel="Delete"
        variant="danger"
        loading={deleting}
      />
    </div>
  );
}
