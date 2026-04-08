"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
  Legend,
} from "recharts";
import { formatCurrency } from "@/lib/utils";
import { STAGE_LABELS } from "@/types";
import type { StageMetrics } from "@/types";

const STAGE_COLORS: Record<string, string> = {
  INTEREST: "#F59E0B",
  PROPOSAL: "#3B82F6",
  NEGOTIATION: "#8B5CF6",
  SIGNATURE: "#10B981",
};

interface PipelineChartProps {
  byStage: StageMetrics[];
}

function CustomTooltip({ active, payload, label }: { active?: boolean; payload?: Array<{ name: string; value: number; color: string }>; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-3 shadow-lg text-sm">
      <p className="font-semibold text-gray-800 mb-2">{label}</p>
      {payload.map((p) => (
        <div key={p.name} className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full" style={{ background: p.color }} />
          <span className="text-gray-600">{p.name}:</span>
          <span className="font-medium text-gray-800">
            {p.name === "Count" ? p.value : formatCurrency(p.value)}
          </span>
        </div>
      ))}
    </div>
  );
}

export function PipelineARRChart({ byStage }: PipelineChartProps) {
  const data = byStage.map((s) => ({
    name: STAGE_LABELS[s.stage],
    ARR: s.arr,
    TCV: s.tcv,
    stage: s.stage,
  }));

  return (
    <div className="card p-5">
      <h3 className="text-sm font-semibold text-gray-700 mb-4">Pipeline Value by Stage (ARR)</h3>
      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={data} margin={{ top: 5, right: 10, left: 10, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis dataKey="name" tick={{ fontSize: 12 }} />
          <YAxis
            tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`}
            tick={{ fontSize: 12 }}
          />
          <Tooltip content={<CustomTooltip />} />
          <Bar dataKey="ARR" radius={[6, 6, 0, 0]}>
            {data.map((entry) => (
              <Cell key={entry.stage} fill={STAGE_COLORS[entry.stage]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function StageDistributionChart({ byStage }: PipelineChartProps) {
  const data = byStage.map((s) => ({
    name: STAGE_LABELS[s.stage],
    Count: s.count,
    stage: s.stage,
  }));

  return (
    <div className="card p-5">
      <h3 className="text-sm font-semibold text-gray-700 mb-4">Opportunities by Stage</h3>
      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={data} margin={{ top: 5, right: 10, left: 10, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis dataKey="name" tick={{ fontSize: 12 }} />
          <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
          <Tooltip content={<CustomTooltip />} />
          <Bar dataKey="Count" radius={[6, 6, 0, 0]}>
            {data.map((entry) => (
              <Cell key={entry.stage} fill={STAGE_COLORS[entry.stage]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function StageTable({ byStage }: PipelineChartProps) {
  return (
    <div className="card">
      <div className="px-5 py-4 border-b border-gray-100">
        <h3 className="text-sm font-semibold text-gray-700">Stage Summary</h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-xs text-gray-500 bg-gray-50">
              <th className="px-5 py-3 text-left font-medium">Stage</th>
              <th className="px-5 py-3 text-right font-medium">Count</th>
              <th className="px-5 py-3 text-right font-medium">ARR</th>
              <th className="px-5 py-3 text-right font-medium">TCV</th>
            </tr>
          </thead>
          <tbody>
            {byStage.map((s) => (
              <tr key={s.stage} className="border-t border-gray-50 hover:bg-gray-50">
                <td className="px-5 py-3">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ background: STAGE_COLORS[s.stage] }}
                    />
                    {STAGE_LABELS[s.stage]}
                  </div>
                </td>
                <td className="px-5 py-3 text-right font-medium">{s.count}</td>
                <td className="px-5 py-3 text-right text-gray-600">{formatCurrency(s.arr)}</td>
                <td className="px-5 py-3 text-right text-gray-600">{formatCurrency(s.tcv)}</td>
              </tr>
            ))}
            <tr className="border-t border-gray-200 bg-gray-50 font-semibold">
              <td className="px-5 py-3">Total</td>
              <td className="px-5 py-3 text-right">{byStage.reduce((s, r) => s + r.count, 0)}</td>
              <td className="px-5 py-3 text-right">{formatCurrency(byStage.reduce((s, r) => s + r.arr, 0))}</td>
              <td className="px-5 py-3 text-right">{formatCurrency(byStage.reduce((s, r) => s + r.tcv, 0))}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
