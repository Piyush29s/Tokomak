import "./landing.css";

import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  ChartNoAxesColumn,
  Cpu,
  DatabaseZap,
  GitFork,
  Layers3,
  Plus,
  Share2,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { getAllProviders, getModelsByProvider } from "@/lib/catalogue";

const providers = getAllProviders().filter((p) => getModelsByProvider(p.id).length > 0);
const count = providers.reduce((sum, p) => sum + getModelsByProvider(p.id).length, 0);
const features = [
  {
    icon: Cpu,
    name: "Model optimization",
    copy: "Compare lower-cost models that meet your task, quality and context requirements.",
  },
  {
    icon: DatabaseZap,
    name: "Prompt caching",
    copy: "Estimate when reusing common instructions pays off after cache writes and reads.",
  },
  {
    icon: Layers3,
    name: "Batch processing",
    copy: "Price requests that can wait up to 24 hours at published batch rates.",
  },
  {
    icon: GitFork,
    name: "Intelligent routing",
    copy: "Test a split between simple and complex requests while keeping your quality floor.",
  },
  {
    icon: ChartNoAxesColumn,
    name: "Cost breakdown",
    copy: "See current and optimized monthly spend alongside estimated annual savings.",
  },
  {
    icon: Share2,
    name: "Shareable reports",
    copy: "Save an analysis and share a link with your team to review trade-offs together.",
    planned: true,
  },
];
const steps = [
  [
    "Describe your workload",
    "Select your model and task. Enter request volume, token counts and quality needs.",
  ],
  [
    "Compare strategies",
    "Tokomak prices eligible alternatives, caching, batching and routing without counting savings twice.",
  ],
  [
    "Review your savings",
    "Compare your current spend with the optimized estimate and check your projected annual savings.",
  ],
];
const questions = [
  [
    "How accurate are the cost estimates?",
    "Tokomak applies published text-token rates to your usage averages. Prompt length, cache hits and the timing of requests can change the actual bill. Estimates exclude taxes, custom contracts and tool fees.",
  ],
  [
    "Which AI providers are supported?",
    `You can compare ${count} models across ${providers.map((p) => p.name).join(", ")}. The methodology lists each provider’s pricing source.`,
  ],
  [
    "How are cheaper models recommended?",
    "We check task-specific quality, context window, output limits and availability before comparing complete strategies. You should evaluate any proposed switch on real examples.",
  ],
  [
    "Does Tokomak store my information?",
    "Manual drafts stay in this browser when local storage is available. Reset clears them. Calculations run locally. Optional AI extraction sends your description to Tokomak and, when enabled, Google Gemini.",
  ],
  [
    "Is Tokomak free to use?",
    "Yes. You can run the optimizer without an account, API key or payment details.",
  ],
];

function StartLink() {
  return (
    <Link href="/optimizer" className="button primary">
      Optimize My Workload <ArrowRight size={19} />
    </Link>
  );
}

function Reactor() {
  return (
    <div className="reactor" aria-hidden="true">
      <svg className="orbit" viewBox="0 0 700 650" fill="none" stroke="#93939f">
        <g transform="rotate(-32 354 320)" opacity=".5">
          <ellipse cx="354" cy="320" rx="401" ry="260" strokeWidth=".65" />
          <ellipse
            cx="354"
            cy="320"
            rx="410"
            ry="269"
            strokeWidth="4"
            strokeDasharray="1 10"
          />
          <ellipse
            cx="354"
            cy="320"
            rx="452"
            ry="299"
            strokeWidth=".7"
            strokeDasharray="4 7"
          />
          <ellipse
            cx="354"
            cy="320"
            rx="402"
            ry="260"
            stroke="#ef3037"
            strokeWidth="2"
            strokeDasharray="80 520 38 220 130 420"
          />
        </g>
        <path d="M-4 322H710M353 6v630" opacity=".36" strokeDasharray="3 7" />
        <path d="M27 247h14m-7 -7v14m590 159h14m-7 -7v14M362 42h14m-7 -7v14M86 498h14m-7 -7v14" />
      </svg>
      <Image
        alt=""
        src="/reactor.webp"
        width={1254}
        height={1254}
        sizes="(max-width: 760px) 91vw, 48vw"
        preload
      />
      <svg viewBox="0 0 700 650" className="annotations" fill="none">
        <path d="M32 119h123l49 49M479 489l55 55h152" stroke="#aaaab3" strokeWidth="1" />
        {[
          [204, 168],
          [479, 489],
        ].map(([x, y]) => (
          <g key={x}>
            <circle cx={x} cy={y} r="8" fill="#12090bc9" stroke="#fc3846" />
            <circle cx={x} cy={y} r="3.5" fill="#ff3748" />
          </g>
        ))}
        <text x="32" y="106">
          Token input
        </text>
        <text x="686" y="570" textAnchor="end">
          Optimized output
        </text>
      </svg>
    </div>
  );
}

