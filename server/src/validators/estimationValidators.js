import { z } from 'zod';

export const estimationInputSchema = z.object({
  hourlyRateInr: z.coerce
    .number()
    .min(200, 'Hourly rate must be at least ₹200.')
    .max(25000, 'Hourly rate cannot exceed ₹25,000.')
    .optional(),
  teamSize: z.coerce
    .number()
    .int()
    .min(1, 'Team size must be at least 1.')
    .max(12, 'Team size cannot exceed 12.')
    .optional(),
  durationWeeks: z.coerce
    .number()
    .int()
    .min(1, 'Duration must be at least 1 week.')
    .max(52, 'Duration cannot exceed 52 weeks.')
    .optional(),
  selectedScenario: z.enum(['minimum', 'recommended', 'premium']).optional(),
});
