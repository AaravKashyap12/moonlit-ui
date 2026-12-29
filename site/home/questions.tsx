"use client";

import { Accordion, AccordionItem, AccordionPanel, AccordionTrigger } from "@/registry/moonlit/accordion";
import { REGISTRY_LIVE } from "@/site/config";
import { AGENTS } from "@/site/home/home-data";

const QUESTIONS: [id: string, question: string, answer: string][] = [
  ["free", "Is it free?", "Yes, all of it, under the MIT licence. Copy it, change it, and use it in your own work or a client’s."],
  ["phone", "Does it work on a phone?", "Yes. Every part is laid out for a small screen and sized for a thumb, not squeezed down from a desktop."],
  [
    "install",
    "How do I add a part?",
    REGISTRY_LIVE
      ? "Run its install command, or copy the source from its page. Either way the code lands in your project."
      : "Copy the source from its page, which also lists anything else it needs. An install command will follow once the registry is published.",
  ],
  [
    "agents",
    "Which coding agents can use it?",
    `Any that can read text and edit your files, such as ${AGENTS.slice(0, 3).map((a) => a.name).join(", ")} or ${AGENTS[3].name}. Each part has a request you can copy, and agents.md lists the whole library in one short file.`,
  ],
  ["needs", "What does my project need?", "React and Tailwind CSS. Most parts are built on Base UI and some use Motion; each page says which."],
  ["look", "Can I change how it looks?", "Yes. Colour, type and timing come from a small set of variables. Change those and every part follows, or edit any part directly."],
];

/** The library's own accordion, set large on the page and answering the usual questions. */
export function Questions() {
  return (
    <section id="questions" aria-labelledby="questions-title" className="relative scroll-mt-16">
      <div className="mx-auto w-full max-w-[840px] px-6 pt-20 pb-24 sm:px-10 lg:pt-28 lg:pb-32">
        <h2 id="questions-title" className="display text-center text-[clamp(44px,6vw,88px)]">
          Before you ask
        </h2>
        <Accordion variant="flush" defaultValue={["free"]} className="mt-12 border-transparent lg:mt-16">
          {QUESTIONS.map(([id, question, a]) => (
            <AccordionItem key={id} value={id} className="border-foreground/14">
              <AccordionTrigger className="font-editorial font-normal group-data-[variant=flush]/accordion:py-5 group-data-[variant=flush]/accordion:text-[23px] group-data-[variant=flush]/accordion:leading-8 group-data-[variant=flush]/accordion:tracking-[-0.012em] sm:group-data-[variant=flush]/accordion:text-[27px]">
                {question}
              </AccordionTrigger>
              <AccordionPanel>
                <p className="lede max-w-[52ch] pb-4 text-muted-foreground">{a}</p>
              </AccordionPanel>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
}
