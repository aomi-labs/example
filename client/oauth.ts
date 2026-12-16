import { Aomi, oauth } from "@aomi-labs/client";
import { fileGrants } from "@aomi-labs/client/node";

export const baseUrl = process.env.AOMI_BASE_URL ?? "https://staging.aomi.chat";

export function signedIn() {
  return new Aomi({
    baseUrl,
    auth: oauth({
      clientName: "Aomi examples",
      store: fileGrants(".local/staging-grants.json"),
      onCode({ url, code }) {
        console.log("Approve at", url, "with code", code);
      },
    }),
  });
}
