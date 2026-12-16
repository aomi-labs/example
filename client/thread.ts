import { signedIn } from "./oauth.ts";

const aomi = signedIn();
const { wallets, pause_all } = await aomi.account.wallets.agentWallets();
const wallet = wallets.find((w) => w.id === process.env.AOMI_WALLET_ID);
if (!wallet || pause_all)
  throw new Error("Choose an available agent wallet with AOMI_WALLET_ID");

const thread = aomi.withWallet(wallet).thread();
const answer = await thread.send(
  "Explain how a transfer on Base works. Do not prepare or submit anything.",
);
console.log(answer.reply);

const preview = await thread.run({
  idempotencyKey: crypto.randomUUID(),
  program: `tx=$(evm_stage_tx chain_id=8453 to=0x000000000000000000000000000000000000dEaD value="0" data="0x" description="Zero-value transfer")
evm_simulate steps=$tx.steps`,
});
for (const build of preview.builds)
  console.log(build.id, build.sender, build.warnings, build.actions);
