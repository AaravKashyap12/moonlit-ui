import fs from "node:fs";
import { partList } from "@/site/parts";
import { expect, test } from "@playwright/test";

/* What the shadcn command downloads is exactly what is in the repository. */

test("every part can be installed", async ({ request }) => {
  const index = await (await request.get("/r/registry.json")).json();
  expect(index.items).toHaveLength(partList.length);
  for (const part of partList) {
    const item = await (await request.get(`/r/${part.id}.json`)).json();
    expect(item.files.length, part.id).toBeGreaterThan(1);
    for (const file of item.files) expect(file.content, file.path).toBe(fs.readFileSync(file.path, "utf8"));
  }
});

test("agents.md lists every part", async ({ request }) => {
  const doc = await (await request.get("/agents.md")).text();
  for (const part of partList) expect(doc).toContain(`/r/${part.id}.json`);
});
