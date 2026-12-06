import { date, shift, pretty, skills, type Entry } from "@/lib/domain";
export function Report({
  rows,
  day,
  start,
}: {
  rows: Entry[];
  day: string;
  start?: string;
}) {
  const first = date.safeParse(start).success
      ? start!
      : shift(day, -((new Date(day + "T12:00:00Z").getUTCDay() + 6) % 7)),
    last = shift(first, 6);
  const week = rows.filter((r) => r.day >= first && r.day <= last),
    practice = week.filter((r) => r.kind === "practice");
  return (
    <>
      <form className="panel filters">
        <input type="hidden" name="view" value="report" />
        <label>
          Week starting
          <input type="date" name="day" defaultValue={first} required />
        </label>
        <button className="secondary">Show report</button>
      </form>
      <div className="sectiontitle">
        <h2>
          {pretty(first)} – {pretty(last)}
        </h2>
      </div>
      <div className="stats">
        {[
          [
            "Study minutes",
            practice.reduce((a, r) => a + Number(r.data.minutes), 0),
          ],
          ["Collected words", week.filter((r) => r.kind === "word").length],
          ["Reviews", week.filter((r) => r.kind === "review").length],
          [
            "Completed tasks",
            week.filter((r) => r.kind === "task" && r.data.completed).length,
          ],
        ].map(([label, v]) => (
          <div className="panel stat" key={label}>
            <span>{label}</span>
            <strong>{v}</strong>
          </div>
        ))}
      </div>
      <div className="columns">
        <section className="panel">
          <h2>Time by skill</h2>
          {skills.map((s) => (
            <div key={s} className="line">
              {s}
              <b>
                {practice
                  .filter((r) => r.data.module === s)
                  .reduce((a, r) => a + Number(r.data.minutes), 0)}{" "}
                min
              </b>
            </div>
          ))}
        </section>
        <section className="panel">
          <h2>Daily practice</h2>
          {Array.from({ length: 7 }, (_, i) => shift(first, i)).map((d) => (
            <div key={d} className="line">
              {pretty(d, { weekday: "short", day: "numeric", month: "short" })}
              <b>{practice.filter((r) => r.day === d).length} sessions</b>
            </div>
          ))}
        </section>
      </div>
    </>
  );
}
