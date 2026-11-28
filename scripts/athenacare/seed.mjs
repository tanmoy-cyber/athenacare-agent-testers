#!/usr/bin/env node
// Builds the "seeded" test accounts before a run, from the testers repo's personas.json.
// Usage: node seed.mjs --personas <testers repo>/personas.json --fixtures <testers repo>/fixtures/athenacare/seed [--only TA-07,TA-08]
// Run reset.mjs first: registering a number that still has an account answers 409.
// Each seeded persona's `athena.seed` gives her birthday, how many weeks pregnant she is today, which date she
// entered (last period or due date), an emergency contact and her documents. Dates are worked out on the day of
// the run, in India's time zone, so every run sees the same week. About 9 writes per account (limit 30 a minute).
import { readFileSync } from "node:fs";
import { extname, join } from "node:path";
import { parseArgs } from "node:util";
import { call, label, register, settle, upload } from "./lib.mjs";

const { values } = parseArgs({ options: { personas: { type: "string" }, fixtures: { type: "string" }, only: { type: "string" } } });
if (!values.personas || !values.fixtures) { console.error("Usage: node seed.mjs --personas <file> --fixtures <dir> [--only TA-07,TA-08]"); process.exit(2); }
const only = values.only?.split(",").map(s => s.trim().toUpperCase());
const personas = JSON.parse(readFileSync(values.personas, "utf8"))
  .filter(p => p.athena?.account === "seeded" && (!only || only.includes(label(p.athena.phone))));

const indiaToday = () => new Date(Date.now() + 330 * 60_000).toISOString().slice(0, 10);
const addDays = (date, days) => { const d = new Date(date + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + days); return d.toISOString().slice(0, 10); };
const today = indiaToday();
let failures = 0;
const fail = (persona, what, response) => {
  failures++;
  console.error(`  ${label(persona.athena.phone)} ${what}: ${response?.status ?? "-"} ${JSON.stringify(response?.data ?? null)} (request ${response?.request_id ?? "-"}, ${response?.at ?? "-"})`);
};

console.log(`Seeding ${personas.length} accounts for ${today} (India)`);
for (const persona of personas) {
  const { name, phone, seed } = persona.athena;
  const tag = `${label(phone)} ${persona.id}`;
  let session;
  try { session = await register(phone, name); }
  catch (error) { fail(persona, "register", error.evidence); continue; }
  const token = session.access_token;

  const profile = await call("PATCH", "/me", { token, body: { date_of_birth: seed.date_of_birth } });
  if (profile.status !== 200) fail(persona, "date of birth", profile);

  const lmp = addDays(today, -seed.weeks * 7);
  const dates = seed.dates_from === "due" ? { adjusted_edd: addDays(lmp, 280) } : { lmp };
  const pregnancy = await call("POST", "/me/passport/pregnancies", { token, body: dates, headers: { "Idempotency-Key": crypto.randomUUID() } });
  if (pregnancy.status !== 201) fail(persona, "pregnancy dates", pregnancy);

  if (seed.emergency_contact) {
    const contact = await call("PUT", "/me/passport/emergency-contact", { token, body: { phone_e164: seed.emergency_contact, expected_revision: 0 } });
    if (contact.status !== 200) fail(persona, "emergency contact", contact);
  }

  const uploaded = [];
  for (const doc of seed.documents ?? []) {
    // The stand-in reader takes the date from the name: the week of pregnancy the report is from, never after today.
    const date = doc.week === undefined ? null : [addDays(lmp, doc.week * 7), addDays(today, -1)].sort()[0];
    const fileName = `${doc.name}${date ? "-" + date : ""}${extname(doc.file)}`;
    const bytes = readFileSync(join(values.fixtures, doc.file));
    const up = await upload(token, fileName, bytes);
    if (up.status !== 201) { fail(persona, `upload ${fileName}`, up); continue; }
    uploaded.push({ id: up.data.id, fileName });
  }
  const outcomes = [];
  for (const u of uploaded) {
    const done = await settle(token, u.id);
    outcomes.push(`${u.fileName} → ${done?.data?.status}/${done?.data?.scan_status}`);
    if (!["completed", "failed"].includes(done?.data?.status)) fail(persona, `processing ${u.fileName}`, done);
  }
  await call("POST", "/auth/logout", { body: { refresh_token: session.refresh_token } });
  console.log(`${tag}: ${name}, week ${seed.weeks} (${seed.dates_from === "due" ? "due " + dates.adjusted_edd : "last period " + lmp}), ${uploaded.length} documents`);
  outcomes.forEach(o => console.log("    " + o));
}
console.log(failures ? `\n${failures} step(s) failed.` : "\nAll seeded accounts are ready.");
process.exit(failures ? 1 : 0);
