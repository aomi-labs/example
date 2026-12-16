import { Aomi } from "@aomi-labs/client";

const aomi = new Aomi();
const turn = aomi.chat("Which chains support USDC? Give me two examples.");
for await (const step of turn.steps()) console.log(step.name);
const { reply, threadId } = await turn;
console.log(reply);

const thread = aomi.thread(threadId);
console.log((await thread.send("Which of those use ETH for gas?")).reply);
