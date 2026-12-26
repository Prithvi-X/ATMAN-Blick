import { BinduMark } from "@/components/BinduMark";
import { MirrorConsole } from "@/components/MirrorConsole";

const NOTES = [
  {
    index: "01",
    title: "No account. Local vault.",
    body: "Your dumps, Atlas, and Today's Shape live only in this browser's localStorage. No server database, no login.",
  },
  {
    index: "02",
    title: "A question, not an answer.",
    body: "ATMAN reflects the pattern back and ends with one sharp question. No lectures, no horoscope advice.",
  },
  {
    index: "03",
    title: "Ten languages, one mirror.",
    body: "English, Hinglish, Hindi, Bengali, Tamil, Telugu, Marathi, Gujarati, Kannada, Malayalam, Punjabi, and Odia.",
  },
];

export default function Home() {
  return (
    <div className="relative min-h-screen overflow-x-clip">
      <div aria-hidden="true" className="page-grid" />
      <div aria-hidden="true" className="ambient-glow" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-44 top-20 z-0 hidden h-[600px] w-[600px] text-paper/[0.035] lg:block"
      >
        <BinduMark className="animate-spin-slow h-full w-full" />
      </div>

      <header className="relative z-10 mx-auto flex w-full max-w-[1440px] items-center justify-between gap-4 border-b border-line px-6 py-5 md:px-10 lg:px-14">
        <a href="/" aria-label="ATMAN-Blick home" className="group flex items-center gap-3">
          <BinduMark className="h-7 w-7 text-paper transition-colors group-hover:text-saffron" />
          <span className="font-mono text-[11px] font-medium tracking-[0.34em] text-paper">
            ATMAN
          </span>
          <span className="rounded-full border border-saffron/30 bg-saffron/[0.08] px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.22em] text-saffron">
            Blick
          </span>
        </a>

        <div className="flex items-center gap-4 sm:gap-6">
          <span className="hidden font-mono text-[10px] uppercase tracking-[0.2em] text-faint lg:inline">
            Demo 002 · Local-first
          </span>
          <a
            href="https://withatman.in"
            target="_blank"
            rel="noreferrer"
            className="group inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.2em] text-muted transition hover:text-paper"
          >
            withatman.in
            <svg
              viewBox="0 0 12 12"
              fill="none"
              aria-hidden="true"
              className="h-3 w-3 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
            >
              <path
                d="M3 9L9 3M4.5 3H9v4.5"
                stroke="currentColor"
                strokeWidth="1.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </a>
        </div>
      </header>

      <main>
        <section className="relative z-10 mx-auto grid w-full max-w-[1440px] grid-cols-1 gap-8 px-6 pb-10 pt-10 md:px-10 md:pb-12 md:pt-14 lg:grid-cols-12 lg:gap-10 lg:px-14 lg:pb-14 lg:pt-16">
          <div className="lg:col-span-8">
            <p className="mb-5 flex items-center gap-3 font-mono text-[10px] uppercase tracking-[0.24em] text-saffron">
              <span className="h-px w-7 bg-saffron/60" />
              Daily cognitive companion / Demo 002
            </p>
            <h1 className="font-display text-[clamp(2.75rem,10.5vw,4.6rem)] leading-[0.9] tracking-[-0.03em] text-paper md:text-[clamp(4.2rem,7.4vw,6.8rem)]">
              A mirror for the
              <br />
              <em className="italic text-saffron">noise</em> in your head.
            </h1>
          </div>

          <div className="flex flex-col justify-end lg:col-span-4 lg:pb-1">
            <p className="mb-4 font-display text-[1.55rem] italic leading-none text-paper/65">
              Blick, n. — a glance inward.
            </p>
            <p className="max-w-md text-[15px] leading-[1.75] text-muted">
              Dump the day. ATMAN senses the layer, remembers the pattern, and hands back one
              grounded question — <span className="text-paper">not a lecture, not a to-do list.</span>
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 font-mono text-[10px] uppercase tracking-[0.2em] text-faint">
              <span>English</span>
              <span className="h-1 w-1 rounded-full bg-paper/20" />
              <span>हिंदी</span>
              <span className="h-1 w-1 rounded-full bg-paper/20" />
              <span>Hinglish</span>
              <span className="h-1 w-1 rounded-full bg-paper/20" />
              <span>+9 languages</span>
            </div>
          </div>
        </section>

        <MirrorConsole />

        <section
          aria-label="How ATMAN-Blick works"
          className="relative z-10 mx-auto w-full max-w-[1440px] px-6 pb-4 md:px-10 lg:px-14"
        >
          <div className="grid grid-cols-1 border-t border-line md:grid-cols-3">
            {NOTES.map((note, index) => (
              <article
                key={note.index}
                className={`py-7 md:py-8 ${
                  index > 0 ? "border-t border-line md:border-l md:border-t-0 md:pl-8" : ""
                } ${index < NOTES.length - 1 ? "md:pr-8" : ""}`}
              >
                <div className="mb-3 flex items-center gap-3 font-mono text-[10px] uppercase tracking-[0.22em] text-saffron">
                  <span>{note.index}</span>
                  <span className="h-px w-5 bg-saffron/40" />
                </div>
                <h2 className="font-display text-[1.65rem] leading-tight tracking-[-0.01em] text-paper">
                  {note.title}
                </h2>
                <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">{note.body}</p>
              </article>
            ))}
          </div>
        </section>
      </main>

      <footer className="relative z-10 mx-auto flex w-full max-w-[1440px] flex-col gap-3 px-6 py-8 font-mono text-[10px] uppercase tracking-[0.18em] text-faint md:flex-row md:items-center md:justify-between md:px-10 lg:px-14">
        <span>
          ATMAN-Blick <span className="mx-2 text-paper/20">/</span> A glance inward
        </span>
        <span className="normal-case tracking-[0.08em]">
          Powered by Sarvam Prism · EmbeddingGemma 2 · Sarvam 105B · Built for{" "}
          <a
            href="https://withatman.in"
            target="_blank"
            rel="noreferrer"
            className="text-muted underline decoration-paper/20 underline-offset-4 transition hover:text-paper"
          >
            withatman.in
          </a>
        </span>
      </footer>
    </div>
  );
}
