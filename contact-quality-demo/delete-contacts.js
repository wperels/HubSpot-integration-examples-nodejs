// this has not been tested 12/2/26

import fs from "node:fs";

const TOKEN = process.env.HUBSPOT_API_KEY;
const URL = "https://api.hubapi.com/crm/v3/objects/contacts/batch/archive";
const DRY_RUN = true; // set false only after testing

const lines = fs.readFileSync("ids.csv", "utf8").split(/\r?\n/);
const ids = [...new Set(lines.slice(1).map(l => l.trim()).filter(Boolean))];
console.log(`${ids.length} unique IDs`);

const log = fs.createWriteStream("delete_log.csv", { flags: "a" });
const sleep = ms => new Promise(r => setTimeout(r, ms));

for (let i = 0; i < ids.length; i += 100) {
  const batch = ids.slice(i, i + 100);
  const n = i / 100 + 1;
  if (DRY_RUN) {
    console.log(`Would delete batch ${n}: ${batch.length} IDs`);
    continue;
  }
  const res = await fetch(URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ inputs: batch.map(id => ({ id })) }),
  });
  batch.forEach(id => log.write(`${id},${res.status}\n`));
  console.log(`Batch ${n}: HTTP ${res.status}`);
  if (res.status !== 200 && res.status !== 204) {
    console.error(await res.text());
    break;
  }
  await sleep(1000);
}
log.end();