import { Aomi } from "@aomi-labs/client";

const aomi = new Aomi();
const result = await aomi.tx(
  { chain: 8453, to: "0x000000000000000000000000000000000000dEaD", value: "0" },
  {
    sender: process.env.SENDER ?? "0x0000000000000000000000000000000000000001",
  },
);
const build = result.singleBuild();
console.log(
  build.effects,
  build.price,
  build.policy,
  build.warnings,
  build.actions,
);
