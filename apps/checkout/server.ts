import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { Aomi, projectKey } from "@aomi-labs/client";
import { createPublicClient, http, isHash } from "viem";
import { baseSepolia } from "viem/chains";
import { order, paid, quote } from "./order.ts";

const env = process.env;
const live = env.CHECKOUT_LIVE === "yes";
if (live && (!env.AOMI_PROJECT_KEY || !env.CUSTOMER || !env.MERCHANT))
  throw new Error(
    "Set AOMI_PROJECT_KEY, CUSTOMER and MERCHANT for CHECKOUT_LIVE=yes",
  );
const invoice = live
  ? order(env.CUSTOMER!, env.MERCHANT!)
  : order(
      "0x1111111111111111111111111111111111111111",
      "0x2222222222222222222222222222222222222222",
    );
const offer = live
  ? await quote(
      new Aomi({
        baseUrl: env.AOMI_BASE_URL ?? "https://staging.aomi.chat",
        auth: projectKey(env.AOMI_PROJECT_KEY!),
      }),
      invoice,
    )
  : null;

const rpc = createPublicClient({ chain: baseSepolia, transport: http() });
const start = live ? await rpc.getBlockNumber() : 0n;
const page = await readFile(new URL("index.html", import.meta.url));
const host = "127.0.0.1:3100";
let submitted = false;

createServer(async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Frame-Options", "DENY");
  if (req.headers.host !== host) return res.writeHead(403).end();
  if (req.url === "/")
    return res.writeHead(200, { "Content-Type": "text/html" }).end(page);
  if (req.url === "/order")
    return res.end(
      JSON.stringify({
        ...invoice,
        warnings: offer?.warnings,
        fee: offer?.fee,
        digest: offer?.digest,
      }),
    );

  if (
    !offer ||
    req.method !== "POST" ||
    req.headers.origin !== `http://${host}` ||
    req.headers["x-quote"] !== offer.digest
  )
    return res.writeHead(403).end();
  try {
    if (req.url === "/retrieve" && !submitted) {
      submitted = true;
      return res.end(JSON.stringify(await offer.retrieve()));
    }
    const hash = req.headers["x-hash"];
    if (
      req.url === "/verify" &&
      submitted &&
      typeof hash === "string" &&
      isHash(hash)
    ) {
      const receipt = await rpc.waitForTransactionReceipt({
        hash,
        confirmations: 2,
        timeout: 60_000,
      });
      if (receipt.blockNumber > start && paid(invoice, receipt))
        return res.end("Payment confirmed.");
    }
    res.writeHead(400).end("Order or payment mismatch.");
  } catch {
    res
      .writeHead(502)
      .end("Could not confirm. Check the project and wallet before retrying.");
  }
}).listen(3100, "127.0.0.1", () =>
  console.log(`http://${host} (${live ? "testnet" : "offline preview"})`),
);
