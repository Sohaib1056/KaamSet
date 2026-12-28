import { z } from 'zod';

/** A pin on the map. Only places in Pakistan are taken, which also catches swapped lat and lng. */
export const pointSchema = z.object(
  {
    lat: z.number().min(23.5, 'Put the pin inside Pakistan.').max(37.2, 'Put the pin inside Pakistan.'),
    lng: z.number().min(60.8, 'Put the pin inside Pakistan.').max(77.9, 'Put the pin inside Pakistan.'),
  },
  { error: 'Put a pin on the map.' },
);
export type Point = z.infer<typeof pointSchema>;
