import { Partner } from "@/components/partner";
import { Report } from "@/components/report";
import { Extended } from "@/components/extended";
import {
  LayoutDashboard,
  AudioLines,
  BookMarked,
  ChartNoAxesCombined,
  Compass,
  Settings2,
  Menu,
  CalendarDays,
  ChevronRight,
  NotebookPen,
  Layers,
  CalendarCheck,
  Library,
  ClipboardList,
  BookX,
  Feather,
  Mic,
  Users,
  CalendarRange,
} from "lucide-react";
import { user } from "@/lib/auth";
import { db } from "@/lib/db";
import { entries } from "@/lib/store";
import { today, pretty, goalSchema } from "@/lib/domain";
import { AuthScreen, Brand } from "@/components/auth-screen";
import { Form } from "@/components/forms";
import { Settings } from "@/components/fields";
import {
  Dashboard,
  Analytics,
  Collection,
  link,
  type Query,
} from "@/components/study";
const nav = [
  ["home", "Overview", LayoutDashboard],
  ["practice", "Practice log", AudioLines],
  ["word", "Vocabulary", BookMarked],
  ["discover", "Discover", Compass],
  ["analytics", "Analytics", ChartNoAxesCombined],
  ["revision", "Revision deck", Layers],
  ["mistake", "Mistake log", BookX],
  ["journal", "Study journal", NotebookPen],
  ["task", "Planner", CalendarCheck],
  ["resource", "Resource library", Library],
  ["mock", "Mock history", ClipboardList],
  ["writing", "Writing archive", Feather],
  ["speaking", "Speaking archive", Mic],
  ["partner", "Partner practice", Users],
  ["report", "Weekly reports", CalendarRange],
  ["settings", "Settings", Settings2],
] as const;
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Query>;
}) {
  const q = await searchParams,
    owner = await user();
  if (!owner)
    return (
      <AuthScreen
        register={q.register === "1"}
        full={(await db.journeyUser.count()) >= 2}
      />
    );
  const view = nav.some(([k]) => k === q.view) ? q.view! : "home",
    title = nav.find(([k]) => k === view)![1],
    goal = goalSchema.parse(owner.goal),
    day = today(goal.timezone),
    rows = await entries(owner.id);
  const navigation = nav.map(([k, t, I]) => (
    <a key={k} className={view === k ? "selected" : ""} href={link(k)}>
      <I size={17} />
      {t}
    </a>
  ));
  return (
    <div className="shell">
      <aside>
        <Brand />
        <div className="sidelabel">WORKSPACE</div>
        <nav>{navigation}</nav>
        <div className="identity">
          <b>{owner.name.slice(0, 1).toUpperCase()}</b>
          <div>
            <strong>{owner.name}</strong>
            <small>Personal workspace</small>
          </div>
        </div>
        <Form action="logout" label="Sign out" />
      </aside>
      <main className="workspace">
        <header className="top">
          <span>
            Workspace <ChevronRight size={13} /> <strong>{title}</strong>
          </span>
          <span>
            <CalendarDays size={15} />
            {pretty(day, { weekday: "short", month: "short", day: "numeric" })}
          </span>
        </header>
        <div className="content">
          {q.saved && q.saved !== "login" && q.saved !== "register" && (
            <div className="notice" role="status">
              {q.saved === "delete" ? "Entry deleted." : "Changes saved."}
            </div>
          )}
          {view !== "home" && (
            <div className="pagehead">
              <div className="eyebrow">
                <i /> STUDY WORKSPACE
              </div>
              <h1>{title}</h1>
            </div>
          )}
          {view === "home" ? (
            <Dashboard rows={rows} goal={goal} day={day} name={owner.name} />
          ) : view === "analytics" ? (
            <Analytics rows={rows} day={day} q={q} />
          ) : view === "settings" ? (
            <Settings goal={goal} />
          ) : view === "partner" ? (
            <Partner />
          ) : view === "report" ? (
            <Report rows={rows} day={day} start={q.day} />
          ) : [
              "writing",
              "speaking",
              "revision",
              "mistake",
              "journal",
              "task",
              "resource",
              "mock",
            ].includes(view) ? (
            <Extended kind={view} rows={rows} goal={goal} day={day} q={q} />
          ) : (
            <Collection
              rows={rows}
              day={day}
              q={q}
              kind={view === "discover" ? "word" : view}
            />
          )}
        </div>
      </main>
      <nav className="bottom">
        {nav.slice(0, 4).map(([k, t, I]) => (
          <a key={k} href={link(k)}>
            <I size={18} />
            {k === "home"
              ? "Home"
              : k === "word"
                ? "Words"
                : k === "practice"
                  ? "Practice"
                  : t}
          </a>
        ))}
        <details>
          <summary>
            <Menu size={18} />
            More
          </summary>
          <div>
            {navigation}
            <Form action="logout" label="Sign out" />
          </div>
        </details>
      </nav>
    </div>
  );
}
