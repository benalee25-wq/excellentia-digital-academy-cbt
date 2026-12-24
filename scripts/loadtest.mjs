// Excellentia CBT: simulated exam-day load test.
//
// !! Run this ONLY against a separate STAGING Supabase project, never against live data. !!
// It creates N throw-away student accounts, sits an exam with them at the same time, then deletes them.
//
// Needs Node 18+ and:  npm install @supabase/supabase-js
//   SUPABASE_URL=...  SUPABASE_ANON_KEY=...  SUPABASE_SERVICE_KEY=...   (service key stays on YOUR computer)
//   EXAM_ID=<uuid of an OPEN exam>   INSTITUTION_ID=<uuid, only if the exam belongs to a school>
//   USERS=100  node scripts/loadtest.mjs
import { createClient } from "@supabase/supabase-js";

const { SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_KEY, EXAM_ID, INSTITUTION_ID } = process.env;
const N = parseInt(process.env.USERS || "50", 10);
const RAMP_MS = parseInt(process.env.RAMP_MS || "5000", 10);        // spread the start of the users over this time
if (!SUPABASE_URL || !SUPABASE_ANON_KEY || !SUPABASE_SERVICE_KEY || !EXAM_ID) { console.error("Missing environment variables. See the comments at the top of this file."); process.exit(1); }

const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, { auth: { persistSession: false } });
const stats = { rpc: {}, errors: {} };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const pct = (a, p) => (a.length ? a.slice().sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor((p / 100) * a.length))] : 0);

async function timed(name, fn) {
  const t = performance.now();
  const r = await fn();
  (stats.rpc[name] ||= []).push(performance.now() - t);
  if (r.error) { const k = `${name}: ${r.error.message}`.slice(0, 120); stats.errors[k] = (stats.errors[k] || 0) + 1; }
  return r;
}

async function runUser(i, tag) {
  const email = `loadtest-${tag}-${i}@example.test`, password = `Lt-${tag}-${i}-Pw!9x`;
  const { data: created, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: `Load Test ${i}` } });
  if (error) { stats.errors["createUser: " + error.message] = (stats.errors["createUser: " + error.message] || 0) + 1; return null; }
  if (INSTITUTION_ID) await admin.from("institution_members").insert({ institution_id: INSTITUTION_ID, user_id: created.user.id, role: "student", status: "active" });

  const sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: false } });
  await sleep(Math.random() * RAMP_MS);
  const login = await timed("login", () => sb.auth.signInWithPassword({ email, password })); if (login.error) return created.user.id;
  const st = await timed("start_exam", () => sb.rpc("start_exam", { p_exam: EXAM_ID })); if (st.error) return created.user.id;
  const sid = st.data.session_id;
  const paper = await timed("get_exam_paper", () => sb.rpc("get_exam_paper", { p_session: sid })); if (paper.error) return created.user.id;
  for (const q of paper.data.questions) {
    const opt = q.options[Math.floor(Math.random() * q.options.length)];
    await timed("save_answer", () => sb.rpc("save_answer", { p_session: sid, p_question: q.id, p_option: opt.id, p_flagged: false }));
    await sleep(300 + Math.random() * 1200);                                   // "thinking" time
  }
  await timed("submit_exam", () => sb.rpc("submit_exam", { p_session: sid }));
  await timed("get_result", () => sb.rpc("get_result", { p_session: sid }));
  return created.user.id;
}

const tag = Date.now().toString(36);
console.log(`Simulating ${N} students (ramp ${RAMP_MS} ms)…`);
const t0 = performance.now();
const ids = (await Promise.all(Array.from({ length: N }, (_, i) => runUser(i, tag)))).filter(Boolean);
const secs = ((performance.now() - t0) / 1000).toFixed(1);

console.log(`\nFinished in ${secs}s\n`);
console.table(Object.fromEntries(Object.entries(stats.rpc).map(([k, v]) => [k, { calls: v.length, p50_ms: Math.round(pct(v, 50)), p95_ms: Math.round(pct(v, 95)), max_ms: Math.round(Math.max(...v)) }])));
const totalErr = Object.values(stats.errors).reduce((a, b) => a + b, 0);
console.log(totalErr ? "\nErrors:" : "\nNo errors.");
for (const [k, v] of Object.entries(stats.errors)) console.log(`  ${v} x ${k}`);

console.log("\nCleaning up test accounts…");
for (const id of ids) await admin.auth.admin.deleteUser(id);
console.log("Done. Pass guide: p95 under ~1500 ms for save_answer and zero errors at your expected peak.");
