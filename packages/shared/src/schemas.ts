import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

export const createGuardSchema = z.object({
  name: z.string().min(2),
  phone: z.string().optional(),
  email: z.string().email().optional().or(z.literal('')),
  rank: z.string().min(1),
  qualifications: z.array(z.string()).default([]),
  status: z.enum(['ACTIVE', 'ON_LEAVE', 'OFF_DUTY', 'SUSPENDED']).default('ACTIVE'),
});

export const createSiteSchema = z.object({
  clientName: z.string().min(2),
  address: z.string().optional(),
  lat: z.number(),
  lng: z.number(),
  geofenceRadiusM: z.number().int().positive().default(100),
  guardsPerShift: z.number().int().positive().default(1),
});

export const createShiftSchema = z.object({
  name: z.string().min(1),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  endTime: z.string().regex(/^\d{2}:\d{2}$/),
});

export const createAssignmentSchema = z.object({
  guardId: z.string().uuid().optional().nullable(),
  siteId: z.string().uuid(),
  shiftId: z.string().uuid(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export const clockInSchema = z.object({
  assignmentId: z.string().uuid(),
  lat: z.number().optional(),
  lng: z.number().optional(),
});

export const createTenantSchema = z.object({
  name: z.string().min(2),
  slug: z.string().min(2).regex(/^[a-z0-9-]+$/),
  plan: z.enum(['FREE', 'BASIC', 'PRO']).default('BASIC'),
  status: z.enum(['ACTIVE', 'SUSPENDED']).default('ACTIVE'),
  expiresAt: z.string(),
});

export const createPaymentSchema = z.object({
  tenantCompanyId: z.string().uuid(),
  amount: z.number().positive(),
  status: z.enum(['PAID', 'PENDING', 'FAILED']).default('PAID'),
  billingPeriod: z.string().regex(/^\d{4}-\d{2}$/),
});
