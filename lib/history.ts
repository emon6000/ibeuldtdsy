import { z } from "zod";
import { db } from "./db";
import { date, shift, type Data } from "./domain";
import { nextReview } from "./revision";
const ratings = z.enum(["Again", "Hard", "Good"]);
export async function correctHistory(
  userId: string,
  id: string,
  parentId: string,
  action: string,
  f: Record<string, string>,
) {
  await db.$transaction(
    async (tx) => {
      const where = { id_userId: { id, userId } };
      if (action === "delete") await tx.journeyEntry.delete({ where });
      else
        await tx.journeyEntry.update({
          where,
          data: {
            day: date.parse(f.day),
            data: { rating: ratings.parse(f.rating) },
          },
        });
      const word = await tx.journeyEntry.findUniqueOrThrow({
        where: { id_userId: { id: parentId, userId } },
      });
      const history = await tx.journeyEntry.findMany({
        where: { kind: "review", parentId, userId },
        orderBy: [{ day: "asc" }, { createdAt: "asc" }],
      });
      let stage = 0,
        status = "Learning",
        due = word.day;
      for (const r of history) {
        const rating = ratings.parse((r.data as Data).rating),
          n = nextReview(stage, rating);
        stage = n.stage;
        status = n.status;
        due = shift(r.day, n.days);
        await tx.journeyEntry.update({
          where: { id_userId: { id: r.id, userId } },
          data: { data: { rating, stage } },
        });
      }
      await tx.journeyEntry.update({
        where: { id_userId: { id: parentId, userId } },
        data: { data: { ...(word.data as Data), status, stage, due } },
      });
    },
    { isolationLevel: "Serializable" },
  );
}
