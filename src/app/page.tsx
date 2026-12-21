import Image from "next/image";

export default function Home() {
  return (
    <section aria-labelledby="product-name" className="hero flex w-full items-center">
      <div className="shell grid items-center gap-6 py-10 md:grid-cols-[46%_54%] md:gap-0 md:py-6">
        <div className="relative z-10">
          <p className="flex items-center gap-3 font-mono text-xs font-medium tracking-[0.15em] text-primary uppercase sm:text-sm">
            <span aria-hidden="true" className="h-px w-8 bg-primary" />
            LLM Cost Optimizer
          </p>
          <h1
            id="product-name"
            className="mt-5 text-[clamp(3.6rem,13vw,6rem)] leading-none font-semibold tracking-[-0.055em] md:text-[clamp(4rem,8.1vw,7.25rem)]"
          >
            Tokomak
          </h1>
          <p className="mt-6 max-w-[25em] text-lg leading-relaxed tracking-[-0.015em] text-balance text-muted-foreground lg:text-xl">
            Understand your LLM API spending and find ways to cut costs with smarter model
            selection, prompt caching, and batching.
          </p>
        </div>
        <Image
          src="/torus.svg"
          width={640}
          height={520}
          alt=""
          loading="eager"
          className="mx-auto w-full max-w-md object-contain md:max-h-[max(20rem,62svh)] md:max-w-none"
        />
      </div>
    </section>
  );
}
