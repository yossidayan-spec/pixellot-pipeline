"use client";

import { useEffect, useState } from "react";
import { MetricsCards } from "@/components/dashboard/MetricsCards";
import { PipelineARRChart, StageDistributionChart, StageTable } from "@/components/dashboard/PipelineChart";
import { ClosingThisQuarter } from "@/components/dashboard/ClosingThisQuarter";
import { Download, RefreshCw } from "lucide-react";
import type { DashboardMetrics } from "@/types";
import toast from "react-hot-toast";

export default function DashboardPage() {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  async function fetchMetrics() {
    setLoading(true);
    try {
      const res = await fetch("/api/dashboard");
      if (res.ok) {
        const data = await res.json();
        setMetrics(data.data);
      } else {
        toast.error("Failed to load dashboard data");
      }
    } catch {
      toast.error("Network error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchMetrics();
  }, []);

  async function handleExport() {
    setExporting(true);
    try {
      const res = await fetch("/api/opportunities/export?type=dashboard");
      if (!res.ok) throw new Error("Export failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `pixellot-dashboard-${new Date().toISOString().slice(0, 10)}.xlsx`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("Dashboard exported to Excel");
    } catch {
      toast.error("Failed to export dashboard");
    } finally {
      setExporting(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-5 animate-pulse">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="card p-5 h-28 bg-gray-100" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="card h-64 bg-gray-100" />
          <div className="card h-64 bg-gray-100" />
        </div>
      </div>
    );
  }

  if (!metrics) return null;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-gray-900">Pipeline Overview</h2>
          <p className="text-sm text-gray-500 mt-0.5">Real-time sales pipeline metrics</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={fetchMetrics}
            className="btn-secondary flex items-center gap-2 text-sm"
          >
            <RefreshCw className="w-4 h-4" />
            Refresh
          </button>
          <button
            onClick={handleExport}
            disabled={exporting}
            className="btn-primary flex items-center gap-2 text-sm"
          >
            <Download className="w-4 h-4" />
            {exporting ? "Exporting..." : "Export Excel"}
          </button>
        </div>
      </div>

      {/* Metrics Cards */}
      <MetricsCards metrics={metrics} />

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <PipelineARRChart byStage={metrics.byStage} />
        <StageDistributionChart byStage={metrics.byStage} />
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <StageTable byStage={metrics.byStage} />
        <ClosingThisQuarter opportunities={metrics.closingThisQuarter} />
      </div>
    </div>
  );
}
