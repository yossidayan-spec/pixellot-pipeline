import { formatCurrency } from "@/lib/utils";
import { TrendingUp, DollarSign, Target, Calendar } from "lucide-react";
import type { DashboardMetrics } from "@/types";

interface MetricsCardsProps {
  metrics: DashboardMetrics;
}

export function MetricsCards({ metrics }: MetricsCardsProps) {
  const cards = [
    {
      title: "Total ARR",
      value: formatCurrency(metrics.totalARR),
      sub: "Annual Recurring Revenue",
      icon: DollarSign,
      color: "bg-blue-50 text-blue-600",
      border: "border-blue-200",
    },
    {
      title: "Total TCV",
      value: formatCurrency(metrics.totalTCV),
      sub: "Total Contract Value",
      icon: TrendingUp,
      color: "bg-purple-50 text-purple-600",
      border: "border-purple-200",
    },
    {
      title: "Opportunities",
      value: String(metrics.totalOpportunities),
      sub: "Active pipeline deals",
      icon: Target,
      color: "bg-green-50 text-green-600",
      border: "border-green-200",
    },
    {
      title: "Closing This Quarter",
      value: String(metrics.closingThisQuarter.length),
      sub: "Target signature this quarter",
      icon: Calendar,
      color: "bg-orange-50 text-orange-600",
      border: "border-orange-200",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
      {cards.map((card) => (
        <div key={card.title} className={`card p-5 border ${card.border}`}>
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">{card.title}</p>
              <p className="mt-1 text-2xl font-bold text-gray-900">{card.value}</p>
              <p className="mt-0.5 text-xs text-gray-400">{card.sub}</p>
            </div>
            <div className={`p-2.5 rounded-xl ${card.color}`}>
              <card.icon className="w-5 h-5" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
