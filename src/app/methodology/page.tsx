import { ArrowRight, ArrowUpRight } from "lucide-react";
import Link from "next/link";

import { catalogue } from "@/data/catalogue";
import { getAllProviders } from "@/lib/catalogue";

export const metadata = {
  title: "Methodology",
  description:
    "How Tokomak evaluates model quality, prices text tokens and estimates technical savings.",
};
export default function Methodology() {
  return (
    <article className="document shell">
      <p className="eyebrow">LLM Cost Optimizer</p>
      <h1>Methodology</h1>
      <p>
        Tokomak compares the same workload across eligible models and processing
        strategies. The same inputs and pricing snapshot produce the same estimate.
      </p>
      <section>
        <h2>Published prices</h2>
        <p>
          Our catalogue uses paid text rates in USD per million tokens. The snapshot was
          checked on <time dateTime={catalogue.verifiedOn}>{catalogue.verifiedOn}</time>.
          Check current rates and access with your provider before switching.
        </p>
        <div className="sources">
          {getAllProviders().map((p) => (
            <a className="text-link" key={p.id} href={p.pricingUrl}>
              {p.name}
              <ArrowUpRight size={15} />
            </a>
          ))}
        </div>
      </section>
      <section>
        <h2>Baseline spend</h2>
        <p>
          Multiply monthly requests by average input tokens and the input rate. Repeat for
          output tokens, add the two values and divide by one million. Include billable
          reasoning in output. Annual estimates assume twelve identical months.
        </p>
        <p>
          Standard uncached rates apply to the baseline. Prompt length can determine the
          rate for the entire request. Separate short and long workloads for a better
          estimate. Time-dependent models use peak rates, which can overstate costs.
        </p>
      </section>
      <section>
        <h2>Quality constraints</h2>
        <p>
          Task ratings use model documentation, published evaluations where available and
          engineering judgment. Frontier, standard and economy describe task suitability.
          A model can earn different ratings for coding and summarisation.
        </p>
        <p>
          “Must stay frontier” accepts only frontier models. “Good enough is fine” adds
          standard models. “Cheapest that works” also permits economy models. We exclude
          insufficiently supported tasks and check published context and output limits.
          Confirm any unpublished limits and test quality with real examples.
        </p>
      </section>
      <section>
        <h2>Comparing strategies</h2>
        <p>
          We price retention, replacement and a hypothetical routing split. Both models in
          a split must meet the quality requirement. The lowest eligible technical cost
          within the current budget wins. If no plan qualifies, the baseline remains
          unchanged for review.
        </p>
        <p>
          Routing assumes 5–30% simple requests depending on task, reduced for stricter
          quality floors. The pilot uses delayable requests first. We only batch
          independent work marked as able to wait 24 hours. Completion times can vary.
        </p>
        <p>
          For an eligible matching prefix, we assume one creation per four requests within
          the shortest listed lifetime or before eviction. We account for writes, reads
          and applicable storage. Each model and processing group starts its own cache.
          Batch and cache rates combine only when documented.
        </p>
      </section>
      <section>
        <h2>Reading the estimate</h2>
        <p>
          Savings reflect the difference between the baseline and one selected plan. The
          builder excludes the fictional 20% Meterline discount. Cache hits, request mix,
          tool fees, retries, migration costs, taxes and custom contracts can change
          actual bills. Savings are estimates and cannot be guaranteed.
        </p>
        <Link className="button primary w-fit mt-8" href="/optimizer">
          Optimize My Workload <ArrowRight size={18} />
        </Link>
      </section>
    </article>
  );
}
