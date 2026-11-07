/**
 * Creatiancy Docs - Input Validation Schemas
 * Strict validation using Zod for document creation, publication, client actions, and signatures.
 */

import { z } from 'zod';

export const documentTypeSchema = z.enum(['proposal', 'quotation', 'nda', 'agreement']);
export const currencyCodeSchema = z.enum(['BDT', 'USD']);
export const businessProfileKeySchema = z.enum(['bd', 'international']);

export const createClientSchema = z.object({
  company_name: z.string().min(2, 'Company name is required').max(100),
  contact_name: z.string().min(2, 'Contact name is required').max(100),
  email: z.string().email('Valid email is required'),
  phone: z.string().optional(),
  country_code: z.string().length(2).default('BD'),
  address: z.object({
    street: z.string().optional(),
    city: z.string().optional(),
    country: z.string().default('Bangladesh'),
  }).optional(),
});

export const lineItemSchema = z.object({
  service_id: z.string().uuid().optional(),
  description: z.string().min(1, 'Description is required').max(500),
  unit: z.string().default('unit'),
  quantity: z.number().positive('Quantity must be greater than zero'),
  unit_price: z.number().min(0, 'Unit price cannot be negative'),
  discount_type: z.enum(['percentage', 'fixed']).optional(),
  discount_value: z.number().min(0).optional(),
  tax_rate: z.number().min(0).max(100).optional(),
  sort_order: z.number().int().default(0),
});

export const paymentMilestoneSchema = z.object({
  label: z.string().min(1, 'Milestone label is required'),
  percentage: z.number().min(0).max(100).optional(),
  amount: z.number().min(0, 'Milestone amount cannot be negative'),
  due_condition: z.string().min(1, 'Due condition is required'),
  sort_order: z.number().int().default(0),
});

export const createDraftDocumentSchema = z.object({
  business_profile_key: businessProfileKeySchema,
  client_id: z.string().uuid('Valid client ID is required'),
  document_type: documentTypeSchema,
  title: z.string().min(2, 'Document title is required').max(150),
  project_name: z.string().min(2, 'Project name is required').max(150),
  currency_code: currencyCodeSchema,
  sections: z.array(z.object({
    id: z.string(),
    type: z.string(),
    title: z.string(),
    content: z.string().optional(),
    items: z.array(z.record(z.string(), z.unknown())).optional(),
    order: z.number().int(),
  })).default([]),
  line_items: z.array(lineItemSchema).optional(),
  payment_milestones: z.array(paymentMilestoneSchema).optional(),
});

export const publishDocumentSchema = z.object({
  document_id: z.string().uuid(),
  expires_in_days: z.number().int().min(1).max(365).default(30),
  otp_policy: z.enum(['none', 'optional', 'mandatory']).default('none'),
  allowed_actions: z.array(z.enum(['view', 'download', 'print', 'revision', 'accept', 'sign', 'decline'])).default(['view', 'download', 'print']),
});

export const publicSignatureSubmissionSchema = z.object({
  token: z.string().min(16, 'Invalid access token'),
  document_version_id: z.string().uuid(),
  signer_name: z.string().min(2, 'Signer full name is required').max(100),
  designation: z.string().min(2, 'Signer designation is required').max(100),
  signer_email: z.string().email().optional(),
  signature_type: z.enum(['drawn', 'typed']),
  signature_data_payload: z.string().min(10, 'Signature payload is required'),
  consent_accepted: z.literal(true),
  idempotency_key: z.string().min(10, 'Idempotency key required'),
});

export const publicRevisionRequestSchema = z.object({
  token: z.string().min(16, 'Invalid access token'),
  document_version_id: z.string().uuid(),
  message: z.string().min(5, 'Revision notes must be at least 5 characters').max(2000),
  client_name: z.string().optional(),
  client_email: z.string().email().optional(),
});
