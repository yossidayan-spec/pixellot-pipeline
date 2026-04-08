export type Role = "SUPER_ADMIN" | "ADMIN" | "USER" | "VIEWER";
export type Stage = "INTEREST" | "PROPOSAL" | "NEGOTIATION" | "SIGNATURE";
export type ContractType = "CAAS" | "PER_GAME" | "CAPEX_LICENSE" | "OTHER";
export type TaskStatus = "NOT_STARTED" | "ONGOING" | "DONE";

export interface JWTPayload {
  sub: string;
  email: string;
  name: string;
  role: Role;
  iat: number;
  exp: number;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  seeAllOpportunities: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface UserWithCounts extends User {
  _count: {
    salesOpportunities: number;
    csOpportunities: number;
  };
}

export interface Opportunity {
  id: string;
  name: string;
  country: string | null;
  logoUrl: string | null;
  stage: Stage;
  stageStep: number;
  targetNextStageDate: string | null;
  targetSignatureDate: string | null;
  arr: number;
  tcv: number;
  contractDurationMonths: number | null;
  contractType: ContractType | null;
  notes: string | null;
  salesOwnerId: string | null;
  csOwnerId: string | null;
  mondayBoardUrl: string | null;
  mondayGroupUrl: string | null;
  createdAt: string;
  updatedAt: string;
  salesOwner?: Pick<User, "id" | "name" | "email"> | null;
  csOwner?: Pick<User, "id" | "name" | "email"> | null;
  tasks?: Task[];
}

export interface Task {
  id: string;
  opportunityId: string;
  taskName: string;
  status: TaskStatus;
  ownerId: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  owner?: Pick<User, "id" | "name" | "email"> | null;
}

export interface DashboardMetrics {
  totalARR: number;
  totalTCV: number;
  totalOpportunities: number;
  byStage: StageMetrics[];
  closingThisQuarter: Opportunity[];
}

export interface StageMetrics {
  stage: Stage;
  count: number;
  arr: number;
  tcv: number;
}

export interface ApiResponse<T = unknown> {
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export const STAGE_LABELS: Record<Stage, string> = {
  INTEREST: "Interest",
  PROPOSAL: "Proposal",
  NEGOTIATION: "Negotiation",
  SIGNATURE: "Signature",
};

export const STAGE_ORDER: Stage[] = [
  "INTEREST",
  "PROPOSAL",
  "NEGOTIATION",
  "SIGNATURE",
];

export const CONTRACT_TYPE_LABELS: Record<ContractType, string> = {
  CAAS: "CaaS",
  PER_GAME: "Per Game",
  CAPEX_LICENSE: "CAPEX + License",
  OTHER: "Other",
};

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  NOT_STARTED: "Not Started",
  ONGOING: "Ongoing",
  DONE: "Done",
};

export const COUNTRIES: string[] = [
  "Afghanistan", "Albania", "Algeria", "Andorra", "Angola", "Argentina", "Armenia", "Australia",
  "Austria", "Azerbaijan", "Bahrain", "Bangladesh", "Belarus", "Belgium", "Bolivia", "Bosnia and Herzegovina",
  "Brazil", "Bulgaria", "Cambodia", "Cameroon", "Canada", "Chile", "China", "Colombia", "Costa Rica",
  "Croatia", "Cuba", "Czech Republic", "Denmark", "Dominican Republic", "Ecuador", "Egypt", "El Salvador",
  "Estonia", "Ethiopia", "Finland", "France", "Georgia", "Germany", "Ghana", "Greece", "Guatemala",
  "Honduras", "Hong Kong", "Hungary", "India", "Indonesia", "Iran", "Iraq", "Ireland", "Israel",
  "Italy", "Ivory Coast", "Jamaica", "Japan", "Jordan", "Kazakhstan", "Kenya", "Kuwait", "Latvia",
  "Lebanon", "Libya", "Lithuania", "Luxembourg", "Malaysia", "Mexico", "Moldova", "Morocco",
  "Mozambique", "Myanmar", "Netherlands", "New Zealand", "Nicaragua", "Nigeria", "North Korea",
  "Norway", "Oman", "Pakistan", "Panama", "Paraguay", "Peru", "Philippines", "Poland", "Portugal",
  "Qatar", "Romania", "Russia", "Saudi Arabia", "Senegal", "Serbia", "Singapore", "Slovakia",
  "Slovenia", "South Africa", "South Korea", "Spain", "Sri Lanka", "Sudan", "Sweden", "Switzerland",
  "Syria", "Taiwan", "Tanzania", "Thailand", "Tunisia", "Turkey", "Uganda", "Ukraine",
  "United Arab Emirates", "United Kingdom", "United States", "Uruguay", "Uzbekistan", "Venezuela",
  "Vietnam", "Yemen", "Zimbabwe",
];

export const ROLE_LABELS: Record<Role, string> = {
  SUPER_ADMIN: "Super Admin",
  ADMIN: "Admin",
  USER: "User",
  VIEWER: "Viewer",
};
