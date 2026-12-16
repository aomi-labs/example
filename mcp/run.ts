import assert from "node:assert/strict";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

const client = new Client({ name: "aomi-example", version: "1.0.0" });
const url = new URL("https://mcp.aomi.dev/");
await client.connect(new StreamableHTTPClientTransport(url));
try {
  const result = await client.callTool({
    name: "aomi_run",
    arguments: {
      program: `token=$(evm_get_contract chain_id=1 address=0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48 mode="abi" auto_resolve_proxy=true)
return $token.found`,
    },
  });
  if (result.isError) throw new Error(JSON.stringify(result.content));
  if (
    typeof result.structuredContent !== "object" ||
    !result.structuredContent ||
    !("value" in result.structuredContent)
  )
    throw new Error("Missing structured response");
  assert.equal(result.structuredContent.value, true);
  console.log("Found USDC on Ethereum");
} finally {
  await client.close();
}
