import assert from "node:assert/strict";
import { Aomi } from "@aomi-labs/client";
import { order, quote } from "../apps/checkout/order.ts";

// Anonymous simulation only. Exercise the same policy checks as the project server.
const staging = new Aomi({
  baseUrl: process.env.AOMI_BASE_URL ?? "https://staging.aomi.chat",
});
const invoice = order(
  "0x1111111111111111111111111111111111111111",
  "0x2222222222222222222222222222222222222222",
);
const offer = await quote(staging, invoice);
assert.ok(offer.digest);
assert.ok(offer.fee);
console.log("Checkout preview", offer.fee, "USDC");
