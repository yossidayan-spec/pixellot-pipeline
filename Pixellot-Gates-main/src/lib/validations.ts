import { z } from "zod";

export const loginSchema = z.object({
  email: z
    .string()
    .email("Invalid email address")
    .endsWith("@pixellot.tv", "Only @pixellot.tv email addresses are allowed"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const createUserSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters").max(100),
  email: z
    .string()
    .email("Invalid email address")
    .endsWith("@pixellot.tv", "Only @pixellot.tv email addresses are allowed"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
    .regex(/[0-9]/, "Password must contain at least one number"),
  role: z.enum(["SUPER_ADMIN", "ADMIN", "USER", "VIEWER"]),
  seeAllOpportunities: z.boolean().optional().default(false),
});

export const updateUserSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  role: z.enum(["SUPER_ADMIN", "ADMIN", "USER", "VIEWER"]).optional(),
  seeAllOpportunities: z.boolean().optional(),
  isActive: z.boolean().optional(),
  password: z
    .string()
    .min(8)
    .regex(/[A-Z]/)
    .regex(/[0-9]/)
    .optional(),
});

export const opportunitySchema = z.object({
  name: z.string().min(1, "Opportunity name is required").max(255),
  country: z.string().max(100).nullable().optional(),
  stage: z.enum(["INTEREST", "PROPOSAL", "NEGOTIATION", "SIGNATURE"]).optional(),
  stageStep: z.number().int().min(1).max(3).optional(),
  targetNextStageDate: z.string().nullable().optional(),
  targetSignatureDate: z.string().nullable().optional(),
  arr: z.number().min(0).optional(),
  tcv: z.number().min(0).optional(),
  contractDurationMonths: z.number().int().min(1).nullable().optional(),
  contractType: z.enum(["CAAS", "PER_GAME", "CAPEX_LICENSE", "OTHER"]).nullable().optional(),
  notes: z.string().max(10000).nullable().optional(),
  salesOwnerId: z.string().nullable().optional(),
  csOwnerId: z.string().nullable().optional(),
  mondayBoardUrl: z.string().url().nullable().optional().or(z.literal("")),
  mondayGroupUrl: z.string().url().nullable().optional().or(z.literal("")),
  logoUrl: z.string().nullable().optional(),
});

export const taskSchema = z.object({
  taskName: z.string().min(1, "Task name is required").max(255),
  status: z.enum(["NOT_STARTED", "ONGOING", "DONE"]).optional(),
  ownerId: z.string().nullable().optional(),
  notes: z.string().max(5000).nullable().optional(),
});

export const opportunityFilterSchema = z.object({
  search: z.string().optional(),
  stage: z.enum(["INTEREST", "PROPOSAL", "NEGOTIATION", "SIGNATURE"]).optional(),
  salesOwnerId: z.string().optional(),
  csOwnerId: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  sortBy: z.enum(["name", "arr", "tcv", "targetSignatureDate", "stage", "createdAt", "salesOwner"]).optional(),
  sortOrder: z.enum(["asc", "desc"]).optional(),
});
