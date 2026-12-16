import { Aomi } from "@aomi-labs/client";

const aomi = new Aomi();
const tool = await aomi.tools.get("evm_get_context");
const { value } = await aomi.call(tool, {
  chain_id: 8453,
  topic: "Check Base network",
});
if (value && typeof value === "object" && "block_number" in value) {
  console.log("Base block", value.block_number);
} else {
  throw new Error("Expected a Base block number");
}
