import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';
import { CLERK_ON } from '@/lib/clerk-config';

const isProtected = createRouteMatcher(['/app(.*)']);

const withClerk = clerkMiddleware(async (auth, req) => {
  if (isProtected(req)) await auth.protect();
});

// Zonder Clerk-sleutels blijft alles werken als demo.
export default CLERK_ON ? withClerk : () => NextResponse.next();

export const config = {
  matcher: [
    // alles behalve Next-interne bestanden en statische bestanden
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    '/(api|trpc)(.*)',
  ],
};
