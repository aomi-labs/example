import { Aomi, bearer } from "@aomi-labs/client";

export const walletId = "treasury";
export const recipient = "0x1111111111111111111111111111111111111111";
const sender = "0x2222222222222222222222222222222222222222";
export const preview = {
  id: "bld_" + "a".repeat(32),
  digest: "b".repeat(64),
  chain: "evm:8453",
  sender,
  signer: { address: sender, custody: "aomi", yours: true },
  state: "ready",
  policy: { passes: true },
  price: { asset: "USDC", amount_atomic: "21000", unit: "gas", rate: "1" },
  txs: [{ id: 1, kind: "transfer", summary: "Send 0.002 ETH to " + recipient }],
};

export function fixture(request?: (path: string, req: Request) => unknown) {
  return new Aomi({
    auth: bearer("offline"),
    fetch: async (input, init) => {
      const req = new Request(input, init);
      const path = new URL(req.url).pathname;
      const response = await request?.(path, req);
      if (response) return Response.json(response);
      if (path === "/v1/account/agent-wallets")
        return Response.json({
          pause_all: false,
          wallets: [
            {
              id: walletId,
              name: "Treasury",
              connections: [],
              addresses: [{ family: "evm", address: sender, wallet_id: "w_1" }],
            },
          ],
        });
      if (path === "/v1/run") return Response.json({ builds: [preview] });
      throw new Error("Unexpected request " + path);
    },
  });
}
