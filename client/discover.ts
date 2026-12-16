import { Aomi } from "@aomi-labs/client";

const aomi = new Aomi();
const { tools, total } = await aomi.tools.search(process.argv[2] ?? "swap", {
  limit: 5,
});
console.log(`Found ${total} tools`);
console.table(
  tools.map(({ name, description }) => ({
    name,
    description: description.slice(0, 80),
  })),
);
