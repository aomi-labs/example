import type { Aomi, BuildHandle, CommitHandle } from "@aomi-labs/client";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { formatEther, parseEther, type Address } from "viem";

type Job = {
  walletId: string;
  recipient: Address;
  balance: () => Promise<bigint>;
  checkpoint?: string;
  approval?: string;
};

export async function topUp(aomi: Aomi, job: Job) {
  const { walletId, recipient, checkpoint, approval } = job;
  const saved: BuildHandle | undefined =
    checkpoint && existsSync(checkpoint)
      ? JSON.parse(readFileSync(checkpoint, "utf8"))
      : undefined;

  // An accepted transfer may already have raised the balance. Recover it first.
  let build = saved && (await aomi.builds.restore(saved));
  if (build?.state === "committed") return report(await build.commit());

  const balance = await job.balance();
  console.log("Base operating wallet", recipient, formatEther(balance), "ETH");
  if (balance >= parseEther("0.001")) return "funded";

  const { wallets, pause_all } = await aomi.account.wallets.agentWallets();
  const wallet = wallets.find((w) => w.id === walletId);
  const from = wallet?.addresses.find((a) => a.family === "evm")?.address;
  if (pause_all || !wallet || !from)
    throw new Error("Treasury wallet unavailable");
  const treasury = aomi.withWallet(wallet);

  if (!build) {
    if (approval) throw new Error("Preview this job first");
    const idempotencyKey =
      checkpoint && createHash("sha256").update(checkpoint).digest("hex");
    const result = await treasury.tx(
      {
        chain: 8453,
        to: recipient,
        value: parseEther("0.002").toString(),
        description: "Refill operating wallet on Base",
      },
      { idempotencyKey },
    );
    build = result.singleBuild();
  }
  if (
    build.sender?.toLowerCase() !== from.toLowerCase() ||
    build.chain !== "evm:8453"
  )
    throw new Error("Unexpected treasury or chain");

  if (checkpoint && !saved) {
    writeFileSync(checkpoint, JSON.stringify(build.exportHandle()), {
      flag: "wx",
      mode: 0o600,
      flush: true,
    });
  }
  console.dir(
    {
      state: build.state,
      digest: build.digest,
      transactions: build.transactions,
      effects: build.effects ?? null,
      fees: build.fees ?? null,
      warnings: build.warnings,
      price: build.price,
      commit: build.actions.commit,
    },
    { depth: null },
  );
  if (!approval) return "preview";
  if (approval !== build.digest) throw new Error("The digest does not match");
  return report(
    await build.commit({
      idempotencyKey: build.id,
      payment: { method: "credits", maxPrice: "0.05" },
    }),
  );
}

function report(commit: CommitHandle) {
  try {
    console.log("Commit", commit.ref, commit.state);
    if (commit.state === "awaiting_approval")
      console.log("Review in Aomi", commit.signUrl ?? "");
    return commit.state;
  } finally {
    commit.close();
  }
}
