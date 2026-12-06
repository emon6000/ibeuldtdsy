import { Form } from "./forms";
import {
  skills,
  evaluators,
  type Data,
  type Entry,
  type Goal,
} from "@/lib/domain";
export type Field = {
  name: string;
  label: string;
  type?: string;
  options?: readonly string[];
  required?: boolean;
  min?: number;
  max?: number;
  step?: number;
};
export function Fields({
  fields,
  data = {},
}: {
  fields: Field[];
  data?: Data;
}) {
  return (
    <div className="fields">
      {fields.map((f) => (
        <label
          key={f.name}
          className={
            f.type === "textarea"
              ? "wide"
              : f.type === "checkbox"
                ? "check"
                : ""
          }
        >
          {f.type !== "checkbox" && f.label}
          {f.options ? (
            <select
              name={f.name}
              defaultValue={String(data[f.name] ?? f.options[0])}
            >
              {f.options.map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          ) : f.type === "textarea" ? (
            <textarea
              name={f.name}
              defaultValue={String(data[f.name] ?? "")}
              required={f.required}
              rows={3}
            />
          ) : f.type === "checkbox" ? (
            <>
              <input
                type="checkbox"
                name={f.name}
                defaultChecked={!!data[f.name]}
              />
              {f.label}
            </>
          ) : (
            <input
              name={f.name}
              type={f.type || "text"}
              defaultValue={String(data[f.name] ?? "")}
              required={f.required}
              min={f.min}
              max={f.max}
              step={f.step}
            />
          )}
        </label>
      ))}
    </div>
  );
}
export const dayField: Field = {
  name: "day",
  label: "Study date",
  type: "date",
  required: true,
};
export const bandField = (name: string, label: string): Field => ({
  name,
  label,
  type: "number",
  min: 0,
  max: 9,
  step: 0.5,
});
export const practiceFields: Field[] = [
  dayField,
  { name: "module", label: "Skill", options: skills },
  {
    name: "type",
    label: "Practice type",
    options: ["Full section", "Partial", "Learning"],
  },
  bandField("band", "Band score (optional)"),
  { name: "correct", label: "Correct answers", type: "number", min: 0 },
  { name: "total", label: "Total questions", type: "number", min: 1 },
  {
    name: "minutes",
    label: "Duration in minutes",
    type: "number",
    required: true,
    min: 0,
  },
  { name: "evaluator", label: "Evaluator", options: evaluators },
  { name: "source", label: "Resource name" },
  { name: "url", label: "Resource URL", type: "url" },
  { name: "timed", label: "Timed practice", type: "checkbox" },
  { name: "repeat", label: "Repeated attempt", type: "checkbox" },
  {
    name: "errors",
    label: "Question types missed (one per line)",
    type: "textarea",
  },
  { name: "notes", label: "Study notes", type: "textarea" },
];
export const wordFields: Field[] = [
  { name: "word", label: "Word or phrase", required: true },
  dayField,
  {
    name: "status",
    label: "Status",
    options: ["Captured", "Learning", "Mastered"],
  },
  { name: "pos", label: "Part of speech" },
  { name: "meaning", label: "Your meaning", type: "textarea" },
  { name: "bangla", label: "Bangla meaning" },
  { name: "topic", label: "Topic" },
  {
    name: "examples",
    label: "Personal examples (one per line)",
    type: "textarea",
  },
  { name: "synonyms", label: "Synonyms" },
  { name: "antonyms", label: "Antonyms" },
  { name: "collocations", label: "Collocations and word families" },
  { name: "source", label: "Source" },
  {
    name: "confirmDuplicate",
    label: "Save a separate sense",
    type: "checkbox",
  },
];
export function Editor({
  kind,
  day,
  entry,
  fields,
}: {
  kind: string;
  day: string;
  entry?: Entry;
  fields: Field[];
}) {
  return (
    <section className="panel editor">
      <h2>
        {entry ? "Edit" : "New"}{" "}
        {(
          { word: "vocabulary entry", practice: "practice session" } as Record<
            string,
            string
          >
        )[kind] ?? kind}
      </h2>
      <Form action="save" kind={kind} id={entry?.id}>
        <Fields fields={fields} data={{ day, minutes: 0, ...entry?.data }} />
      </Form>
    </section>
  );
}
export function Settings({ goal }: { goal: Goal }) {
  return (
    <div className="columns">
      <section className="panel">
        <h2>Study goals</h2>
        <Form action="goal" label="Save goals">
          <Fields
            data={{ ...goal }}
            fields={[
              { ...dayField, name: "start", label: "Journey start" },
              {
                name: "days",
                label: "Journey length (days)",
                type: "number",
                min: 1,
                max: 730,
              },
              {
                name: "daily",
                label: "Daily vocabulary target",
                type: "number",
                min: 1,
              },
              { name: "timezone", label: "Timezone" },
              ...skills.map((s) => bandField(s, s + " target")),
            ]}
          />
        </Form>
      </section>
      <section className="panel">
        <h2>Export workspace</h2>
        <p className="muted">Download your personal study records.</p>
        {[
          ["", "Complete workspace · JSON"],
          ["practice", "Practice sessions · CSV"],
          ["word", "Vocabulary · CSV"],
        ].map(([k, t]) => (
          <a className="resource" key={k} href={"/api/export?kind=" + k}>
            {t} ↓
          </a>
        ))}
      </section>
    </div>
  );
}
