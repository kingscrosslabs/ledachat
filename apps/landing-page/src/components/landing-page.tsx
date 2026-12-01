import { ArrowRight, AtSign, BarChart3, Bot, Check, ChevronDown, CirclePause, Download, FileCode2, KeyRound, Link2, Mail, MessageCircle, MessageSquareReply, MessagesSquare, MousePointerClick, Repeat2, Server, Send, ShieldCheck, Shuffle, Smartphone, UserCheck, X } from "lucide-react";
import type { IconType } from "react-icons";
import { AiFillOpenAI } from "react-icons/ai";
import { RiGrokAiFill } from "react-icons/ri";
import { SiClaude, SiPerplexity } from "react-icons/si";

import { CursorLogo } from "@adeli-chat/ui/brand/cursor-logo";
import { FREE_LIVE_AUTOMATIONS, PRO_MONTHLY_DOLLARS } from "@adeli-chat/ui/billing/plans";
import { Badge } from "@adeli-chat/ui/components/badge";
import { buttonVariants } from "@adeli-chat/ui/components/button";
import { ADELI_LINKS, APP_URL, CONTACT_EMAIL, GITHUB_URL } from "@/lib/links";
import { cn } from "@adeli-chat/ui/lib/utils";

import { HeroPreview } from "./hero-preview";
import { JsonLd } from "./json-ld";
import { HOVER_BORDER, HOVER_UNDERLINE, SiteFooter, StartFree, SiteHeader, TITLE_UNDERLINE } from "./site-chrome";
import { SamplePrompts } from "./sample-prompts";
import { WaitlistHashRedirect } from "./start-free";

/** Free plan size, shown in the hero, Options and FAQ. One place to change it. */
const FREE_AUTOMATIONS = FREE_LIVE_AUTOMATIONS;

/** "Adeli", linked with the UTM for this spot on the page (docs/brand.md section 6). */
function AdeliLink({ spot, children = "Adeli" }: { spot: keyof typeof ADELI_LINKS; children?: React.ReactNode }) {
  return <a href={ADELI_LINKS[spot]} target="_blank" rel="noreferrer" className={cn("font-medium text-link", HOVER_UNDERLINE)}>{children}</a>;
}

export function LandingPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <JsonLd faqs={faqs} />
      <SiteHeader />
      <WaitlistHashRedirect />
      <main>
        <Hero />
        <OfficialStrip />
        <HowItWorks />
        <AskClaude />
        <Features />
        <Comparison />
        <WhyWeBuilt />
        <Options />
        <OfficialApi />
        <Faq />
        <FinalCta />
      </main>
      <SiteFooter />
    </div>
  );
}

function Section({ id, className, children }: { id?: string; className?: string; children: React.ReactNode }) {
  return (
    <section id={id} className={cn("scroll-mt-16 border-t px-4 py-16 sm:px-6 md:py-20", className)}>
      <div className="mx-auto max-w-5xl">{children}</div>
    </section>
  );
}

function SectionHeading({ title, lead }: { title: string; lead?: string }) {
  return (
    <div className="mx-auto mb-10 max-w-2xl text-center">
      <h2 className={cn("text-2xl font-semibold tracking-tight text-balance md:text-3xl", TITLE_UNDERLINE)}>{title}</h2>
      {lead ? <p className="mt-3 text-base text-foreground">{lead}</p> : null}
    </div>
  );
}

function Hero() {
  return (
    <section className="px-4 pt-14 pb-16 sm:px-6 md:pt-20">
      <div className="mx-auto grid max-w-5xl items-center gap-12 md:grid-cols-[1.1fr_1fr]">
        <div>
          <Badge className="mb-5 h-6 border-highlight bg-transparent px-2.5 font-bold text-foreground">Free and open source</Badge>
          <h1 className="text-4xl font-semibold tracking-tight text-balance md:text-5xl">Turn Instagram comments into DMs, for free</h1>
          <p className="mt-5 max-w-xl text-lg text-foreground">
            Comment-to-DM workflow, with an MCP. Free &amp; open source.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <StartFree />
          </div>
        </div>
        <HeroPreview />
      </div>
    </section>
  );
}

function OfficialStrip() {
  return (
    <div className="border-t bg-muted px-4 py-4 sm:px-6">
      <p className="mx-auto flex max-w-5xl items-center justify-center gap-2.5 text-center text-sm text-foreground">
        <ShieldCheck className="size-4 shrink-0 text-link" aria-hidden />
        <span>Runs on Instagram&apos;s official API through <AdeliLink spot="officialStrip" />, a Meta Tech Provider. No passwords, no scraping, no browser bots.</span>
      </p>
    </div>
  );
}

