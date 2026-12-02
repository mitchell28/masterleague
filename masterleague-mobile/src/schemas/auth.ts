import { z } from 'zod';

/** Same rules as the website (masterleague/src/lib/validation/auth-schemas.ts). */
export const signInSchema = z.object({
	email: z.string().trim().email('Please enter a valid email address'),
	password: z.string().min(8, 'Password must be at least 8 characters'),
});

export const signUpSchema = z.object({
	firstName: z.string().trim().min(2, 'First name must be at least 2 characters'),
	lastName: z.string().trim().min(2, 'Last name must be at least 2 characters'),
	email: z.string().trim().email('Please enter a valid email address'),
	password: z.string().min(8, 'Password must be at least 8 characters'),
});

export type SignInValues = z.infer<typeof signInSchema>;
export type SignUpValues = z.infer<typeof signUpSchema>;
