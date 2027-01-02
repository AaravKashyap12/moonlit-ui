import fs from "node:fs";
import { parts } from "@/site/parts";
import { expect, test } from "@playwright/test";

/* What the shadcn command downloads is exactly what is in the repository. */

test("every part can be installed", async ({ request }) => {
  const index = await (await request.get("/r/registry.json")).json();
  expect(index.items).toHaveLength(parts.length);
  for (const part of parts) {
    const item = await (await request.get(`/r/${part.id}.json`)).json();
    expect(item.files.length, part.id).toBeGreaterThan(1);
    for (const file of item.files) expect(file.content, file.path).toBe(fs.readFileSync(file.path, "utf8"));
  }
});

test("agents.md lists every part", async ({ request }) => {
  const doc = await (await request.get("/agents.md")).text();
  for (const part of parts) expect(doc).toContain(`/r/${part.id}.json`);
});

test("an agent can find a part and read only that one", async ({ request }) => {
  const index = await (await request.get("/llms.txt")).text();
  for (const part of parts) {
    expect(index).toContain(`/components/${part.id}.md)`);
    const doc = await (await request.get(`/components/${part.id}.md`)).text();
    expect(doc, part.id).toContain(`# ${part.name}`);
    expect(doc, part.id).toContain(`/r/${part.id}.json`);
    expect(doc.length, `${part.id}, in characters`).toBeLessThan(12_000);
  }
  // the two an agent is told to read first stay short: a line or two for each part, however many there are
  expect(index.length / parts.length).toBeLessThan(160);
  expect((await (await request.get("/agents.md")).text()).length / parts.length).toBeLessThan(300);
  expect((await request.get("/components/nothing.md")).status()).toBe(404);
});
