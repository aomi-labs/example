import type { Aomi } from "@aomi-labs/client";
import {
  encodeFunctionData,
  erc20Abi,
  getAddress,
  parseEventLogs,
  zeroAddress,
  type TransactionReceipt,
} from "viem";
import { baseSepolia } from "viem/chains";

// The merchant fixes the product, price and payout address before opening checkout.
export function order(customer: string, merchant: string) {
  const sender = getAddress(customer);
  const recipient = getAddress(merchant);
  if (sender === recipient || [sender, recipient].includes(zeroAddress))
    throw new Error("Supply two distinct, nonzero addresses");
  const amount = 1_000_000n;
  const data = encodeFunctionData({
    abi: erc20Abi,
    functionName: "transfer",
    args: [recipient, amount],
  });
  const tx = {
    chain: baseSepolia.id,
    to: "0x036CbD53842c5426634e7929541eC2318f3dCF7e" as const,
    data,
    value: "0",
  };
  return {
    id: crypto.randomUUID(),
    sender,
    recipient,
    amount: String(amount),
    tx,
  };
}

export async function quote(aomi: Aomi, invoice: ReturnType<typeof order>) {
  const { sender, recipient, amount, tx, id } = invoice;
  const result = await aomi.tx(tx, { sender, idempotencyKey: id });
  const build = result.singleBuild();
  const balances = build.effects?.balances ?? [];
  const [debit] = balances;
  if (
    !build.actions.retrieve.available ||
    build.transactions.length !== 1 ||
    build.chain !== `evm:${tx.chain}` ||
    getAddress(build.sender ?? "") !== sender ||
    build.effects?.approvals.length !== 0 ||
    balances.length !== 1 ||
    debit.direction !== "out" ||
    debit.chainId !== tx.chain ||
    debit.standard !== "erc20" ||
    getAddress(debit.asset) !== tx.to ||
    getAddress(debit.account ?? "") !== sender ||
    getAddress(debit.counterparty ?? "") !== recipient ||
    debit.amount !== amount
  )
    throw new Error("Simulation does not match the order");

  return {
    digest: build.digest,
    warnings: build.warnings,
    fee: build.price.amount,
    async retrieve() {
      const { transactions } = await build.retrieve({
        idempotencyKey: `retrieve-${id}`,
        payment: { method: "project", maxPrice: "0.05" },
      });
      const [payment] = transactions;
      if (
        transactions.length !== 1 ||
        !("chain_id" in payment) ||
        payment.chain_id !== tx.chain ||
        getAddress(payment.from) !== sender ||
        getAddress(payment.to) !== tx.to ||
        payment.value !== "0" ||
        payment.data !== tx.data
      )
        throw new Error("Unexpected payment transaction");
      return payment;
    },
  };
}

export function paid(
  invoice: ReturnType<typeof order>,
  receipt: Pick<TransactionReceipt, "status" | "from" | "to" | "logs">,
) {
  const transfers = parseEventLogs({
    abi: erc20Abi,
    eventName: "Transfer",
    logs: receipt.logs,
  });
  return (
    receipt.status === "success" &&
    getAddress(receipt.from) === invoice.sender &&
    receipt.to !== null &&
    getAddress(receipt.to) === invoice.tx.to &&
    transfers.some(
      ({ address, args }) =>
        getAddress(address) === invoice.tx.to &&
        args.from === invoice.sender &&
        args.to === invoice.recipient &&
        String(args.value) === invoice.amount,
    )
  );
}