function HowItWorks() {
  const steps = [
    { title: "Someone comments your keyword", body: "On a post, a reel, or whatever you publish next. Story replies work too." },
    { title: "LedaChat replies and sends a DM", body: "A public reply goes under their comment, and a DM with a button lands in their inbox." },
    { title: "They tap and get your link", body: "Want the lead? Ask for their email before the link goes out." },
  ];
  return (
    <Section id="how-it-works">
      <SectionHeading title="How it works" />
      <ol className="grid gap-4 md:grid-cols-3">
        {steps.map((step, index) => (
          <li key={step.title} className={cn("rounded-xl border bg-card p-5", HOVER_BORDER)}>
            <span className="flex size-7 items-center justify-center rounded-md bg-secondary text-sm font-semibold text-secondary-foreground">{index + 1}</span>
            <h3 className="mt-4 text-base font-semibold">{step.title}</h3>
            <p className="mt-1.5 text-sm text-foreground">{step.body}</p>
          </li>
        ))}
      </ol>
    </Section>
  );
}

const ASSISTANTS: Array<{ name: string; icon: IconType | typeof CursorLogo; tile: string }> = [
  { name: "Claude", icon: SiClaude, tile: "#D97757" },
  { name: "ChatGPT", icon: AiFillOpenAI, tile: "#0F0F0F" },
  { name: "Cursor", icon: CursorLogo, tile: "#141414" },
  { name: "Perplexity", icon: SiPerplexity, tile: "#1F7A8C" },
  { name: "Grok Bot", icon: RiGrokAiFill, tile: "#000000" },
];

const CONVERSATION: Array<{ from: "you" | "claude"; text: string }> = [
  { from: "you", text: "Set up a comment to DM on my latest reel. When someone comments GUIDE, send them my AI guide link." },
  { from: "claude", text: "Done. \"AI guide\" is ready on your latest reel, with the keyword GUIDE, a public reply and a DM with your link. Should I put it live?" },
  { from: "you", text: "Yes. And pause the one on last week's carousel." },
  { from: "claude", text: "\"AI guide\" is live and the carousel automation is paused." },
];

function AskClaude() {
  return (
    <Section id="mcp" className="bg-muted">
      <div className="mx-auto mb-10 max-w-2xl text-center">
        <h2 className={cn("text-2xl font-semibold tracking-tight text-balance md:text-3xl", TITLE_UNDERLINE)}>Create automations with AI</h2>
        <p className="mt-3 text-base text-foreground">Ask your favorite AI agent to set up your automation for you</p>
        <ul className="mt-6 flex flex-wrap justify-center gap-3" aria-label="Works with">
          {ASSISTANTS.map(({ name, icon: Icon, tile }) => (
            <li key={name} className="flex items-center gap-2 rounded-lg border bg-card py-1.5 pr-3 pl-1.5 text-sm font-medium">
              <span className="flex size-6 items-center justify-center rounded-md text-white" style={{ backgroundColor: tile }}><Icon className="size-3.5" /></span>
              {name}
            </li>
          ))}
        </ul>
        <p className="mt-5 text-sm text-foreground">
          Add this MCP server to your agent and sign in: <code className="rounded-md border bg-card px-1.5 py-0.5 font-mono text-[0.82rem]">{`${APP_URL}/mcp`}</code>
        </p>
        <p className="mt-2 text-sm text-foreground">
          <a href="/docs/mcp" className={cn("font-medium text-link", HOVER_UNDERLINE)}>Setup guide for Claude, Claude Code, Codex and Cursor</a>
        </p>
      </div>
      <div className="grid items-start gap-6 md:grid-cols-[1fr_1.15fr]">
        <SamplePrompts />
        <figure className="rounded-xl border bg-card">
          <figcaption className="flex items-center gap-2 border-b px-4 py-2.5 text-xs text-foreground">
            <MessagesSquare className="size-3.5" aria-hidden /> Example conversation in Claude
          </figcaption>
          <div className="space-y-3 p-4">
            {CONVERSATION.map((message, index) => (
              <div key={index} className={cn("flex", message.from === "you" ? "justify-end" : "justify-start")}>
                <p className={cn("max-w-[85%] rounded-xl px-3.5 py-2.5 text-sm", message.from === "you" ? "bg-secondary text-secondary-foreground" : "border bg-background")}>{message.text}</p>
              </div>
            ))}
          </div>
        </figure>
      </div>
    </Section>
  );
}

