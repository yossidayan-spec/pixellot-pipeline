import Link from "next/link";
import { formatCurrency, formatDate } from "@/lib/utils";
import { StageBadge } from "@/components/ui/Badge";
import { STAGE_LABELS } from "@/types";
import type { Opportunity } from "@/types";
import { ChevronRight } from "lucide-react";

interface ClosingThisQuarterProps {
  opportunities: Opportunity[];
}

export function ClosingThisQuarter({ opportunities }: ClosingThisQuarterProps) {
  return (
    <div className="card">
      <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-gray-700">Closing This Quarter</h3>
        <span className="text-xs text-gray-400">{opportunities.length} deals</span>
      </div>

      {opportunities.length === 0 ? (
        <div className="px-5 py-8 text-center text-sm text-gray-400">
          No deals closing this quarter
        </div>
      ) : (
        <div className="divide-y divide-gray-50">
          {opportunities.map((opp) => (
            <Link
              key={opp.id}
              href={`/opportunities/${opp.id}`}
              className="flex items-center gap-4 px-5 py-3 hover:bg-gray-50 transition-colors group"
            >
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate group-hover:text-pixellot-blue">
                  {opp.name}
                </p>
                <div className="flex items-center gap-2 mt-0.5">
                  <StageBadge stage={opp.stage} label={STAGE_LABELS[opp.stage]} />
                  <span className="text-xs text-gray-400">
                    {opp.targetSignatureDate ? formatDate(opp.targetSignatureDate) : "—"}
                  </span>
                </div>
              </div>
              <div className="text-right flex-shrink-0">
                <p className="text-sm font-semibold text-gray-900">{formatCurrency(opp.arr)}</p>
                <p className="text-xs text-gray-400">ARR</p>
              </div>
              <ChevronRight className="w-4 h-4 text-gray-300 group-hover:text-pixellot-blue" />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
