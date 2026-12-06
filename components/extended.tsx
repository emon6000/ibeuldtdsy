import { criteria } from "@/lib/archive";
import { ArrowUpRight, RotateCcw, Check, Plus, BookOpen } from "lucide-react";
import {
  type Entry,
  type Goal,
  skills,
  evaluators,
  shift,
  pretty,
  date,
} from "@/lib/domain";
import { db } from "@/lib/db";
import { mockOverall } from "@/lib/extensions";
import { Fields, dayField, bandField, type Field } from "./fields";
import { Form } from "./forms";
import { Collection, Empty, link, type Query } from "./study";
const text = (name: string, label: string, required = false): Field => ({
  name,
  label,
  required,
});
const area = (name: string, label: string, required = false): Field => ({
  ...text(name, label, required),
  type: "textarea",
});
const fields: Record<string, Field[]> = {
  mistake: [
    dayField,
    { name: "module", label: "Skill", options: skills },
    text("category", "Question type", true),
    area("original", "Original error", true),
    area("correction", "Correction", true),
    area("explanation", "Explanation"),
    text("source", "Source"),
    {
      name: "status",
      label: "Status",
      options: ["Open", "Revisiting", "Resolved"],
    },
  ],
  journal: [
    dayField,
    area("learning", "What did you learn?", true),
    area("difficulties", "Difficulties"),
    area("nextSteps", "Next actions"),
    {
      name: "productivity",
      label: "Productivity (1–5, optional)",
      options: ["", "1", "2", "3", "4", "5"],
    },
  ],
  task: [
    dayField,
    text("title", "Task", true),
    { name: "module", label: "Skill (optional)", options: ["", ...skills] },
    { name: "completed", label: "Completed", type: "checkbox" },
  ],
  resource: [
    text("title", "Bookmark title", true),
    { ...text("url", "External URL", true), type: "url" },
    text("category", "Category"),
    area("notes", "Personal notes"),
  ],
  mock: [
    dayField,
    text("source", "Test source", true),
    ...skills.flatMap((s) => [
      { ...bandField(s, s + " band"), required: true },
      { ...text(s + "Minutes", s + " minutes", true), type: "number", min: 0 },
    ]),
    {name:"receptiveEvaluator",label:"Listening & reading evaluator",options:evaluators},
    {name:"productiveEvaluator",label:"Writing & speaking evaluator",options:["Self",...evaluators.filter(e=>e!=="Self")]},
    {name:"repeat",label:"Repeated mock",type:"checkbox"},
    {name:"untimed",label:"Untimed mock",type:"checkbox"},
    area("notes", "Test notes"),
  ],
};
for (const kind of ["writing", "speaking"] as const) {
  fields[kind] = [
    dayField,
    text("title", "Entry title", true),
    {
      name: "part",
      label: "Task / part",
      options:
        kind === "writing"
          ? ["Task 1", "Task 2"]
          : ["Part 1", "Part 2", "Part 3"],
    },
    area("question", "Original question", true),
    area(
      "original",
      kind === "writing" ? "Original answer" : "Transcript or speaking notes",
      true,
    ),
    area("revised", "Revised version"),
    text("evaluator", "Evaluator source", true),
    ...criteria[kind].map((label, i) =>
      bandField("criterion" + (i + 1), "Estimated · " + label),
    ),
    area("notes", "Evaluator notes"),
  ];
}
export async function Extended({
  kind,
  rows,
  goal,
  day,
  q,
}: {
  kind: string;
  rows: Entry[];
  goal: Goal;
  day: string;
  q: Query;
}) {
  const resources = kind==="resource" ? await db.journeyResource.findMany({orderBy:{position:"asc"}}) : [];
  const own = rows.filter((r) => r.kind === kind),
    record = own.find((r) => r.id === q.edit),
    chosen = date.safeParse(q.day).success ? q.day! : day;
  if (kind === "revision") {
    const due = rows.filter(
        (r) =>
          r.kind === "word" &&
          r.data.status === "Learning" &&
          String(r.data.due) <= day,
      ),
      r = due.at(-1);
    return (
      <div className="columns">
        <section className="panel">
          <div className="eyebrow">
            <RotateCcw size={14} /> {due.length} DUE
          </div>
          <h2>Revision deck</h2>
          {r ? (
            <div className="flash">
              <small>{r.data.topic || "Vocabulary"}</small>
              <h2>{r.title}</h2>
              <details key={r.id}>
                <summary>Reveal meaning & examples</summary>
                <p>{r.data.meaning}</p>
                <p>{r.data.examples}</p>
                <div className="actions">
                  {["Again", "Hard", "Good"].map((v) => (
                    <Form
                      key={v}
                      action="review"
                      kind="word"
                      id={r.id}
                      label={v}
                    >
                      <input type="hidden" name="rating" value={v} />
                    </Form>
                  ))}
                </div>
              </details>
            </div>
          ) : (
            <Empty
              title="No cards due"
              detail="Complete a word with a meaning and example to start reviewing."
            />
          )}
        </section>
        <section className="panel">
          <h2>Review history</h2>
          {rows
            .filter((r) => r.kind === "review")
            .map((r) => (
              <details key={r.id} className="entry">
                <summary>
                  {r.title} · {pretty(r.day)} · {r.data.rating}
                </summary>
                <Form action="save" kind="review" id={r.id}>
                  <Fields
                    fields={[
                      dayField,
                      {
                        name: "rating",
                        label: "Rating",
                        options: ["Again", "Hard", "Good"],
                      },
                    ]}
                    data={{ day: r.day, rating: r.data.rating }}
                  />
                </Form>
                <Form
                  action="delete"
                  kind="review"
                  id={r.id}
                  label="Delete review"
                />
              </details>
            ))}
          {!rows.some((r) => r.kind === "review") && (
            <Empty title="No reviews yet" />
          )}
        </section>
      </div>
    );
  }
  if (q.add || record)
    return (
      <section className="panel editor">
        <h2>
          {record ? "Edit" : "New"} {kind === "resource" ? "bookmark" : kind}
        </h2>
        <Form action="save" kind={kind} id={record?.id}>
          <Fields
            fields={fields[kind]}
            data={{
              day: chosen,
              ...Object.fromEntries(skills.map((s) => [s + "Minutes", 0])),
              ...record?.data,
            }}
          />
          {kind === "resource" && (
            <input type="hidden" name="day" value={record?.day ?? day} />
          )}{" "}
          {["mistake", "writing", "speaking"].includes(kind) && (
            <label>
              Linked practice
              <select name="practiceId" defaultValue={record?.parentId ?? ""}>
                <option value="">None</option>
                {rows
                  .filter((r) => r.kind === "practice")
                  .map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.day} · {r.title} · {r.data.source}
                    </option>
                  ))}
              </select>
            </label>
          )}
        </Form>
      </section>
    );
  if (kind === "task" || kind === "journal") {
    const end = q.range === "week" ? shift(chosen, 6) : chosen;
    const tasks = own.filter((r) => r.day >= chosen && r.day <= end);
    const journal = own.find((r) => r.day === chosen);
    return (
      <>
        <form className="panel filters">
          <input type="hidden" name="view" value={kind} />
          <label>
            Study date
            <input type="date" name="day" defaultValue={chosen} required />
          </label>
          {kind === "task" && (
            <label>
              Show
              <select name="range" defaultValue={q.range}>
                <option value="day">Day</option>
                <option value="week">Seven days</option>
              </select>
            </label>
          )}
          <button className="secondary">Show</button>
        </form>
        <div className="columns">
          <section className="panel">
            <div className="sectiontitle">
              <h2>
                {kind === "task" ? "Scheduled tasks" : "Daily reflection"}
              </h2>
              <a
                className="secondary"
                href={link(
                  kind,
                  journal && kind === "journal"
                    ? { edit: journal.id }
                    : { add: "1", day: chosen },
                )}
              >
                <Plus size={14} />
                {journal && kind === "journal" ? "Edit" : "Add"}
              </a>
            </div>
            {kind === "task" ? (
              <>
                {tasks.map((r) => (
                  <div className="taskline" key={r.id}>
                    <Form
                      action="toggle"
                      kind="task"
                      id={r.id}
                      label={r.data.completed ? "Undo" : "Complete"}
                    >
                      <input
                        type="hidden"
                        name="completed"
                        value={r.data.completed ? "no" : "yes"}
                      />
                      <input type="hidden" name="day" value={chosen} />
                    </Form>
                    <div>
                      {r.data.completed && <Check size={13} />}{" "}
                      <strong>{r.title}</strong>
                      <small>
                        {r.day} · {r.data.module}
                      </small>
                    </div>
                    <a href={link(kind, { edit: r.id })}>Edit</a>
                    <Form
                      action="delete"
                      kind={kind}
                      id={r.id}
                      label="Delete"
                    />
                  </div>
                ))}
                {!tasks.length && <Empty title="No tasks scheduled" />}
              </>
            ) : journal ? (
              <>
                <p>{journal.data.learning}</p>
                <p>
                  <b>Difficulties</b>
                  <br />
                  {journal.data.difficulties || "—"}
                </p>
                <p>
                  <b>Next actions</b>
                  <br />
                  {journal.data.nextSteps || "—"}
                </p>
                <p>Productivity · {journal.data.productivity || "—"}</p>
                <Form
                  action="delete"
                  kind={kind}
                  id={journal.id}
                  label="Delete entry"
                />
              </>
            ) : (
              <Empty title="No reflection for this day" />
            )}
          </section>
          <section className="panel">
            {kind === "task" ? (
              <>
                <h2>Study routine</h2>
                <p>
                  Collect {goal.daily} words, review due cards, and schedule a
                  full mock on Sunday.
                </p>
                <Form
                  action="defaults"
                  kind="task"
                  label="Add routine to planner"
                >
                  <input type="hidden" name="day" value={chosen} />
                </Form>
              </>
            ) : (
              <>
                <h2>Linked activity</h2>
                {rows
                  .filter(
                    (r) =>
                      r.day === chosen &&
                      ["practice", "word", "review", "mistake"].includes(
                        r.kind,
                      ),
                  )
                  .map((r) => (
                    <div className="line" key={r.id}>
                      <strong>{r.title}</strong>
                      <small>{r.kind}</small>
                    </div>
                  ))}
                {!rows.some(
                  (r) =>
                    r.day === chosen &&
                    ["practice", "word", "review", "mistake"].includes(r.kind),
                ) && <Empty title="No study activity on this date" />}
              </>
            )}
          </section>
        </div>
        {kind === "journal" && (
          <section className="panel">
            <h2>Journal history</h2>
            {own.map((r) => (
              <a
                className="resource"
                href={link("journal", { day: r.day })}
                key={r.id}
              >
                {pretty(r.day, { dateStyle: "long" })}
              </a>
            ))}
          </section>
        )}
      </>
    );
  }
  return (
    <>
      {(kind === "writing" || kind === "speaking") && own.length > 0 && (
        <section className="panel">
          <h2>Compare versions</h2>
          {own.map((r) => (
            <details key={r.id} className="entry">
              <summary>
                {r.title} · {r.day}
              </summary>
              <p>{r.data.question}</p>
              <div className="columns">
                <div>
                  <h3>Original</h3>
                  <p>{r.data.original}</p>
                </div>
                <div>
                  <h3>Revision</h3>
                  <p>{r.data.revised || "No revision recorded."}</p>
                </div>
              </div>
              <div className="metrics">
                {criteria[kind].map((c, i) => (
                  <span key={c}>
                    <small>{c}</small>
                    <b>{r.data["criterion" + (i + 1)] ?? "—"}</b>
                  </span>
                ))}
              </div>
            </details>
          ))}
        </section>
      )}
      {kind === "mock" && own.length > 0 && (
        <section className="panel">
          <h2>Overall bands</h2>
          {own.map((r) => (
            <div className="line" key={r.id}>
              <span>
                {r.title} · {r.day}
              </span>
              <strong>
                {mockOverall(r)?.toFixed(1)} overall ·{" "}
                {skills.reduce((a, s) => a + Number(r.data[s + "Minutes"]), 0)}{" "}
                min
              </strong>
            </div>
          ))}
        </section>
      )}
      {kind === "mistake" && own.length > 0 && (
        <section className="panel">
          <h2>Recurring question types</h2>
          {Array.from(
            new Set(
              own.map(
                (r) =>
                  r.data.module + " · " + String(r.data.category).toLowerCase(),
              ),
            ),
          ).map((k) => (
            <div className="line" key={k}>
              {k}
              <b>
                {
                  own.filter(
                    (r) =>
                      r.data.module +
                        " · " +
                        String(r.data.category).toLowerCase() ===
                      k,
                  ).length
                }
              </b>
            </div>
          ))}
        </section>
      )}
      <Collection
        kind={kind}
        rows={rows}
        day={day}
        q={q}
        fields={fields[kind]}
      />
      {kind === "resource" && (
        <>
          <div className="sectiontitle">
            <h2>Resource directory</h2>
            <span>External links · Free access varies</span>
          </div>
          <div className="directory">
            {resources.map(({title:t,url,category:c}) => (
              <a
                className="panel"
                key={url}
                href={url}
                target="_blank"
                rel="noreferrer"
              >
                <BookOpen size={18} />
                <div>
                  <strong>{t}</strong>
                  <small>{c}</small>
                </div>
                <ArrowUpRight size={15} />
              </a>
            ))}
          </div>
        </>
      )}
    </>
  );
}