const FEATURES = [
  { icon: AtSign, title: "Keyword triggers" },
  { icon: MessageCircle, title: "Any-comment triggers" },
  { icon: Repeat2, title: "One post, next post or every post" },
  { icon: MessagesSquare, title: "Story replies" },
  { icon: MessageSquareReply, title: "Public comment replies" },
  { icon: Shuffle, title: "Random reply variations" },
  { icon: MousePointerClick, title: "DMs with a button" },
  { icon: Link2, title: "Link delivery" },
  { icon: Mail, title: "Email capture" },
  { icon: Download, title: "Lead export to CSV" },
  { icon: Send, title: "Leads to Email Provider" },
  { icon: Smartphone, title: "Live phone preview" },
  { icon: UserCheck, title: "Once per person" },
  { icon: BarChart3, title: "Stats and tap tracking" },
  { icon: CirclePause, title: "Draft, live and pause" },
  { icon: Bot, title: "MCP for Claude, ChatGPT, Cursor and Grok Bot" },
  { icon: KeyRound, title: "Read-only and expiring API tokens" },
  { icon: FileCode2, title: "Open source (MIT)" },
  { icon: Server, title: "Self-host on Vercel" },
];

function Features() {
  return (
    <Section id="features">
      <SectionHeading title="Features" lead="Everything a comment to DM needs" />
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map(({ icon: Icon, title }) => (
          <li key={title} className={cn("flex items-center gap-3 rounded-xl border bg-card px-4 py-3.5 text-sm font-medium", HOVER_BORDER)}>
            <Icon className="size-4 shrink-0 text-link" aria-hidden />
            {title}
          </li>
        ))}
      </ul>
    </Section>
  );
}

type Cell = true | false | string;

const COMPARISON: Array<{ label: string; adeli: Cell; manychat: Cell }> = [
  { label: "Price", adeli: `Free for ${FREE_AUTOMATIONS} automations, then $${PRO_MONTHLY_DOLLARS}/month`, manychat: "Pro from $39/month, or $29/month billed yearly" },
  { label: "Graduated pricing", adeli: "No. One flat price whether 50 or 50,000 people comment", manychat: "Yes. The price rises with your active contacts" },
  { label: "Open source", adeli: true, manychat: false },
  { label: "Self-host", adeli: true, manychat: false },
  { label: "Built-in MCP for Claude and ChatGPT", adeli: true, manychat: false },
  { label: "Comment to DM on Instagram", adeli: true, manychat: true },
  { label: "Story replies", adeli: true, manychat: true },
  { label: "Email capture", adeli: true, manychat: true },
  { label: "Push email to Email Provider (e.g. Klaviyo, Loops, etc.)", adeli: true, manychat: false },
];

function CellValue({ value }: { value: Cell }) {
  if (value === true) return <Check className="size-4 text-link" aria-label="Yes" />;
  if (value === false) return <X className="size-4 text-destructive" aria-label="No" />;
  return <span>{value}</span>;
}

