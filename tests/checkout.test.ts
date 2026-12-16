import assert from "node:assert/strict";
import test from "node:test";
import { Aomi, projectKey } from "@aomi-labs/client";
import {
  pad,
  toEventSelector,
  toHex,
  zeroAddress,
  zeroHash,
  type TransactionReceipt,
} from "viem";
import { order, paid, quote } from "../apps/checkout/order.ts";

const invoice = order(
  "0x1111111111111111111111111111111111111111",
  "0x2222222222222222222222222222222222222222",
);
const { sender, recipient, amount, tx } = invoice;
const debit = {
  chainId: tx.chain,
  account: sender,
  counterparty: recipient,
  direction: "out",
  amount,
  standard: "erc20",
  asset: tx.to,
};
const payment = {
  chain_id: tx.chain,
  from: sender,
  to: tx.to,
  data: tx.data,
  value: tx.value,
};

function merchant(preview = {}, transactions = [payment]) {
  const key = "aomi_pk_" + "a".repeat(64);
  const requests: Request[] = [];
  const build = { id: "bld_" + "a".repeat(32), digest: "b".repeat(64) };
  const client = new Aomi({
    auth: projectKey(key),
    fetch: async (input, init) => {
      const request = new Request(input, init);
      assert.equal(request.headers.get("authorization"), "Bearer " + key);
      requests.push(request);
      if (request.url.endsWith("/run"))
        return Response.json({
          builds: [
            {
              ...build,
              sender,
              state: "ready",
              chain: `evm:${tx.chain}`,
              txs: [{ id: 1 }],
              price: { asset: "USDC", amount_atomic: "21000" },
              policy: { passes: true },
              effects: { balances: [debit], approvals: [] },
              ...preview,
            },
          ],
        });
      return Response.json({
        ...build,
        txs: transactions,
        receipt: { purchased_at: 1 },
      });
    },
  });
  return { client, requests };
}

test("quote first, then charge only the reviewed Build price to the project", async () => {
  const { client, requests } = merchant({ warnings: ["Execution gas only"] });

  const offer = await quote(client, invoice);
  assert.equal(offer.fee, "0.021");
  assert.deepEqual(offer.warnings, ["Execution gas only"]);
  assert.equal(requests.length, 1);
  assert.equal(requests[0].headers.get("idempotency-key"), invoice.id);
  assert.equal((await requests[0].json()).sender, sender);
  assert.deepEqual(await offer.retrieve(), payment);
  assert.match(requests[1].url, /\/retrieve$/);
  assert.deepEqual(await requests[1].json(), {
    digest: offer.digest,
    max_price_atomic: "21000",
  });
});

test("reject a different payment, an approval or a price over the cap before spending", async () => {
  for (const preview of [
    { sender: recipient },
    { chain: "evm:1" },
    { policy: { passes: false } },
    { effects: { balances: [debit], approvals: [{}] } },
    {
      effects: {
        balances: [{ ...debit, counterparty: zeroAddress }],
        approvals: [],
      },
    },
    { effects: { balances: [{ ...debit, amount: "2" }], approvals: [] } },
    { price: { asset: "USDC", amount_atomic: "50001" } },
  ]) {
    const { client, requests } = merchant(preview);
    await assert.rejects(
      async () => (await quote(client, invoice)).retrieve(),
      /Simulation|price_above_limit/,
    );
    assert.equal(requests.length, 1);
  }
});

test("reject unexpected calldata and extra transactions before asking for a signature", async () => {
  for (const bundle of [
    [{ ...payment, data: "0x" as const }],
    [payment, payment],
  ]) {
    const { client } = merchant({}, bundle);
    const offer = await quote(client, invoice);
    await assert.rejects(offer.retrieve(), /Unexpected payment/);
  }
});

test("a successful receipt must include the exact transfer from the expected contract", () => {
  const log: TransactionReceipt["logs"][number] = {
    address: tx.to,
    topics: [
      toEventSelector("Transfer(address,address,uint256)"),
      pad(sender),
      pad(recipient),
    ],
    data: toHex(BigInt(amount), { size: 32 }),
    blockHash: zeroHash,
    blockNumber: 1n,
    logIndex: 0,
    transactionHash: zeroHash,
    transactionIndex: 0,
    removed: false,
  };
  const receipt = {
    from: sender,
    to: log.address,
    status: "success" as const,
    logs: [log],
  };
  assert.ok(paid(invoice, receipt));
  assert.ok(!paid(invoice, { ...receipt, status: "reverted" }));
  assert.ok(
    !paid(invoice, { ...receipt, logs: [{ ...log, address: zeroAddress }] }),
  );
  assert.ok(
    !paid(invoice, {
      ...receipt,
      logs: [{ ...log, data: toHex(1, { size: 32 }) }],
    }),
  );
});
