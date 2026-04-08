"use client";

import { cn } from "@/lib/utils";
import { STAGE_ORDER, STAGE_LABELS } from "@/types";
import type { Stage } from "@/types";
import { Check } from "lucide-react";

interface PipelineBarProps {
  currentStage: Stage;
  currentStep: number;
  canEdit: boolean;
  onStageChange: (stage: Stage, step: number) => void;
}

export function PipelineBar({ currentStage, currentStep, canEdit, onStageChange }: PipelineBarProps) {
  const currentStageIndex = STAGE_ORDER.indexOf(currentStage);

  function isStageCompleted(stageIdx: number) {
    return stageIdx < currentStageIndex;
  }

  function isStageActive(stageIdx: number) {
    return stageIdx === currentStageIndex;
  }

  function getStepsForStage(stageIdx: number): number {
    // Signature has only 1 step conceptually (it's the final)
    return stageIdx === STAGE_ORDER.length - 1 ? 1 : 3;
  }

  return (
    <div className="w-full">
      <div className="flex items-start relative">
        {/* Connector line behind stages */}
        <div className="absolute top-5 left-0 right-0 h-0.5 bg-gray-200 z-0" style={{ left: "4%", right: "4%" }} />

        {STAGE_ORDER.map((stage, stageIdx) => {
          const isActive = isStageActive(stageIdx);
          const isCompleted = isStageCompleted(stageIdx);
          const steps = getStepsForStage(stageIdx);

          return (
            <div key={stage} className="flex-1 flex flex-col items-center relative z-10">
              {/* Stage header */}
              <div
                className={cn(
                  "w-10 h-10 rounded-full flex items-center justify-center font-semibold text-sm border-2 transition-all",
                  isCompleted
                    ? "bg-pixellot-blue border-pixellot-blue text-white"
                    : isActive
                    ? "bg-white border-pixellot-blue text-pixellot-blue shadow-md"
                    : "bg-white border-gray-300 text-gray-400"
                )}
              >
                {isCompleted ? <Check className="w-5 h-5" /> : stageIdx + 1}
              </div>

              {/* Stage label */}
              <div className="mt-2 text-center">
                <p
                  className={cn(
                    "text-xs font-semibold",
                    isActive ? "text-pixellot-blue" : isCompleted ? "text-gray-600" : "text-gray-400"
                  )}
                >
                  {STAGE_LABELS[stage]}
                </p>
              </div>

              {/* Steps (only for non-Signature stages) */}
              {steps > 1 && (
                <div className="flex items-center gap-1.5 mt-2">
                  {[1, 2, 3].map((step) => {
                    const isStepActive = isActive && currentStep === step;
                    const isStepDone = isCompleted || (isActive && step < currentStep);

                    return (
                      <button
                        key={step}
                        disabled={!canEdit}
                        onClick={() => canEdit && onStageChange(stage, step)}
                        className={cn(
                          "w-7 h-7 rounded-full text-xs font-medium border transition-all",
                          isStepDone
                            ? "bg-pixellot-blue border-pixellot-blue text-white"
                            : isStepActive
                            ? "bg-pixellot-blue/10 border-pixellot-blue text-pixellot-blue ring-2 ring-pixellot-blue/20"
                            : isActive
                            ? "bg-white border-gray-300 text-gray-400 hover:border-pixellot-blue hover:text-pixellot-blue cursor-pointer"
                            : "bg-gray-50 border-gray-200 text-gray-300",
                          !canEdit && "cursor-default"
                        )}
                        title={`${STAGE_LABELS[stage]} - Step ${step}`}
                      >
                        {step}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Signature final step */}
              {steps === 1 && (
                <div className="mt-2">
                  <button
                    disabled={!canEdit}
                    onClick={() => canEdit && onStageChange(stage, 1)}
                    className={cn(
                      "px-3 h-7 rounded-full text-xs font-medium border transition-all",
                      isActive
                        ? "bg-green-100 border-green-400 text-green-700 ring-2 ring-green-200"
                        : isCompleted
                        ? "bg-green-500 border-green-500 text-white"
                        : "bg-gray-50 border-gray-200 text-gray-300",
                      !canEdit && "cursor-default"
                    )}
                  >
                    {isCompleted ? "✓" : "Sign"}
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
