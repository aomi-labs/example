import assert from "node:assert/strict";
import { Aomi } from "@aomi-labs/client";

const aomi = new Aomi();
const input = {
  idempotencyKey: crypto.randomUUID(),
  sender: "0x0000000000000000000000000000000000000001",
  program: `tx=$(evm_stage_tx chain_id=8453 to=0x000000000000000000000000000000000000dEaD value="0" data="0x" description="Zero-value transfer")
evm_simulate steps=$tx.steps`,
};
const build = (await aomi.run(input)).singleBuild();
// Store this handle privately with the original input. The key alone isn't enough.
const handle = build.exportHandle();
const restored = await aomi.builds.restore(handle);
console.log(restored.id, restored.state);

const retry = await aomi.run({ ...input, replay: handle });
assert.equal(retry.singleBuild().id, restored.id);
assert.equal(retry.singleBuild().digest, restored.digest);
