import { z } from 'zod';
import { fileKey } from '../../../common/schemas.js';

const caption = z.string().trim().max(80, 'Keep the caption under 80 characters.').default('');
/** The service this work belongs to, or null for general work. */
const serviceId = z.uuid().nullable().default(null);

export const addPortfolioSchema = z.object({ file: fileKey, caption, serviceId });
export type AddPortfolioDto = z.infer<typeof addPortfolioSchema>;

export const editPortfolioSchema = z.object({ caption, serviceId });
export type EditPortfolioDto = z.infer<typeof editPortfolioSchema>;

export const portfolioIdSchema = z.uuid();
