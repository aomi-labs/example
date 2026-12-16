import { Aomi, oauth } from "@aomi-labs/client";
import { fileGrants } from "@aomi-labs/client/node";

export function signedIn() {
  return new Aomi({
    baseUrl: "https://staging.aomi.chat",
    auth: oauth({
      clientName: "Aomi examples",
      store: fileGrants(".local/staging-grants.json"),
      onCode({ url, code }) {
        console.log("Approve at", url, "with code", code);
      },
    }),
  });
}
