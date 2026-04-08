"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { PipelineBar } from "@/components/opportunities/PipelineBar";
import { TaskList } from "@/components/opportunities/TaskList";
import { StageBadge } from "@/components/ui/Badge";
import { Avatar } from "@/components/ui/Avatar";
import { formatCurrency, formatDate } from "@/lib/utils";
import { STAGE_LABELS, CONTRACT_TYPE_LABELS, COUNTRIES } from "@/types";
import type { Opportunity, Stage, ContractType, User } from "@/types";
import {
  ArrowLeft, Save, ExternalLink, Upload, Calendar,
  DollarSign, FileText, Users, Link as LinkIcon, Edit3, X
} from "lucide-react";
import toast from "react-hot-toast";

interface PageProps {
  params: { id: string };
}

export default function OpportunityDetailPage({ params }: PageProps) {
  const { id } = params;
  const router = useRouter();
  const { user } = useAuth();

  const [opp, setOpp] = useState<Opportunity | null>(null);
  const [users, setUsers] = useState<Pick<User, "id" | "name" | "email">[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  // Form state
  const [form, setForm] = useState({
    name: "",
    country: "",
    arr: "",
    tcv: "",
    contractDurationMonths: "",
    contractType: "" as ContractType | "",
    targetNextStageDate: "",
    targetSignatureDate: "",
    notes: "",
    salesOwnerId: "",
    csOwnerId: "",
    mondayBoardUrl: "https://pixellot-ensemble.monday.com/boards/9328321451/",
    mondayGroupUrl: "",
  });

  const [logoPreview, setLogoPreview] = useState<string | null>(null);

  const canEdit = user?.role === "SUPER_ADMIN" || user?.role === "ADMIN" || user?.role === "USER";

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [oppRes, usersRes] = await Promise.all([
        fetch(`/api/opportunities/${id}`),
        fetch("/api/users"),
      ]);

      if (!oppRes.ok) {
        toast.error("Opportunity not found");
        router.push("/opportunities");
        return;
      }

      const oppData = await oppRes.json();
      setOpp(oppData.data);
      populateForm(oppData.data);

      if (usersRes.ok) {
        const usersData = await usersRes.json();
        setUsers(usersData.data || []);
      }
    } catch {
      toast.error("Failed to load data");
    } finally {
      setLoading(false);
    }
  }, [id, router]);

  function populateForm(o: Opportunity) {
    setForm({
      name: o.name,
      country: o.country || "",
      arr: o.arr ? String(o.arr) : "",
      tcv: o.tcv ? String(o.tcv) : "",
      contractDurationMonths: o.contractDurationMonths ? String(o.contractDurationMonths) : "",
      contractType: o.contractType || "",
      targetNextStageDate: o.targetNextStageDate
        ? new Date(o.targetNextStageDate).toISOString().slice(0, 10)
        : "",
      targetSignatureDate: o.targetSignatureDate
        ? new Date(o.targetSignatureDate).toISOString().slice(0, 10)
        : "",
      notes: o.notes || "",
      salesOwnerId: o.salesOwnerId || "",
      csOwnerId: o.csOwnerId || "",
      mondayBoardUrl: o.mondayBoardUrl || "https://pixellot-ensemble.monday.com/boards/9328321451/",
      mondayGroupUrl: o.mondayGroupUrl || "",
    });
  }

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Auto-calculate TCV = ARR × months
  const isTcvManualRef = useRef(false);
  useEffect(() => {
    if (isTcvManualRef.current) return;
    const arr = parseFloat(form.arr.replace(/,/g, "")) || 0;
    const months = parseInt(form.contractDurationMonths) || 0;
    if (arr > 0 && months > 0) {
      const tcv = arr * (months / 12);
      setForm((prev) => ({ ...prev, tcv: String(Math.round(tcv)) }));
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.arr, form.contractDurationMonths]);

  function formatNumberInput(value: string): string {
    const digits = value.replace(/[^\d]/g, "");
    return digits ? Number(digits).toLocaleString("en-US") : "";
  }

  function handleLogoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Logo must be under 5MB");
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      setLogoPreview(ev.target?.result as string);
    };
    reader.readAsDataURL(file);
  }

  async function handleStageChange(stage: Stage, step: number) {
    if (!opp) return;
    try {
      const res = await fetch(`/api/opportunities/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stage, stageStep: step }),
      });
      if (res.ok) {
        const data = await res.json();
        setOpp(data.data);
        toast.success(`Stage updated to ${STAGE_LABELS[stage]} - Step ${step}`);
      }
    } catch {
      toast.error("Failed to update stage");
    }
  }

  async function handleSave() {
    setSaving(true);
    try {
      const stripCommas = (v: string) => v.replace(/,/g, "");
      const body = JSON.stringify({
        name: form.name,
        country: form.country || null,
        arr: form.arr ? Number(stripCommas(form.arr)) : undefined,
        tcv: form.tcv ? Number(stripCommas(form.tcv)) : undefined,
        contractDurationMonths: form.contractDurationMonths
          ? Number(form.contractDurationMonths)
          : null,
        contractType: form.contractType || null,
        notes: form.notes || null,
        salesOwnerId: form.salesOwnerId || null,
        csOwnerId: form.csOwnerId || null,
        targetNextStageDate: form.targetNextStageDate
          ? new Date(form.targetNextStageDate).toISOString()
          : null,
        targetSignatureDate: form.targetSignatureDate
          ? new Date(form.targetSignatureDate).toISOString()
          : null,
        mondayBoardUrl: form.mondayBoardUrl || null,
        mondayGroupUrl: form.mondayGroupUrl || null,
        ...(logoPreview && { logoUrl: logoPreview }),
      });
      const headers: Record<string, string> = { "Content-Type": "application/json" };

      const res = await fetch(`/api/opportunities/${id}`, {
        method: "PATCH",
        headers,
        body,
      });

      if (res.ok) {
        const data = await res.json();
        setOpp(data.data);
        setLogoPreview(null);
        setIsEditing(false);
        toast.success("Opportunity saved");
      } else {
        const data = await res.json();
        toast.error(data.error || "Failed to save");
      }
    } catch {
      toast.error("Network error");
    } finally {
      setSaving(false);
    }
  }

  function cancelEdit() {
    if (opp) populateForm(opp);
    setLogoPreview(null);
    setIsEditing(false);
  }

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto space-y-5 animate-pulse">
        <div className="h-8 w-48 bg-gray-100 rounded" />
        <div className="card p-6 h-48 bg-gray-100" />
        <div className="card p-6 h-32 bg-gray-100" />
      </div>
    );
  }

  if (!opp) return (
    <div className="max-w-5xl mx-auto text-center py-20">
      <p className="text-gray-500 mb-4">Could not load this opportunity.</p>
      <button onClick={() => router.push("/opportunities")} className="btn-secondary text-sm">
        Back to Opportunities
      </button>
    </div>
  );

  const currentLogo = logoPreview || opp.logoUrl;

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      {/* Back + Actions */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => router.push("/opportunities")}
          className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Opportunities
        </button>

        {canEdit && (
          <div className="flex items-center gap-2">
            {isEditing ? (
              <>
                <button onClick={cancelEdit} className="btn-secondary text-sm flex items-center gap-1.5">
                  <X className="w-4 h-4" /> Cancel
                </button>
                <button onClick={handleSave} disabled={saving} className="btn-primary text-sm flex items-center gap-1.5">
                  <Save className="w-4 h-4" />
                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </>
            ) : (
              <button onClick={() => { isTcvManualRef.current = false; setIsEditing(true); }} className="btn-primary text-sm flex items-center gap-1.5">
                <Edit3 className="w-4 h-4" /> Edit
              </button>
            )}
          </div>
        )}
      </div>

      {/* Header Card */}
      <div className="card p-6">
        <div className="flex items-start gap-5">
          {/* Logo */}
          <div className="flex-shrink-0">
            {currentLogo ? (
              <div className="w-20 h-20 rounded-2xl overflow-hidden border border-gray-200">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={currentLogo} alt={opp.name} className="w-full h-full object-cover" />
              </div>
            ) : (
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-pixellot-blue to-pixellot-blue-dark flex items-center justify-center text-white text-2xl font-bold">
                {opp.name[0]}
              </div>
            )}
            {isEditing && (
              <label className="mt-2 flex items-center gap-1 text-xs text-pixellot-blue cursor-pointer hover:underline">
                <Upload className="w-3.5 h-3.5" />
                Upload logo
                <input type="file" accept="image/*" onChange={handleLogoChange} className="hidden" />
              </label>
            )}
          </div>

          {/* Name + country + stage */}
          <div className="flex-1">
            {isEditing ? (
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="input-field text-xl font-bold flex-1"
                  placeholder="Opportunity name"
                />
                <select
                  value={form.country}
                  onChange={(e) => setForm({ ...form, country: e.target.value })}
                  className="input-field w-48 text-sm"
                >
                  <option value="">Country</option>
                  {COUNTRIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
            ) : (
              <div className="flex items-center gap-3 flex-wrap">
                <h2 className="text-xl font-bold text-gray-900">{opp.name}</h2>
                {opp.country && (
                  <span className="text-sm text-gray-500 bg-gray-100 px-2.5 py-0.5 rounded-full">
                    {opp.country}
                  </span>
                )}
              </div>
            )}
            <div className="flex items-center gap-3 mt-2">
              <StageBadge stage={opp.stage} label={STAGE_LABELS[opp.stage]} />
              <span className="text-sm text-gray-400">Step {opp.stageStep}</span>
            </div>
          </div>

          {/* Monday.com Button */}
          {opp.mondayGroupUrl && (
            <a
              href={opp.mondayGroupUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 px-4 py-2 bg-[#FF3D57] hover:bg-[#e02e45] text-white text-sm font-medium rounded-lg transition-colors flex-shrink-0"
            >
              <ExternalLink className="w-4 h-4" />
              View on Monday.com
            </a>
          )}
        </div>
      </div>

      {/* Pipeline Stage Bar */}
      <div className="card p-6">
        <h3 className="text-sm font-semibold text-gray-700 mb-6">Pipeline Progress</h3>
        <PipelineBar
          currentStage={opp.stage}
          currentStep={opp.stageStep}
          canEdit={canEdit}
          onStageChange={handleStageChange}
        />
      </div>

      {/* Main Details Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Dates & Financials */}
        <div className="lg:col-span-2 space-y-5">
          {/* Financial Details */}
          <div className="card p-6">
            <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center gap-2">
              <DollarSign className="w-4 h-4" /> Financial Details
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">ARR (USD)</label>
                {isEditing ? (
                  <input
                    type="text"
                    inputMode="numeric"
                    value={formatNumberInput(form.arr)}
                    onChange={(e) => {
                      isTcvManualRef.current = false;
                      setForm({ ...form, arr: e.target.value.replace(/,/g, "") });
                    }}
                    className="input-field"
                    placeholder="0"
                  />
                ) : (
                  <p className="text-lg font-semibold text-gray-900">{formatCurrency(opp.arr)}</p>
                )}
              </div>
              <div>
                <label className="label">TCV (USD) <span className="text-xs text-gray-400 font-normal">(auto: ARR × years)</span></label>
                {isEditing ? (
                  <input
                    type="text"
                    inputMode="numeric"
                    value={formatNumberInput(form.tcv)}
                    onChange={(e) => {
                      isTcvManualRef.current = true;
                      setForm({ ...form, tcv: e.target.value.replace(/,/g, "") });
                    }}
                    className="input-field"
                    placeholder="0"
                  />
                ) : (
                  <p className="text-lg font-semibold text-gray-900">{formatCurrency(opp.tcv)}</p>
                )}
              </div>
              <div>
                <label className="label">Contract Duration (months)</label>
                {isEditing ? (
                  <input
                    type="number"
                    value={form.contractDurationMonths}
                    onChange={(e) => setForm({ ...form, contractDurationMonths: e.target.value })}
                    className="input-field"
                    placeholder="e.g. 36"
                    min="1"
                  />
                ) : (
                  <p className="text-sm text-gray-900">
                    {opp.contractDurationMonths ? `${opp.contractDurationMonths} months` : "—"}
                  </p>
                )}
              </div>
              <div>
                <label className="label">Contract Type</label>
                {isEditing ? (
                  <select
                    value={form.contractType}
                    onChange={(e) => setForm({ ...form, contractType: e.target.value as ContractType | "" })}
                    className="input-field"
                  >
                    <option value="">Select type</option>
                    {(Object.entries(CONTRACT_TYPE_LABELS) as [ContractType, string][]).map(([k, v]) => (
                      <option key={k} value={k}>{v}</option>
                    ))}
                  </select>
                ) : (
                  <p className="text-sm text-gray-900">
                    {opp.contractType ? CONTRACT_TYPE_LABELS[opp.contractType] : "—"}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Dates */}
          <div className="card p-6">
            <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center gap-2">
              <Calendar className="w-4 h-4" /> Key Dates
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Target Next Gate Date</label>
                {isEditing ? (
                  <input
                    type="date"
                    value={form.targetNextStageDate}
                    onChange={(e) => setForm({ ...form, targetNextStageDate: e.target.value })}
                    className="input-field"
                  />
                ) : (
                  <p className="text-sm text-gray-900">{formatDate(opp.targetNextStageDate)}</p>
                )}
              </div>
              <div>
                <label className="label">Target Signature Date</label>
                {isEditing ? (
                  <input
                    type="date"
                    value={form.targetSignatureDate}
                    onChange={(e) => setForm({ ...form, targetSignatureDate: e.target.value })}
                    className="input-field"
                  />
                ) : (
                  <p className="text-sm text-gray-900">{formatDate(opp.targetSignatureDate)}</p>
                )}
              </div>
            </div>
          </div>

          {/* Notes */}
          <div className="card p-6">
            <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center gap-2">
              <FileText className="w-4 h-4" /> Notes
            </h3>
            {isEditing ? (
              <textarea
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                rows={5}
                className="input-field resize-none"
                placeholder="Add notes about this opportunity..."
              />
            ) : (
              <p className="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed">
                {opp.notes || <span className="text-gray-400 italic">No notes added</span>}
              </p>
            )}
          </div>
        </div>

        {/* Right Sidebar */}
        <div className="space-y-5">
          {/* Owners */}
          <div className="card p-6">
            <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center gap-2">
              <Users className="w-4 h-4" /> Ownership
            </h3>
            <div className="space-y-4">
              <div>
                <label className="label">Sales Owner</label>
                {isEditing ? (
                  <select
                    value={form.salesOwnerId}
                    onChange={(e) => setForm({ ...form, salesOwnerId: e.target.value })}
                    className="input-field"
                  >
                    <option value="">Unassigned</option>
                    {users.map((u) => (
                      <option key={u.id} value={u.id}>{u.name}</option>
                    ))}
                  </select>
                ) : opp.salesOwner ? (
                  <div className="flex items-center gap-2 mt-1">
                    <Avatar name={opp.salesOwner.name} size="sm" />
                    <div>
                      <p className="text-sm font-medium text-gray-900">{opp.salesOwner.name}</p>
                      <p className="text-xs text-gray-400">{opp.salesOwner.email}</p>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-gray-400">Unassigned</p>
                )}
              </div>
              <div>
                <label className="label">CS Owner</label>
                {isEditing ? (
                  <select
                    value={form.csOwnerId}
                    onChange={(e) => setForm({ ...form, csOwnerId: e.target.value })}
                    className="input-field"
                  >
                    <option value="">Unassigned</option>
                    {users.map((u) => (
                      <option key={u.id} value={u.id}>{u.name}</option>
                    ))}
                  </select>
                ) : opp.csOwner ? (
                  <div className="flex items-center gap-2 mt-1">
                    <Avatar name={opp.csOwner.name} size="sm" />
                    <div>
                      <p className="text-sm font-medium text-gray-900">{opp.csOwner.name}</p>
                      <p className="text-xs text-gray-400">{opp.csOwner.email}</p>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-gray-400">Unassigned</p>
                )}
              </div>
            </div>
          </div>

          {/* Monday.com Links */}
          <div className="card p-6">
            <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center gap-2">
              <LinkIcon className="w-4 h-4" /> Monday.com
            </h3>
            {isEditing ? (
              <div className="space-y-3">
                <div>
                  <label className="label">Board URL</label>
                  <input
                    type="url"
                    value={form.mondayBoardUrl}
                    onChange={(e) => setForm({ ...form, mondayBoardUrl: e.target.value })}
                    className="input-field"
                    placeholder="https://monday.com/boards/..."
                  />
                </div>
                <div>
                  <label className="label">Group URL</label>
                  <input
                    type="url"
                    value={form.mondayGroupUrl}
                    onChange={(e) => setForm({ ...form, mondayGroupUrl: e.target.value })}
                    className="input-field"
                    placeholder="https://monday.com/boards/...groups/..."
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                {opp.mondayBoardUrl && (
                  <a
                    href={opp.mondayBoardUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 text-sm text-pixellot-blue hover:underline"
                  >
                    <ExternalLink className="w-4 h-4" />
                    View Board
                  </a>
                )}
                {opp.mondayGroupUrl && (
                  <a
                    href={opp.mondayGroupUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 text-sm text-pixellot-blue hover:underline"
                  >
                    <ExternalLink className="w-4 h-4" />
                    View Group
                  </a>
                )}
                {!opp.mondayBoardUrl && !opp.mondayGroupUrl && (
                  <p className="text-sm text-gray-400">No Monday.com links added</p>
                )}
              </div>
            )}
          </div>

          {/* Metadata */}
          <div className="card p-4">
            <div className="space-y-2 text-xs text-gray-400">
              <div className="flex justify-between">
                <span>Created</span>
                <span>{formatDate(opp.createdAt)}</span>
              </div>
              <div className="flex justify-between">
                <span>Last updated</span>
                <span>{formatDate(opp.updatedAt)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tasks */}
      <div className="card p-6">
        <TaskList
          opportunityId={id}
          tasks={opp.tasks || []}
          users={users}
          canEdit={canEdit}
          onUpdate={fetchData}
        />
      </div>
    </div>
  );
}
