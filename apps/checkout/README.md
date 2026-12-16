# Merchant-funded checkout

Run `pnpm checkout` from the repository root and open <http://127.0.0.1:3100>. The offline page shows a day pass with sample addresses. It makes no calls to Aomi, a wallet or an RPC.

## Try a Base Sepolia payment

Set `AOMI_PROJECT_KEY` in the server shell using a staging project with credits. Set `CUSTOMER` to your browser wallet address and `MERCHANT` to a different receiving address. The customer needs one test USDC and test ETH for gas on Base Sepolia.

```sh
CHECKOUT_LIVE=yes pnpm checkout
```

1. [The server](server.ts) creates one order and uses the project key to simulate the transfer. [The order checks](order.ts) require exactly one matching USDC debit and no approvals.
2. Review the addresses and fee. **Retrieve and open wallet** charges the project up to 0.05 USDC in credits, even if the customer declines to sign. The key stays on the server.
3. [The browser](index.html) checks the returned transaction against the order before requesting a signature. The merchant checks the confirmed USDC transfer on-chain independently of the Aomi purchase receipt.

If confirmation times out, **Retry verification** checks the same hash without opening the wallet or paying again. Reloading the same tab also resumes verification when session storage is available. Keep the server running.

This local demo allows one retrieval per process. If interrupted, check the wallet and project history before starting another order. A production service should authenticate buyers, persist orders and Build IDs, and enforce unique settlement hashes.

Run `pnpm exec tsx --test tests/checkout.test.ts` to exercise the SDK with offline responses, including an over-budget quote and tampered calldata.