function Comparison() {
  return (
    <Section id="compare">
      <SectionHeading title="LedaChat vs ManyChat" />
      <div className="overflow-x-auto rounded-xl border">
        <table className="w-full min-w-[560px] text-left text-sm">
          <thead className="bg-muted">
            <tr>
              <th scope="col" className="w-1/3 px-4 py-3 font-medium text-foreground"><span className="sr-only">Feature</span></th>
              <th scope="col" className="px-4 py-3 font-semibold">LedaChat</th>
              <th scope="col" className="px-4 py-3 font-semibold">ManyChat</th>
            </tr>
          </thead>
          <tbody>
            {COMPARISON.map((row) => (
              <tr key={row.label} className="border-t">
                <th scope="row" className="px-4 py-3 font-medium">{row.label}</th>
                <td className="bg-secondary/40 px-4 py-3"><CellValue value={row.adeli} /></td>
                <td className="px-4 py-3 text-foreground"><CellValue value={row.manychat} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Section>
  );
}

function WhyWeBuilt() {
  return (
    <Section id="why" className="bg-muted">
      <div className="mx-auto max-w-2xl">
        <h2 className={cn("text-center text-2xl font-semibold tracking-tight text-balance md:text-3xl", TITLE_UNDERLINE)}>Why we built LedaChat</h2>
        <div className="mt-8 space-y-4 text-base text-foreground">
          <p>
            I ran my Instagram on ManyChat, the biggest name in comment to DM. I upgraded to Pro at $29 a month.
            Then a bill for over $100 showed up.
          </p>
          <p>ManyChat prices by active contacts. The more people comment, the more you pay.</p>
        </div>
        <blockquote className="my-8 border-l-4 border-highlight pl-5 text-xl font-semibold tracking-tight text-foreground text-balance md:text-2xl">
          Go viral, and your bill goes viral with you.
        </blockquote>
        <div className="space-y-4 text-base text-foreground">
          <p>
            I also wanted an MCP. Every reel I post comes with a guide, and I wanted to set up each one by asking my AI agent,
            not by clicking through a flow builder.
          </p>
          <p>
            So we built <AdeliLink spot="why" />, an API for ads and social media, and used it to solve our own problem.
            LedaChat is the ManyChat replacement I wanted: one flat price, with an MCP built in.
          </p>
        </div>
        <p className="mt-8 text-sm font-medium text-foreground">Mika Reyes, co-founder</p>
      </div>
    </Section>
  );
}

function Options() {
  const options: Array<{ name: string; price: string; period: string; points: React.ReactNode[]; action: React.ReactNode; featured: boolean }> = [
    {
      name: "Free",
      price: "$0",
      period: "forever",
      points: [`${FREE_AUTOMATIONS} live automations`, "Access to all features", "MCP access for AI agents", "LedaChat branding in the last DM"],
      action: <StartFree size="lg" className="w-full" />,
      featured: true,
    },
    {
      name: "Pro",
      price: `$${PRO_MONTHLY_DOLLARS}`,
      period: "per month",
      points: ["Everything in Free", "Unlimited automations", "Remove branding", "DM people who commented before you went live"],
      action: <StartFree variant="outline" className="w-full" />,
      featured: false,
    },
    {
      name: "Self-host",
      price: "Free",
      period: "MIT license",
      points: ["Unlimited automations", "Deploy to Vercel in a few steps", <>Bring your <AdeliLink spot="options" /> API key. Adeli&apos;s free plan covers your own account</>],
      action: (
        <a href={GITHUB_URL} target="_blank" rel="noreferrer" className={cn(buttonVariants({ size: "lg", variant: "outline" }), "w-full")}>
          Get the code <ArrowRight data-icon="inline-end" />
        </a>
      ),
      featured: false,
    },
  ];
  return (
    <Section id="pricing">
      <SectionHeading title="Pricing" lead="Use the hosted version, or run your own copy." />
      <div className="grid gap-4 md:grid-cols-3">
        {options.map((option) => (
          <div key={option.name} className={cn("flex flex-col rounded-xl border bg-card p-5", HOVER_BORDER, option.featured && "border-2 border-highlight")}>
            <h3 className="text-base font-semibold">{option.name}</h3>
            <p className="mt-3"><span className="text-3xl font-semibold tracking-tight">{option.price}</span> <span className="text-sm text-foreground">{option.period}</span></p>
            <ul className="mt-5 flex-1 space-y-2.5 text-sm">
              {option.points.map((point, index) => <li key={index} className="flex gap-2.5"><Check className="mt-0.5 size-4 shrink-0 text-link" aria-hidden /><span>{point}</span></li>)}
            </ul>
            <div className="mt-6">{option.action}</div>
          </div>
        ))}
      </div>
    </Section>
  );
}

function OfficialApi() {
  return (
    <Section id="official" className="bg-muted">
      <div className="mx-auto max-w-2xl text-center">
        <h2 className={cn("text-2xl font-semibold tracking-tight text-balance md:text-3xl", TITLE_UNDERLINE)}>Built on Instagram&apos;s official API</h2>
        <p className="mt-3 text-base text-foreground">
          LedaChat connects through <AdeliLink spot="officialApi" />, a Meta Tech Provider. You log in with Instagram, and we never see your password.
        </p>
      </div>
      <div className="mx-auto mt-8 max-w-md">
        <a href={ADELI_LINKS.officialApiDocs} target="_blank" rel="noreferrer" className="group block rounded-xl border bg-card p-5 transition hover:border-highlight">
          <span className="text-xs font-medium text-foreground">Powered by</span>
          <span className="mt-2 flex items-center gap-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/adeli-logo.png" alt="" className="size-7 rounded-md" />
            <span className="text-lg font-semibold tracking-tight">Adeli</span>
          </span>
          <p className="mt-3 text-sm text-foreground">Building features like this for your own customers? LedaChat runs on the Adeli API.</p>
          <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-link">See the Adeli API <ArrowRight className="size-4 transition group-hover:translate-x-0.5" aria-hidden /></span>
        </a>
      </div>
    </Section>
  );
}

/**
 * The FAQ, one source for the visible section, the FAQPage JSON-LD and llms.txt.
 * `answer` is what the page shows; `text` is the same answer as plain text, word for word.
 */
export type FaqItem = { question: string; answer: React.ReactNode; text: string };

export const faqs: FaqItem[] = [
  {
    question: "Is this allowed by Instagram?",
    answer: <>Yes. LedaChat uses Instagram&apos;s official API through <AdeliLink spot="faq" />, a Meta Tech Provider, and only messages people who commented or replied to your story first.</>,
    text: "Yes. LedaChat uses Instagram's official API through Adeli, a Meta Tech Provider, and only messages people who commented or replied to your story first.",
  },
  {
    question: "What account do I need?",
    answer: "An Instagram professional account (Business or Creator). Switching is free in Instagram's settings.",
    text: "An Instagram professional account (Business or Creator). Switching is free in Instagram's settings.",
  },
  {
    question: "Do I need an Adeli account?",
    answer: <>Not for the hosted version. To self-host, you need an <AdeliLink spot="faq" /> API key, and Adeli&apos;s free plan covers your own account.</>,
    text: "Not for the hosted version. To self-host, you need an Adeli API key, and Adeli's free plan covers your own account.",
  },
  {
    question: "What happens at the free limit?",
    answer: `Your ${FREE_AUTOMATIONS} live automations keep running. Pause one to start another.`,
    text: `Your ${FREE_AUTOMATIONS} live automations keep running. Pause one to start another.`,
  },
  {
    question: "Does it work on Facebook or TikTok?",
    answer: <>Right now, it works on Instagram only. If you want it on Facebook or TikTok, send us a feature request at <a href={`mailto:${CONTACT_EMAIL}`} className={cn("font-medium text-link", HOVER_UNDERLINE)}>{CONTACT_EMAIL}</a>.</>,
    text: `Right now, it works on Instagram only. If you want it on Facebook or TikTok, send us a feature request at ${CONTACT_EMAIL}.`,
  },
  {
    question: "Why use LedaChat over ManyChat?",
    answer: (
      <>
        A couple of reasons:
        <ul className="mt-2 list-disc space-y-1.5 pl-5">
          <li>We offer an MCP, so you can ask Claude, ChatGPT or others to set up your automations for you. Better yet, turn them into skills.</li>
          <li>We do <strong className="font-semibold text-foreground">not</strong> charge by active contact, which racks up your bill when a post goes viral.</li>
          <li>We offer very simple, targeted features.</li>
        </ul>
      </>
    ),
    text: "A couple of reasons: We offer an MCP, so you can ask Claude, ChatGPT or others to set up your automations for you. Better yet, turn them into skills. We do not charge by active contact, which racks up your bill when a post goes viral. We offer very simple, targeted features.",
  },
  {
    question: "Can I cancel Pro?",
    answer: "Yes. It's monthly, and you can cancel anytime.",
    text: "Yes. It's monthly, and you can cancel anytime.",
  },
];

function Faq() {
  return (
    <Section id="faq">
      <SectionHeading title="FAQ" />
      <div className="divide-y rounded-xl border bg-card">
        {faqs.map((item) => (
          <details key={item.question} className="group px-5 py-4">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold [&::-webkit-details-marker]:hidden">
              {item.question}
              <ChevronDown className="size-4 shrink-0 text-foreground transition group-open:rotate-180" aria-hidden />
            </summary>
            <div className="mt-2.5 text-sm text-foreground">{item.answer}</div>
          </details>
        ))}
      </div>
    </Section>
  );
}

function FinalCta() {
  return (
    <Section id="get-started" className="text-center">
      <h2 className={cn("text-2xl font-semibold tracking-tight md:text-3xl", TITLE_UNDERLINE)}>Your next comment could be a lead</h2>
      <p className="mt-3 text-base text-foreground">Sign up in a minute with Google. Free for {FREE_AUTOMATIONS} automations.</p>
      <div className="mt-7 flex justify-center"><StartFree /></div>
    </Section>
  );
}
