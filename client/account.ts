import { Aomi, bearer } from "@aomi-labs/client";
import { signedIn } from "./oauth.ts";

const token = process.env.AOMI_ACCOUNT_TOKEN;
const aomi = token
  ? new Aomi({ baseUrl: "https://staging.aomi.chat", auth: bearer(token) })
  : signedIn();
const { wallets, pause_all } = await aomi.account.wallets.agentWallets();
console.log("All wallets paused", pause_all);
console.table(
  wallets.map(({ id, addresses }) => ({
    id,
    addresses: addresses.map((a) => a.address).join(", "),
  })),
);
