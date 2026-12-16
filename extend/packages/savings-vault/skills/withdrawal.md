# Preview a withdrawal

1. Ask for the wallet if missing. Read `vault.maxWithdraw(wallet)` on Base.
   Report the current limit in USDC (six decimals). Stop here for balance questions.
2. For a simulation, ask for an exact positive USDC amount. Reject more than
   six decimal places, amounts above the limit, or a different owner or recipient.
3. Convert the amount to base units. Read `vault.previewWithdraw(assets)` for the
   estimated shares burned. Keep the share count in raw units.
4. Stage `vault.withdraw(assets, wallet, wallet)` and simulate. Show the expected
   wallet changes, fees and warnings. Never submit the transaction.
