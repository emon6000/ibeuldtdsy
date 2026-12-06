import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";
import { PrismaClient } from "@journey/db";
import { chromium } from "@playwright/test";
import { createServer } from "node:net";
process.loadEnvFile(".env");
const schema = "journey_test_" + randomBytes(8).toString("hex"),
  db = new PrismaClient();
const url = new URL(process.env.DATABASE_URL);
url.searchParams.set("schema", schema);
const env = { ...process.env, DATABASE_URL: url.href, APP_ORIGIN: "" };
const socket = createServer();
await new Promise((resolve) => socket.listen(0, "127.0.0.1", resolve));
const port = socket.address().port;
await new Promise((resolve) => socket.close(resolve));
const origin = "http://127.0.0.1:" + port;
const laptop = "http://127.0.0.1:3001";
const localhost = "http://localhost:3001";
const phone = "https://journey.example.test";
env.APP_TRUSTED_ORIGINS = [origin, laptop, localhost, phone].join(",");
let server, browser, createdSchema = false;
try {
  await db.$executeRawUnsafe('CREATE SCHEMA "' + schema + '"');
  createdSchema = true;
  const migrate = spawnSync(
    process.execPath,
    ["node_modules/prisma/build/index.js", "migrate", "deploy"],
    { env, stdio: "pipe" },
  );
  assert.equal(migrate.status, 0, "Isolated migration failed");
  server = spawn(
    process.execPath,
    [
      "node_modules/next/dist/bin/next",
      "start",
      "--hostname",
      "127.0.0.1",
      "--port",
      String(port),
    ],
    { env, stdio: "ignore", windowsHide: true },
  );
  for (let i = 0; i < 80; i++) {
    try {
      if ((await fetch(origin)).ok) break;
    } catch {}
    await delay(250);
  }
  async function submit(data, cookie = "", expected = 200) {
    const res = await fetch(origin + "/api/action", {
      method: "POST",
      headers: { origin, cookie },
      body: new URLSearchParams(data),
    });
    const result = await res.json();
    assert.equal(res.status, expected, result.error);
    return res.headers.get("set-cookie")?.split(";")[0];
  }
  const password = randomBytes(24).toString("hex");
  const signup = (name) =>
    submit({
      action: "register",
      name,
      email: name + "@example.test",
      password,
    });
  const a = await signup("First"),
    b = await signup("Second");
  assert.ok(a && b);
  const records = async (cookie) =>
    (
      await (
        await fetch(origin + "/api/export", { headers: { cookie } })
      ).json()
    ).records;
  const practice = {
    kind: "practice",
    action: "save",
    day: "2020-02-10",
    module: "Listening",
    type: "Full section",
    band: "6.5",
    minutes: "15",
    evaluator: "Self",
    source: "",
    url: "",
    notes: "",
    errors: "",
    timed: "on",
  };
  async function deviceLogin(deviceOrigin) {
    const res = await fetch(origin + "/api/action", {
      method: "POST",
      headers: { origin: deviceOrigin },
      body: new URLSearchParams({ action: "login", email: "first@example.test", password }),
    });
    assert.equal(res.status, 200);
    const header = res.headers.get("set-cookie") ?? "";
    assert.ok(header.startsWith("journey="));
    assert.ok(/; HttpOnly/i.test(header) && /; SameSite=strict/i.test(header));
    assert.equal(/; Secure/i.test(header), deviceOrigin === phone);
    assert.ok(!/; Domain=/i.test(header));
    const expires = Date.parse(/; Expires=([^;]+)/i.exec(header)?.[1] ?? "");
    assert.ok(Math.abs(expires - Date.now() - 14 * 86400000) < 60000);
    return header.split(";")[0];
  }
  const desktopToken = await deviceLogin(laptop);
  const phoneToken = await deviceLogin(phone);
  assert.ok(desktopToken !== phoneToken);
  const before = await records(desktopToken);
  await submit(practice, phoneToken);
  const fromDesktop = await records(desktopToken);
  assert.equal(fromDesktop.length, before.length + 1);
  const shared = fromDesktop[0];
  await submit({ ...practice, id: shared.id, band: "7.5" }, desktopToken);
  assert.equal((await records(phoneToken)).find(r => r.id === shared.id)?.data.band, 7.5);
  assert.equal((await records(b)).length, 0);
  async function deviceLogout(cookie, deviceOrigin) {
    const res = await fetch(origin + "/api/action", {
      method: "POST", headers: { cookie, origin: deviceOrigin },
      body: new URLSearchParams({ action: "logout" }),
    });
    assert.equal(res.status, 200);
    assert.equal((await fetch(origin + "/api/export", { headers: { cookie } })).status, 401);
  }
  await deviceLogout(phoneToken, phone);
  assert.equal((await records(desktopToken))[0].id, shared.id);
  const otherLocalToken = await deviceLogin(localhost);
  await deviceLogout(desktopToken, laptop);
  assert.equal((await records(otherLocalToken))[0].id, shared.id);
  await submit({ action: "delete", kind: "practice", id: shared.id }, otherLocalToken);
  console.log("Three trusted origins, cookie flags, shared data and independent device logout passed.");
  await submit(practice, a);
  await submit(practice, a);
  const word = {
    kind: "word",
    action: "save",
    day: "2020-02-10",
    word: "tranquil",
    status: "Learning",
    meaning: "calm",
    pos: "adjective",
    topic: "nature",
    examples: "The bay was tranquil.",
    synonyms: "quiet, still",
    antonyms: "agitated",
    collocations: "",
    bangla: "",
    source: "",
  };
  await submit(word, a);
  await submit({ ...word, word: "TRANQUIL" }, a, 400);
  const rows = await records(a);
  assert.equal(rows.length, 3);
  assert.equal((await records(b)).length, 0);
  const id = rows.find((r) => r.kind === "practice").id;
  await submit({ ...practice, id, band: "7" }, a);
  await submit({ ...practice, id, band: "8" }, b, 404);
  await submit({ action: "delete", kind: "practice", id }, b, 404);
  await submit({ action: "delete", kind: "practice", id }, a);
  assert.equal((await records(a)).length, 2);
  assert.equal((await fetch(origin + "/api/export")).status, 401);
  assert.equal(
    (
      await fetch(origin + "/api/action", {
        method: "POST",
        headers: { origin: "https://untrusted.invalid", cookie: a },
        body: new URLSearchParams(practice),
      })
    ).status,
    403,
  );
  const csv = await (
    await fetch(origin + "/api/export?kind=word", { headers: { cookie: a } })
  ).text();
  assert.match(csv, /tranquil/);
  for (const view of ["home", "practice", "word", "analytics", "settings"]) {
    const res = await fetch(origin + "/?view=" + view, {
      headers: { cookie: a },
    });
    assert.equal(res.status, 200);
    assert.ok(!(await res.text()).includes("Internal Server Error"));
  }
  console.log("Production P0 CRUD, isolation, CSRF and exports passed.");
  const initial = (await records(a)).find((r) => r.kind === "word");
  await submit(
    { action: "review", kind: "word", id: initial.id, rating: "Again" },
    a,
  );
  await submit(
    { action: "review", kind: "word", id: initial.id, rating: "Good" },
    a,
  );
  await submit(
    { action: "review", kind: "word", id: initial.id, rating: "Good" },
    a,
    400,
  );
  assert.equal((await records(a)).filter((r) => r.kind === "review").length, 2);
  const day = "2020-02-10";
  const mock = {
    action: "save",
    kind: "mock",
    day,
    source: "Integration mock",
    Listening: "6",
    Reading: "6",
    Writing: "6",
    Speaking: "7",
    ListeningMinutes: "30",
    ReadingMinutes: "60",
    WritingMinutes: "60",
    SpeakingMinutes: "15",
    notes: "",
  };
  await submit(mock, a);
  const first = (await records(a)).find((r) => r.kind === "mock");
  await submit({ ...mock, id: first.id, Reading: "7" }, a);
  const linked = (await records(a)).filter((r) => r.parentId === first.id);
  assert.equal(linked.length, 4);
  assert.equal(linked.find((r) => r.data.module === "Reading").data.band, 7);
  await submit({ ...practice, id: linked[0].id }, a, 400);
  const mistake = {
    action: "save",
    kind: "mistake",
    day,
    module: "Listening",
    category: "Map labels",
    original: "left",
    correction: "right",
    explanation: "",
    status: "Open",
    source: "",
    practiceId: linked[0].id,
  };
  await submit(mistake, a);
  await submit(mistake, b, 400);
  const journal = {
    action: "save",
    kind: "journal",
    day,
    learning: "Describe trends",
    difficulties: "",
    nextSteps: "Review",
    productivity: "4",
  };
  await submit(journal, a);
  await submit(journal, a, 400);
  await submit({ action: "defaults", kind: "task", day }, a);
  await submit({ action: "defaults", kind: "task", day }, a);
  const tasks = (await records(a)).filter((r) => r.kind === "task");
  assert.equal(tasks.length, 3);
  await submit(
    { action: "toggle", kind: "task", id: tasks[0].id, completed: "yes" },
    a,
  );
  await submit(
    {
      action: "save",
      kind: "resource",
      title: "Dictionary",
      url: "https://dictionary.cambridge.org",
      notes: "",
      category: "Reference",
      day,
    },
    a,
  );
  assert.equal((await records(b)).length, 0);
  for (const view of [
    "revision",
    "mistake",
    "journal",
    "task",
    "resource",
    "mock",
  ]) {
    const res = await fetch(origin + "/?view=" + view + "&day=" + day, {
      headers: { cookie: a },
    });
    assert.equal(res.status, 200);
    assert.ok(!(await res.text()).includes("Internal Server Error"));
  }
  console.log(
    "P1 review scheduling, linked mocks, journals, planner, resources and mistake isolation passed.",
  );
  await submit({...word,word:"TRANQUIL",confirmDuplicate:"on",meaning:"A different sense"},a);
  const sense=(await records(a)).find(r=>r.title==="TRANQUIL");
  await submit({...word,word:"TRANQUIL",meaning:"Edited sense",confirmDuplicate:"on",id:sense.id},a);
  await submit({action:"delete",kind:"word",id:sense.id},a);
  await submit({action:"goal",start:day,days:"92",daily:"12",timezone:"Asia/Dhaka",Listening:"8.5",Reading:"7",Writing:"7",Speaking:"7"},a);
  const ga=await(await fetch(origin+"/api/export",{headers:{cookie:a}})).json();
  const gb=await(await fetch(origin+"/api/export",{headers:{cookie:b}})).json();
  assert.equal(ga.profile.goal.days,92);assert.equal(gb.profile.goal.days,90);
  assert.ok(!JSON.stringify(ga.profile).includes("hash"));
  for(let i=0;i<11;i++)await submit({action:"login",email:"unused@example.test",password},"",i===10?429:401);
  const review=(await records(a)).find(r=>r.kind==="review");
  await submit({action:"save",kind:"review",id:review.id,day,rating:"Hard"},a);
  await submit({action:"delete",kind:"review",id:review.id},a);
  assert.equal((await records(a)).filter(r=>r.kind==="review").length,1);
  for(const kind of ["writing","speaking"]){
    const archive={kind,action:"save",title:"Reflection",day,part:kind==="writing"?"Task 1":"Part 1",question:"Describe a change.",original:"Initial response.",revised:"Updated response.",evaluator:"Peer",criterion1:"6.5",notes:"",practiceId:""};
    await submit(archive,a);const r=(await records(a)).find(e=>e.kind===kind);
    await submit({...archive,id:r.id},b,404);
    await submit({...archive,id:r.id,revised:"Second revision."},a);
    const html=await(await fetch(origin+"/?view="+kind,{headers:{cookie:a}})).text();assert.match(html,/Second revision/);
  }
  const directory=await(await fetch(origin+"/?view=resource",{headers:{cookie:a}})).text();assert.match(directory,/British Council IELTS Ready/);
  await submit({action:"register",email:"third@example.test",name:"Third",password},"",400);
  browser = await chromium.launch({
    channel: process.platform === "win32" ? "msedge" : "chromium",
    headless: true,
  });
  const page = await browser.newPage({ viewport: { width: 375, height: 812 } });
  await page.goto(origin);
  assert.ok(
    await page.getByRole("heading", { name: "Welcome back" }).isVisible(),
  );
  await page.getByLabel("Email address").fill("first@example.test");
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.getByRole("heading", { name: "Welcome, First." }).waitFor();
  await page.getByRole("link",{name:"Discover",exact:true}).click();
  await page.getByLabel("Search",{exact:true}).fill("agitated");
  await page.getByRole("button",{name:"Apply",exact:true}).click();
  await page.locator("summary").filter({hasText:"tranquil"}).waitFor();
  await page.getByLabel("Search",{exact:true}).fill("no matching word");
  await page.getByRole("button",{name:"Apply",exact:true}).click();
  await page.getByText("No matching entries",{exact:true}).waitFor();
  await page.getByRole("link",{name:"Home",exact:true}).click();
  await page.getByRole("link", { name: "Log practice" }).click();
  await page.getByLabel("Resource name").fill("Mobile exercise");
  await page.getByRole("button", { name: "Save entry" }).click();
  await page.getByText("Changes saved.").waitFor();
  assert.equal(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
    true,
  );
  console.log(
    "375px mobile sign-in, navigation, practice form and overflow checks passed.",
  );
  for(const view of ["home","word","discover","analytics","revision","journal","task","resource","mock","writing","speaking","report","settings","partner"]){
    await page.goto(origin+"/?view="+view);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,"Mobile width on "+view);
  }
  await page.getByRole("button",{name:"Start",exact:true}).click();
  await page.getByRole("button",{name:"Pause",exact:true}).click();
  await page.getByRole("button",{name:"Switch roles"}).click();
  await page.getByText("Partner B speaks",{exact:false}).waitFor();
  await page.getByRole("button",{name:"Next prompt"}).click();
  await page.getByRole("heading",{name:"Describe a skill you learned from someone else."}).waitFor();
  await page.setViewportSize({width:1440,height:900});
  await page.goto(origin+"/?view=report&day="+day);
  await page.getByRole("heading",{name:"Time by skill"}).waitFor();
  await page.getByRole("button",{name:"Sign out"}).first().click();
  await page.getByRole("heading",{name:"Welcome back"}).waitFor();
  console.log("Archive revisions, account cap, seeded directory, partner timer, report, mobile layouts and sign-out passed.");
} finally {
  await browser?.close();
  server?.kill();
  if (server && server.exitCode === null)
    await Promise.race([
      new Promise((r) => server.once("exit", r)),
      delay(2500),
    ]);
  if (createdSchema) await db.$executeRawUnsafe('DROP SCHEMA IF EXISTS "' + schema + '" CASCADE');
  await db.$disconnect();
}
