import { user } from "@/lib/auth";
import { entries } from "@/lib/store";
export async function GET(req: Request) {
  const owner = await user();
  if (!owner) return new Response("Sign in required", { status: 401 });
  const kind = new URL(req.url).searchParams.get("kind");
  const records = await entries(owner.id);
  let body: string, ext: string;
  if (kind === "practice" || kind === "word") {
    const defaults =
      kind === "word"
        ? [
            "word",
            "meaning",
            "examples",
            "synonyms",
            "antonyms",
            "topic",
            "status",
          ]
        : ["module", "type", "band", "correct", "total", "minutes"];
    const rows = records
      .filter((e) => e.kind === kind)
      .map(
        (e) => ({ ...e.data, id: e.id, day: e.day }) as Record<string, unknown>,
      );
    const keys = [
      ...new Set(["id", "day", ...defaults, ...rows.flatMap(Object.keys)]),
    ];
    const cell = (v: unknown) => {
      const s = String(v ?? "");
      return (
        '"' +
        (/^[=+@\-\t\r]/.test(s) ? "'" : "") +
        s.replaceAll('"', '""') +
        '"'
      );
    };
    body = [
      keys.map(cell).join(","),
      ...rows.map((r) => keys.map((k) => cell(r[k])).join(",")),
    ].join("\r\n");
    ext = "csv";
  } else {
    body = JSON.stringify(
      {
        version: 1,
        profile: { name: owner.name, email: owner.email, goal: owner.goal },
        records,
      },
      null,
      2,
    );
    ext = "json";
  }
  return new Response(body, {
    headers: {
      "Content-Type":
        ext === "csv" ? "text/csv; charset=utf-8" : "application/json",
      "Content-Disposition": `attachment; filename="journey-${kind === "word" || kind === "practice" ? kind : "workspace"}.${ext}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
