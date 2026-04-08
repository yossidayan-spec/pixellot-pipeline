import { cn } from "@/lib/utils";
import type { Stage, TaskStatus, Role } from "@/types";

const stageColors: Record<Stage, string> = {
  INTEREST: "bg-yellow-100 text-yellow-800 border-yellow-200",
  PROPOSAL: "bg-blue-100 text-blue-800 border-blue-200",
  NEGOTIATION: "bg-purple-100 text-purple-800 border-purple-200",
  SIGNATURE: "bg-green-100 text-green-800 border-green-200",
};

const taskStatusColors: Record<TaskStatus, string> = {
  NOT_STARTED: "bg-gray-100 text-gray-600 border-gray-200",
  ONGOING: "bg-blue-100 text-blue-700 border-blue-200",
  DONE: "bg-green-100 text-green-700 border-green-200",
};

const roleColors: Record<Role, string> = {
  SUPER_ADMIN: "bg-red-100 text-red-700 border-red-200",
  ADMIN: "bg-orange-100 text-orange-700 border-orange-200",
  USER: "bg-blue-100 text-blue-700 border-blue-200",
  VIEWER: "bg-gray-100 text-gray-600 border-gray-200",
};

interface BadgeProps {
  children: React.ReactNode;
  variant?: "stage" | "task" | "role" | "default";
  stage?: Stage;
  taskStatus?: TaskStatus;
  role?: Role;
  className?: string;
}

export function Badge({ children, variant = "default", stage, taskStatus, role, className }: BadgeProps) {
  let colorClass = "bg-gray-100 text-gray-600 border-gray-200";

  if (variant === "stage" && stage) colorClass = stageColors[stage];
  if (variant === "task" && taskStatus) colorClass = taskStatusColors[taskStatus];
  if (variant === "role" && role) colorClass = roleColors[role];

  return (
    <span className={cn("inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border", colorClass, className)}>
      {children}
    </span>
  );
}

export function StageBadge({ stage, label }: { stage: Stage; label: string }) {
  return (
    <Badge variant="stage" stage={stage}>
      {label}
    </Badge>
  );
}

export function TaskStatusBadge({ status, label }: { status: TaskStatus; label: string }) {
  return (
    <Badge variant="task" taskStatus={status}>
      {label}
    </Badge>
  );
}

export function RoleBadge({ role, label }: { role: Role; label: string }) {
  return (
    <Badge variant="role" role={role}>
      {label}
    </Badge>
  );
}
// updated
