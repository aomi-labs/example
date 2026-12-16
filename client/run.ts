import assert from "node:assert/strict";
import { Aomi } from "@aomi-labs/client";

const aomi = new Aomi();
const result = await aomi.run({
  program: `token=$(evm_get_contract chain_id=1 address=0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48 mode="abi" auto_resolve_proxy=true)
return $token.found`,
});
assert.equal(result.value, true);
console.log("Found USDC on Ethereum");