export default function Home() {
  return (
    <>
      <section className="hero grid-surface">
        <div className="shell hero-inner">
          <div className="hero-copy">
            <p className="eyebrow">LLM Cost Optimizer</p>
            <h1>
              Maximize
              <br /> intelligence.
              <br /> <span>Minimize cost.</span>
            </h1>
            <p className="intro">
              Analyze your LLM workloads, find unnecessary API spend, and compare ways to
              cut costs without compromising quality.
            </p>
            <div className="actions">
              <StartLink />
              <a className="button" href="#how-it-works">
                How It Works <ArrowDown size={18} />
              </a>
            </div>
          </div>
          <Reactor />
        </div>
      </section>
      <section className="providers" aria-label="Supported providers">
        <div className="shell provider-row">
          <p className="technical">
            Supported
            <br /> providers
          </p>
          <ul>
            {providers.map((p) => (
              <li key={p.id} data-brand={p.id}>
                {p.name}
              </li>
            ))}
          </ul>
        </div>
      </section>
      <section className="shell landing-section">
        <p className="eyebrow">Capabilities</p>
        <h2>Control your LLM spend</h2>
        <div className="feature-grid">
          {features.map(({ icon: Icon, name, copy, planned }) => (
            <article key={name} className="panel">
              <div className="flex items-center justify-between">
                <Icon size={29} strokeWidth={1.65} />
                {planned && (
                  <Badge variant="outline" className="rounded-sm font-mono uppercase">
                    Planned
                  </Badge>
                )}
              </div>
              <h3>{name}</h3>
              <p>{copy}</p>
            </article>
          ))}
        </div>
      </section>
      <section id="how-it-works" className="process grid-surface">
        <div className="shell landing-section">
          <p className="eyebrow">Workflow</p>
          <h2>How it works</h2>
          <ol>
            {steps.map(([name, copy], i) => (
              <li key={name}>
                <span>0{i + 1}</span>
                <h3>{name}</h3>
                <p>{copy}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
      <section className="shell landing-section trust">
        <div>
          <p className="eyebrow">Methodology</p>
          <h2>Check the math</h2>
        </div>
        <div>
          <p>
            Every estimate uses published provider pricing, task-specific quality tiers
            and deterministic calculations. See the assumptions behind cache reuse,
            request timing and routing. Actual savings will vary.
          </p>
          <Link className="text-link" href="/methodology">
            Read the methodology <ArrowUpRight size={17} />
          </Link>
        </div>
      </section>
      <section className="shell landing-section faq">
        <div>
          <p className="eyebrow">FAQ</p>
          <h2>Common questions</h2>
        </div>
        <div>
          {questions.map(([question, answer]) => (
            <details key={question}>
              <summary>
                {question}
                <Plus size={20} />
              </summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </section>
      <section className="final-cta grid-surface">
        <div className="shell">
          <div>
            <p className="eyebrow">No login required</p>
            <h2>Price your workload</h2>
          </div>
          <StartLink />
        </div>
      </section>
    </>
  );
}
