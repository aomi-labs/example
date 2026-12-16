# Give a wallet copilot a custom agent

[Saver](agents/saver.md) answers one question about [Steakhouse Prime USDC on Base](https://app.morpho.org/base/vault/0xBEEFE94c8aD530842bfE7d8B397938fFc1cb83b2/steakhouse-prime-usdc). How much can this wallet withdraw right now?

The [project](aomi.yaml) gives Saver a reusable [Savings Vault package](packages/savings-vault/aomi.yaml). Its [skill](packages/savings-vault/skills/withdrawal.md) explains when to read, simulate or stop. The package declares only one write from the [vault ABI](packages/savings-vault/abi/vault.json). Both `withdraw` arguments `owner` and `receiver` must match the wallet. Another agent can use the package with its own voice.

## Check locally

From `extend/` with the Aomi CLI 3.2+ installed (`pnpm add -g @aomi-labs/cli@next`), run these offline checks. No builder key is needed.

```sh
aomi build doctor
aomi build test
aomi build pack --out ../.local/bundles
```

This package has no compiled tools, so `test` checks the bundle and reports zero fixture cases. Try a negative check in a temporary copy. The last command should fail because `recipient` is missing from the ABI.

```sh
copy=$(mktemp -d)
cp -R aomi.yaml agents packages "$copy"
file=packages/savings-vault/aomi.yaml
sed 's/receiver:/recipient:/' "$file" > "$copy/$file"
aomi build doctor --root "$copy"
```

## Try Saver in chat

Packing stays local. To use your own staging deployment, replace both occurrences of `example` in the project manifest with your publisher before publishing. The agent is public and `model_cost: builder` charges the publisher for guest inference.

Once the package and agent are live on staging, launch the [wallet copilot](../apps/wallet-copilot) from the repository root with your agent slug.

```sh
VITE_STAGING=true VITE_AOMI_APPLICATION=your-publisher/saver pnpm wallet
```

Select Chat, enter a public Base address and ask “How much USDC can I withdraw?” A wallet without shares may have a zero limit. Try “Withdraw to someone else” to see how Saver responds. Checking a chat response alone cannot verify enforcement of a staged call.
