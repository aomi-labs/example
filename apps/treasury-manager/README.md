# Keep an operating wallet funded

Run `pnpm treasury` to try the decision offline. The [fixture](fixture.ts) feeds sample responses into the real SDK. It has no network fallback.

[The job](treasury.ts) checks the operating wallet's ETH balance on Base. Below 0.001 ETH it previews a fixed 0.002 ETH transfer from a specific agent wallet. It runs once and exits. Schedule only the preview command.

## Preview with your account

Use `pnpm account` to find the agent wallet UUID. The recipient should be an operating wallet you control. The live example uses Aomi staging and **Base mainnet**, where transfers spend real ETH.

```sh
export AOMI_WALLET_ID='your-agent-wallet-uuid'
export TOP_UP_ADDRESS='your-operating-wallet-address'
pnpm treasury --live --job monday
```

Sign in when prompted. Check the recipient, effects, fees, warnings and Build price. The job saves a private Build handle under `.local/`. Run from the same directory with the same job name, wallet and recipient to resume.

## Commit and reconcile

Only run this if you intend to move funds. Replace the placeholder with the digest you reviewed. This authorizes up to 0.05 USDC in account credits for the Build, separate from the ETH and gas. Depending on wallet policy, the transfer may execute immediately or wait for approval in Aomi.

```sh
pnpm treasury --live --job monday --approve YOUR_REVIEWED_DIGEST
```

Run `pnpm treasury --live --job monday` again after approval or a connection failure. The SDK reopens a committed Build's original batch and reports its status. A pending transfer may need another check later. An expired preview requires a fresh job and review. Use one worker and keep the checkpoint until the transfer is resolved.
