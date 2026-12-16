# Wallet copilot

Run `pnpm wallet` from the repository root. The app uses the public Aomi API as a guest. No wallet connection or API key is required.

- **Code mode** calls `aomi.tx` to simulate a Base transfer. Try the zero-value example first. Paste a public sender address to see effects for that address.
- **Chat** sends the same sender and a message to `thread.send`. Follow up in the same thread, or reload for a new conversation. To try your own published staging agent, run `VITE_STAGING=true VITE_AOMI_APPLICATION=publisher/name pnpm wallet`.

Both paths pass every returned Build to [the same review function](./main.ts). The Build price is separate from network fees. Availability describes what the SDK would allow. The app never retrieves, commits, approves or signs.

Only enter public information. Vite exposes `VITE_*` values to the browser. For signed-in wallet access see the [treasury manager](../treasury-manager).
