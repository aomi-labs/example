import { mkdirSync } from "node:fs";
import { parseArgs } from "node:util";
import { createPublicClient, http, isAddress, zeroAddress } from "viem";
import { base } from "viem/chains";
import { signedIn } from "../../client/oauth.ts";
import * as sample from "./fixture.ts";
import { topUp } from "./treasury.ts";

const {
  values: { live, job, approve },
} = parseArgs({
  options: {
    live: { type: "boolean" },
    job: { type: "string" },
    approve: { type: "string" },
  },
});

if (!live) {
  if (job || approve) throw new Error("Job and approval require --live");
  console.log("Offline preview with sample data");
  await topUp(sample.fixture(), {
    walletId: sample.walletId,
    recipient: sample.recipient,
    balance: async () => 0n,
  });
} else {
  const { AOMI_WALLET_ID: walletId, TOP_UP_ADDRESS: recipient } = process.env;
  if (
    !job ||
    !/^[\w-]{1,48}$/.test(job) ||
    !walletId ||
    !/^[\w-]+$/.test(walletId) ||
    !recipient ||
    !isAddress(recipient) ||
    recipient === zeroAddress
  )
    throw new Error("Provide --job, AOMI_WALLET_ID and TOP_UP_ADDRESS");
  mkdirSync(".local", { recursive: true, mode: 0o700 });
  const rpc = createPublicClient({ chain: base, transport: http() });
  await topUp(signedIn(), {
    walletId,
    recipient,
    balance: () => rpc.getBalance({ address: recipient }),
    checkpoint: `.local/${job}-${walletId}-${recipient.toLowerCase()}.json`,
    approval: approve,
  });
}
