import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { parseEther } from "viem";
import {
  fixture,
  preview,
  recipient,
  walletId,
} from "../apps/treasury-manager/fixture.ts";
import { topUp } from "../apps/treasury-manager/treasury.ts";

test.beforeEach((t) => {
  if (!("mock" in t)) return;
  t.mock.method(console, "dir", () => {});
  t.mock.method(console, "log", () => {});
});

const job = { walletId, recipient, balance: async () => 0n } as const;

test("a funded operating wallet needs no Build", async () => {
  const aomi = fixture(() => assert.fail("Unexpected Aomi request"));
  assert.equal(
    await topUp(aomi, { ...job, balance: async () => parseEther("0.001") }),
    "funded",
  );
});

test("preview pins the treasury and never checks out", async () => {
  const aomi = fixture(async (path, req) => {
    if (path === "/v1/run")
      assert.equal((await req.json()).agent_wallet_id, walletId);
  });
  assert.equal(await topUp(aomi, job), "preview");
  await assert.rejects(
    topUp(aomi, { ...job, walletId: "other" }),
    /unavailable/,
  );
});

test("a lost commit response recovers the original transfer without paying again", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "treasury-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const scheduled = { ...job, checkpoint: join(dir, "today.json") };
  const view = {
    commit_id: "c_1",
    thread_id: "t",
    chain_family: "evm",
    state: "awaiting_approval",
    version: 1,
  };
  const commit = {
    build: preview.id,
    digest: preview.digest,
    thread_id: "t",
    commits: [view],
  };
  let paid = false;
  const aomi = fixture(async (path, req) => {
    if (path === "/v1/builds/" + preview.id)
      return paid ? { ...preview, state: "committed", commit } : preview;
    if (path.endsWith("/commit")) {
      assert.equal(paid, false);
      assert.equal(
        (await req.json()).max_price_atomic,
        preview.price.amount_atomic,
      );
      paid = true;
      throw new Error("lost response");
    }
    if (path === "/v1/commits/c_1") return view;
  });
  await topUp(aomi, scheduled);
  await assert.rejects(
    topUp(aomi, { ...scheduled, approval: "other" }),
    /digest/,
  );
  await assert.rejects(
    topUp(aomi, { ...scheduled, approval: preview.digest }),
    /Check operation status/,
  );
  assert.equal(paid, true);
  assert.equal(
    await topUp(aomi, { ...scheduled, balance: async () => parseEther("1") }),
    "awaiting_approval",
  );
});
