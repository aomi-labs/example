import { Aomi, PaymentRequired, x402 } from "@aomi-labs/client";
import { viemSigner } from "@aomi-labs/client/viem";
import { createWalletClient, custom, isHex } from "viem";
import { privateKeyToAccount } from "viem/accounts";

const pay = process.argv[2] === "--pay";
const { PAYER_KEY, NETWORK, ASSET, PAY_TO } = process.env;
if (pay && (!isHex(PAYER_KEY) || !NETWORK || !ASSET || !PAY_TO))
  throw new Error("Set PAYER_KEY, NETWORK, ASSET and PAY_TO");

const aomi = new Aomi();
const result = await aomi.tx(
  { chain: 8453, to: "0x000000000000000000000000000000000000dEaD", value: "0" },
  {
    sender: process.env.SENDER ?? "0x0000000000000000000000000000000000000001",
  },
);
const build = result.singleBuild();
console.log(build.chain, build.price);

if (pay && isHex(PAYER_KEY) && NETWORK && ASSET && PAY_TO) {
  // Pin independently verified terms. Never accept arbitrary server terms.
  const account = privateKeyToAccount(PAYER_KEY);
  const evm = viemSigner(
    createWalletClient({
      account,
      transport: custom({
        async request() {
          throw new Error("Local signing only");
        },
      }),
    }),
  );
  const method = x402(
    { evm },
    { network: NETWORK, asset: ASSET, payTo: PAY_TO },
  );
  const purchase = await build.retrieve({
    payment: { method, maxPrice: "0.05" },
  });
  console.log("Unsigned transactions", purchase.transactions.length);
} else {
  try {
    await build.retrieve();
    console.log("Retrieved without a payment challenge");
  } catch (error) {
    if (!(error instanceof PaymentRequired) || !error.x402) throw error;
    const offer = JSON.parse(Buffer.from(error.x402, "base64").toString());
    console.table(offer.accepts, ["network", "asset", "payTo", "amount"]);
  }
}
