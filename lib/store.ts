import { db } from "./db";
import type { Entry } from "./domain";
export async function entries(userId: string) {
  return (await db.journeyEntry.findMany({
    where: { userId },
    orderBy: [{ day: "desc" }, { createdAt: "desc" }],
  })) as unknown as Entry[];
}
