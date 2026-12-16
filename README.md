# Aomi examples

Use Aomi from [TypeScript](client/run.ts), [HTTP](http/run.sh) or [MCP](mcp/run.ts). Start with a public read, then simulate a transaction and inspect its effects before deciding who pays and who signs.

## First run

Use Node.js 22.18+ and pnpm 10. Run commands from the repository root. Until npm serves the pinned client, replace `pnpm install` with `bash scripts/install-source.sh` to build it from the merged commit.

```sh
pnpm install
pnpm code
pnpm simulate
```

`pnpm code` finds the USDC contract on Ethereum. `pnpm simulate` previews a zero-value transfer on Base. Neither needs credentials. The preview includes a Build price. You haven't paid it.

## Pick an example

| I want to…                                     | Run                                           | Source                                                                       |
| ---------------------------------------------- | --------------------------------------------- | ---------------------------------------------------------------------------- |
| Find a tool by keyword                         | `pnpm discover swap`                          | [Search](client/discover.ts)                                                 |
| Check arguments against a tool schema          | `pnpm read`                                   | [Base block number](client/read.ts)                                          |
| Run the same program three ways                | `pnpm code` · `bash http/run.sh` · `pnpm mcp` | [SDK](client/run.ts) · [curl and jq](http/run.sh) · [MCP client](mcp/run.ts) |
| Stream tool steps and continue a conversation  | `pnpm chat`                                   | [Guest chat](client/chat.ts)                                                 |
| Preview a transfer                             | `pnpm simulate`                               | [Inspect a Build](client/simulate.ts)                                        |
| Restore a Build and retry the original run     | `pnpm recover`                                | [Recovery](client/recover.ts)                                                |
| Inspect an x402 payment offer                  | `pnpm retrieve`                               | [External wallet](client/retrieve.ts)                                        |
| List my staging agent wallets                  | `pnpm account`                                | [Device OAuth](client/oauth.ts) · [REST bearer](client/account.ts)           |
| Use chat and code in the same signed-in thread | `AOMI_WALLET_ID=your-id pnpm thread`          | [Pinned wallet](client/thread.ts)                                            |

Chat and code return zero or more Builds. Use `singleBuild()` when you expect exactly one. Display the effects, warnings, fees and available actions before checkout. Keep anonymous handles private. A capability can authorize access to the whole run.

## Build an app

- [Wallet copilot](apps/wallet-copilot) · `pnpm wallet` opens a guest app. Enter an address, then compare chat and a form using the same Build review.
- [Merchant checkout](apps/checkout) · `pnpm checkout` serves an offline day pass. In testnet mode the merchant pays for retrieval and the customer signs a USDC transfer.
- [Treasury manager](apps/treasury-manager) · `pnpm treasury` previews a scheduled refill offline. Its live mode uses a staging account and **real Base mainnet ETH**. It requires the reviewed digest to commit.
- [Extend the copilot](extend) · Give a custom agent a reusable vault package, restrict withdrawals to the wallet and check the package locally with the Aomi CLI.

## Credentials and spending

The public examples need no key. Guest chat may use model quota. Signing in does not waive a priced Build's fee. Network gas is separate.

- **Device OAuth** saves staging grants under `.local/`. To list wallets with an existing staging REST token, set `AOMI_ACCOUNT_TOKEN` for `pnpm account`. An MCP token belongs to the MCP connection.
- **Project keys** stay on the checkout server. They can fund retrieval for an external sender. Only the customer's wallet signs.
- **x402** requires a separate opt-in. `pnpm retrieve --pay` can spend up to 0.05 USDC on a new Build. Supply a dedicated payer key in `PAYER_KEY` and independently verified payment terms in `NETWORK` (CAIP-2), `ASSET` and `PAY_TO`. This signs a payment authorization and retrieves unsigned transactions. It never broadcasts the transfer.

## Verify

`pnpm check` type-checks every example and runs offline tests against the installed SDK. `pnpm build` bundles the browser app. `pnpm smoke` uses curl, jq and the public endpoints sequentially, with no paid actions. The scheduled workflow runs the same smoke checks and `pnpm staging` for a testnet checkout preview.

See the [integration guide](https://aomi.dev/docs/integrate/client-sdk), [headless SDK consumers](https://github.com/aomi-labs/aomi/tree/main/examples/headless) and [Rust package examples](https://github.com/aomi-labs/aomi-sdk/tree/main/examples).
