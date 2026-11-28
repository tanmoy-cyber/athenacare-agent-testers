#!/usr/bin/env node
// Deletes test accounts on the dev server, so the next run can register them again.
// Usage: node reset.mjs                 every test number (TA-01 to TA-20)
//        node reset.mjs TA-01 TA-07     some of them (TA ids or +91 numbers)
// Needs ATHENA_TEST_SUPPORT_TOKEN in the environment. Never prints it.
import { TEST_PHONES, label, reset, supportToken } from "./lib.mjs";

try { supportToken(); } catch (error) { console.error(error.message); process.exit(2); }
const args = process.argv.slice(2);
const phones = args.length === 0 ? "all" : args.map(a => /^TA-\d{2}$/i.test(a) ? TEST_PHONES[Number(a.slice(3)) - 1] : a);
if (phones !== "all" && phones.some(p => !TEST_PHONES.includes(p))) {
  console.error("Only TA-01 to TA-20 (+919000000001 to +919000000020) can be reset."); process.exit(2);
}
const result = await reset(phones);
if (result.status !== 200) {
  console.error(`Reset failed: ${result.status} ${JSON.stringify(result.data)} (request ${result.request_id}, ${result.at})`);
  process.exit(1);
}
const had = result.data.reset.filter(r => r.had_account);
console.log(`Reset ${result.data.reset.length} test numbers; ${had.length} had an account${had.length ? ": " + had.map(r => label(r.phone)).join(", ") : ""}.`);
