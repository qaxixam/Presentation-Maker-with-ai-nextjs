import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import clientPromise from "./mongodb";

// Production mein insecure fallback secret allow nahi hai.
const authSecret =
    process.env.BETTER_AUTH_SECRET ||
    (process.env.NODE_ENV === "production"
        ? (() => { throw new Error("BETTER_AUTH_SECRET is required in production"); })()
        : "dev-secret-32-characters-long!!");

export const auth = betterAuth({
    database: mongodbAdapter(await clientPromise.then(c => c.db())),
    secret: authSecret,
    baseURL: process.env.BETTER_AUTH_URL || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
    trustedOrigins: [
        "http://localhost:3000",
        "https://ai-presentation-maker-lilac.vercel.app"
    ],
    socialProviders: {
        google: {
            clientId: process.env.GOOGLE_CLIENT_ID!,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
        },
        github: {
            clientId: process.env.GITHUB_CLIENT_ID!,
            clientSecret: process.env.GITHUB_CLIENT_SECRET!,
        },
    },
});