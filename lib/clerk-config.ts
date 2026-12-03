/** Inloggen via Clerk staat aan zodra de publishable key is ingesteld; zonder key draait de app als demo. */
export const CLERK_ON = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY);
