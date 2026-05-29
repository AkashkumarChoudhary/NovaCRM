import { z } from 'zod';

export const customFieldDef = z.object({
  key: z.string().min(1).regex(/^[a-zA-Z0-9_]+$/, 'Use letters, numbers, underscore'),
  label: z.string().min(1),
  type: z.enum(['text', 'number', 'date', 'select']),
  options: z.array(z.string()).optional(), // for select
});

export const customFieldsConfig = z.object({
  contact: z.array(customFieldDef).default([]),
  company: z.array(customFieldDef).default([]),
  deal: z.array(customFieldDef).default([]),
});

export type CustomFieldDef = z.infer<typeof customFieldDef>;
export type CustomFieldsConfig = z.infer<typeof customFieldsConfig>;
