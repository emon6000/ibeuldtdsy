import { PrismaClient } from "@journey/db";
const cache = globalThis as unknown as { journeyDb?: PrismaClient };
export const db = cache.journeyDb ?? new PrismaClient();
if (process.env.NODE_ENV !== "production") cache.journeyDb = db;
