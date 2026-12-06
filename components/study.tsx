import {
  AudioLines,
  BookOpen,
  Feather,
  Mic,
  ArrowUpRight,
  Clock3,
  Layers,
  BookMarked,
  CalendarDays,
  Plus,
  Activity,
} from "lucide-react";
import {
  skills,
  shift,
  pretty,
  distance,
  latest,
  comparable,
  composite,
  type Entry,
  type Goal,
} from "@/lib/domain";
import { Form } from "./forms";
import { Editor, wordFields, practiceFields, type Field } from "./fields";
import { ScoreChart } from "./trend";
export type Query = Record<string, string | undefined>;
export const link = (view: string, extra: Record<string, string> = {}) =>
  "/?" + new URLSearchParams({ view, ...extra });
const icons = [AudioLines, BookOpen, Feather, Mic];
export function Empty({ title, detail }: { title: string; detail?: string }) {
  return (
    <div className="empty">
      <Layers size={22} />
      <strong>{title}</strong>
      {detail && <span>{detail}</span>}
    </div>
  );
}
export function Dashboard({
  rows,
  goal,
  day,
  name,
}: {
  rows: Entry[];
  goal: Goal;
  day: string;
  name: string;
}) {
  const daily = rows.filter((r) => r.day === day),
    practices = daily.filter((r) => r.kind === "practice"),
    words = rows.filter((r) => r.kind === "word"),
    learned = words.filter((r) => r.day === day).length,
    due = words.filter(
      (r) => r.data.status === "Learning" && String(r.data.due) <= day,
    ).length;
  const index = distance(goal.start, day) + 1;
  const activity = rows.filter(
    (r) => !["task", "resource", "mock"].includes(r.kind) || r.data.completed,
  );
  const days = new Set(activity.map((r) => r.day));
  return (
    <>
      <section className="hero">
        <div className="herotext">
          <div className="eyebrow">
            <i /> YOUR STUDY OVERVIEW
          </div>
          <h1>Welcome, {name.split(" ")[0]}.</h1>
          <p>
            {index < 1
              ? "Your journey starts " + pretty(goal.start)
              : index > goal.days
                ? "Your study plan is complete."
                : "Day " +
                  index +
                  " of your " +
                  goal.days +
                  "-day journey"}{" "}
          </p>
          <a className="primary" href={link("practice", { add: "1" })}>
            <Plus size={16} /> Log practice
          </a>{" "}
          <a className="secondary" href={link("word", { add: "1" })}>
            Add a word <ArrowUpRight size={14} />
          </a>
        </div>
      </section>
      <div className="sectiontitle">
        <h2>Today at a glance</h2>
        <span>
          {pretty(day, { weekday: "short", month: "short", day: "numeric" })}
        </span>
      </div>
      <div className="stats">
        {[
          [
            Clock3,
            "Study time",
            practices.reduce((a, r) => a + Number(r.data.minutes), 0),
            "min",
          ],
          [Activity, "Practice sessions", practices.length, "sessions"],
          [BookMarked, "Words collected", learned, "/ " + goal.daily],
          [Layers, "Due for review", due, "words"],
        ].map(([I, t, n, unit]) => {
          const Icon = I as typeof Clock3;
          return (
            <div className="panel stat" key={String(t)}>
              <span>
                <Icon size={17} />
                {String(t)}
              </span>
              <strong>
                {String(n)} <small>{String(unit)}</small>
              </strong>
            </div>
          );
        })}
      </div>
      <div className="sectiontitle">
        <h2>Skill overview</h2>
        <a href={link("analytics")}>View analytics ↗</a>
      </div>
      <div className="stats">
        {skills.map((s, i) => {
          const Icon = icons[i];
          return (
            <div className={"panel skill s" + i} key={s}>
              <span className="skillicon">
                <Icon size={20} />
              </span>
              <h3>{s}</h3>{i>1&&<small>Estimated band</small>}
              <strong>{String(latest(rows, s) ?? "—")}</strong>
              <small> / {goal[s].toFixed(1)} target</small>
            </div>
          );
        })}
      </div>
      <div className="columns">
        <section className="panel">
          <div className="eyebrow">
            <CalendarDays size={14} /> JOURNEY CALENDAR
          </div>
          <h2>Study activity</h2>
          <div className="grid">
            {Array.from({ length: goal.days }, (_, i) => {
              const d = shift(goal.start, i);
              return (
                <span
                  title={d}
                  aria-label={d}
                  key={d}
                  className={
                    days.has(d)
                      ? "active"
                      : d < day
                        ? "missed"
                        : d === day
                          ? "current"
                          : ""
                  }
                />
              );
            })}
          </div>
          <small>◎ Today　 ▪ Studied　 ▧ Missed　 □ Upcoming</small>
        </section>
        <section className="panel">
          <h2>Recent activity</h2>
          {activity.length ? (
            activity.slice(0, 5).map((r) => (
              <div className="line" key={r.id}>
                <strong>{r.title}</strong>
                <small>{pretty(r.day)}</small>
              </div>
            ))
          ) : (
            <Empty
              title="Your activity starts here"
              detail="Log a session or collect your first word."
            />
          )}
        </section>
      </div>
    </>
  );
}
export function Collection({
  kind,
  rows,
  day,
  q,
  fields,
}: {
  kind: string;
  rows: Entry[];
  day: string;
  q: Query;
  fields?: Field[];
}) {
  const own = rows.filter((r) => r.kind === kind),
    edit = own.find((r) => r.id === q.edit);
  if (q.add || edit)
    return (
      <Editor
        kind={kind}
        entry={edit}
        day={day}
        fields={fields ?? (kind === "practice" ? practiceFields : wordFields)}
      />
    );
  const word = kind === "word",
    data = own.filter(
      (r) =>
        (!q.q ||
          [r.title, ...Object.values(r.data)]
            .join(" ")
            .toLowerCase()
            .includes(q.q.toLowerCase())) &&
        (!q.from || r.day >= q.from) &&
        (!q.to || r.day <= q.to) &&
        (!q.filter || [r.data.module, r.data.status].includes(q.filter)) &&
        (!q.topic || r.data.topic === q.topic),
    );
  if (q.sort === "az") data.sort((a, b) => a.title.localeCompare(b.title));
  return (
    <>
      {word && (
        <details className="panel capture">
          <summary>Quick capture a word</summary>
          <Form kind="word" action="save" label="Capture word">
            <label>
              Word or phrase
              <input name="word" required maxLength={240} />
            </label>
            <label>
              Learned date
              <input type="date" name="day" defaultValue={day} required />
            </label>
            <input type="hidden" name="status" value="Captured" />
            {[
              "meaning",
              "bangla",
              "pos",
              "topic",
              "examples",
              "synonyms",
              "antonyms",
              "collocations",
              "source",
            ].map((k) => (
              <input type="hidden" key={k} name={k} value="" />
            ))}
          </Form>
        </details>
      )}
      <div className="sectiontitle">
        <span>
          {own.length}{" "}
          {word
            ? "collected · " +
              own.filter((r) => r.data.status === "Mastered").length +
              " mastered"
            : "entries"}
        </span>
        <a className="primary" href={link(kind, { add: "1" })}>
          <Plus size={15} />
          {word
            ? "Add word"
            : kind === "practice"
              ? "Log practice"
              : "Add entry"}
        </a>
      </div>
      <form className="panel filters">
        <input type="hidden" name="view" value={q.view ?? kind} />
        <label>
          Search
          <input
            name="q"
            defaultValue={q.q}
            placeholder={word ? "Word, meaning, topic…" : "Search entries…"}
          />
        </label>
        <label>
          From
          <input type="date" name="from" defaultValue={q.from} />
        </label>
        <label>
          Through
          <input type="date" name="to" defaultValue={q.to} />
        </label>
        <label>
          Filter
          <select name="filter" defaultValue={q.filter}>
            <option value="">All</option>
            {[
              ...new Set(
                own
                  .flatMap((r) => [r.data.module, r.data.status])
                  .filter(Boolean),
              ),
            ].map((v) => (
              <option key={String(v)}>{String(v)}</option>
            ))}
          </select>
        </label>
        {word && (
          <label>
            Topic
            <select name="topic" defaultValue={q.topic}>
              <option value="">All topics</option>
              {[
                ...new Set(
                  own.map((r) => String(r.data.topic ?? "")).filter(Boolean),
                ),
              ].map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
        )}
        <label>
          Sort
          <select name="sort" defaultValue={q.sort}>
            <option value="">Newest</option>
            <option value="az">A–Z</option>
          </select>
        </label>
        <button className="secondary">Apply</button>
      </form>
      <section className="panel">
        {data.length ? (
          data.map((r) => (
            <details className="entry" key={r.id}>
              <summary>
                <span>
                  <strong>{r.title}</strong>
                  <small>
                    {pretty(r.day)} ·{" "}
                    {String(r.data.status ?? r.data.source ?? r.kind)}
                  </small>
                </span>
                <b>
                  {r.data.band != null
                    ? "Band " + r.data.band
                    : r.data.total
                      ? Math.round(
                          (Number(r.data.correct) / Number(r.data.total)) * 100,
                        ) + "%"
                      : "Details"}
                </b>
              </summary>
              <dl>
                {Object.entries(r.data)
                  .filter(([, v]) => v !== null && v !== "")
                  .map(([k, v]) => (
                    <div key={k}>
                      <dt>{k}</dt>
                      <dd>
                        {k === "url" ? (
                          <a href={String(v)} target="_blank" rel="noreferrer">
                            Open resource ↗
                          </a>
                        ) : typeof v === "boolean" ? (
                          v ? (
                            "Yes"
                          ) : (
                            "No"
                          )
                        ) : (
                          String(v)
                        )}
                      </dd>
                    </div>
                  ))}
              </dl>
              {kind === "practice" && r.parentId ? (
                <a href={link("mock", { edit: r.parentId })}>
                  Edit linked mock
                </a>
              ) : (
                <div className="actions">
                  <a className="secondary" href={link(kind, { edit: r.id })}>
                    Edit
                  </a>
                  <Form action="delete" kind={kind} id={r.id} label="Delete" />
                </div>
              )}
            </details>
          ))
        ) : (
          <Empty
            title={own.length ? "No matching entries" : "No entries yet"}
            detail={
              own.length
                ? "Adjust your filters to see more."
                : "Add your first entry to start your collection."
            }
          />
        )}
      </section>
    </>
  );
}
export function Analytics({
  rows,
  q,
  day,
}: {
  rows: Entry[];
  q: Query;
  day: string;
}) {
  const range = ["7", "30"].includes(q.range ?? "") ? Number(q.range) : 0,
    all = rows.filter(
      (r) =>
        r.kind === "practice" &&
        (!range || (r.day >= shift(day, 1 - range) && r.day <= day)),
    ),
    scores = all.filter(comparable);
  const overall = composite(
    skills.map((s) => latest(scores, s) as number | null),
  );
  const errors = new Map<string, number>();
  all.forEach((r) =>
    String(r.data.errors ?? "")
      .split(/[\n,]/)
      .map((s) => s.trim())
      .filter(Boolean)
      .forEach((k) => errors.set(k, (errors.get(k) ?? 0) + 1)),
  );
  return (
    <>
      <div className="sectiontitle">
        <span>Fresh, timed full-section and mock scores</span>
        <div className="tabs">
          {["7", "30", "all"].map((s) => (
            <a
              className={String(range || "all") === s ? "on" : ""}
              key={s}
              href={link("analytics", { range: s })}
            >
              {s === "all" ? "All time" : s + " days"}
            </a>
          ))}
        </div>
      </div>
      <div className="columns">
        {skills.map((s, i) => {
          const list = scores.filter((r) => r.data.module === s),
            bands = list.map((r) => Number(r.data.band)),
            other = all.filter((r) => r.data.module === s && !comparable(r));
          return (
            <section className={"panel s" + i} key={s}>
              <h2>{s}</h2>
              <small>
                {i > 1 ? "Estimated scores · " : ""}
                {all
                  .filter((r) => r.data.module === s)
                  .reduce((a, r) => a + Number(r.data.minutes), 0)}{" "}
                minutes practiced
              </small>
              {list.length ? (
                <ScoreChart
                  points={list
                    .toReversed()
                    .map((r) => ({ day: r.day, band: Number(r.data.band) }))}
                  color={["#5951c7", "#358a7d", "#b37334", "#9871af"][i]}
                />
              ) : (
                <Empty title="No comparable scores yet" />
              )}
              <div className="metrics">
                {[
                  ["Baseline", bands.at(-1)],
                  ["Latest", bands[0]],
                  ["Best", bands.length ? Math.max(...bands) : null],
                  [
                    "Avg last 3",
                    bands.length
                      ? (
                          bands.slice(0, 3).reduce((a, b) => a + b, 0) /
                          Math.min(3, bands.length)
                        ).toFixed(1)
                      : null,
                  ],
                ].map(([k, v]) => (
                  <span key={k}>
                    <small>{k}</small>
                    <b>{v ?? "—"}</b>
                  </span>
                ))}
              </div>
              <details>
                <summary>{other.length} other sessions</summary>
                {other.map((r) => (
                  <p key={r.id}>
                    {r.day} · {r.data.type} · {r.data.band ?? "Unscored"}
                  </p>
                ))}
              </details>
            </section>
          );
        })}
      </div>
      <section className="panel">
        <h2>Estimated composite · {overall ?? "—"}</h2>
        <p className="muted">
          Uses the latest comparable score in each skill. A complete mock has
          its own overall score.
        </p>
        <h3>Question-type errors</h3>
        {errors.size ? (
          [...errors]
            .sort((a, b) => b[1] - a[1])
            .map(([k, v]) => (
              <div className="line" key={k}>
                {k}
                <b>{v}</b>
              </div>
            ))
        ) : (
          <p className="muted">No question-type errors logged.</p>
        )}
      </section>
    </>
  );
}
