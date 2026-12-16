import { Aomi, type Build } from "@aomi-labs/client";

const staging = import.meta.env.VITE_STAGING === "true";
const aomi = staging
  ? new Aomi({ baseUrl: "https://staging.aomi.chat" })
  : new Aomi();
if (staging)
  document.querySelector("header small")!.textContent = "● Staging / Guest";
const thread = aomi.thread();
const agent = import.meta.env.VITE_AOMI_APPLICATION;
const form = document.querySelector("form")!;
const button = document.querySelector("button")!;
const modes = document.querySelectorAll<HTMLInputElement>('[name="mode"]');
const sender = document.querySelector<HTMLInputElement>('[name="sender"]')!;
const to = document.querySelector<HTMLInputElement>('[name="to"]')!;
const wei = document.querySelector<HTMLInputElement>('[name="wei"]')!;
const prompt = document.querySelector("textarea")!;
const output = document.querySelector("#output")!;

function chooseMode() {
  const chat = modes[1].checked;
  document.querySelector<HTMLElement>("#code")!.hidden = chat;
  document.querySelector<HTMLElement>("#chat")!.hidden = !chat;
  to.disabled = wei.disabled = chat;
  prompt.disabled = !chat;
  button.textContent = chat ? "Send message" : "Simulate on Base";
}

modes.forEach((radio) => (radio.onchange = chooseMode));
chooseMode();

form.onsubmit = async (event) => {
  event.preventDefault();
  form.inert = true;
  button.disabled = true;
  output.textContent = "Waiting for Aomi…";
  try {
    if (modes[1].checked) {
      const turn = await thread.send(prompt.value.trim(), {
        sender: sender.value,
        target: agent ? { agent } : undefined,
      });
      turn.commits.forEach((handle) => handle.close());
      output.textContent = turn.reply;
      if (turn.state === "awaiting_approval") {
        output.append(element("p", "Approval is outside this preview."));
      }
      prompt.value = "";
      review(turn.builds);
    } else {
      const result = await aomi.tx(
        { chain: 8453, to: to.value, value: wei.value },
        { sender: sender.value },
      );
      output.replaceChildren();
      review(result.builds);
    }
  } catch (error) {
    output.textContent =
      error instanceof Error ? error.message : "Request failed.";
  } finally {
    form.inert = false;
    button.disabled = false;
  }
};

function element(tag: string, text: string) {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}

function review(builds: readonly Build[]) {
  if (!builds.length) output.append(element("p", "No Build returned."));
  for (const build of builds) {
    const card = document.createElement("article");
    const rows = document.createElement("dl");
    const row = (label: string, value: string) =>
      rows.append(element("dt", label), element("dd", value));
    row("Network", build.network ?? build.chain);
    row("Sender", build.sender ?? "Unknown");
    row(
      "Policy",
      build.policy.passes ? "Passed" : (build.policy.fix ?? "Blocked"),
    );
    row(
      "Build price",
      build.price.amount === null
        ? "Unavailable"
        : `${build.price.amount} USDC`,
    );
    for (const [action, { available, reason }] of Object.entries(
      build.actions,
    )) {
      row(
        action,
        available
          ? "Available"
          : (reason?.replaceAll("_", " ") ?? "Unavailable"),
      );
    }
    card.append(
      element(
        "strong",
        build.transactions.map((tx) => tx.summary).join(" · ") || build.id,
      ),
      rows,
    );
    for (const warning of build.warnings) card.append(element("p", warning));
    const details = document.createElement("details");
    details.append(
      element("summary", "Effects and network fees"),
      element(
        "pre",
        JSON.stringify(
          { effects: build.effects ?? null, fees: build.fees ?? null },
          null,
          2,
        ),
      ),
    );
    card.append(details);
    output.append(card);
  }
}
