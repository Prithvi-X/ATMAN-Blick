import { MirrorConsole } from "@/components/MirrorConsole";

export default function Home() {
  return (
    <div className="min-h-screen bg-canvas">
      <main>
        <MirrorConsole />
      </main>

      <footer className="mx-auto flex w-full max-w-2xl flex-col gap-2 px-6 pb-10 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted sm:flex-row sm:items-center sm:justify-between">
        <span>ATMAN-Blick / A glance inward</span>
        <a
          href="https://withatman.in"
          target="_blank"
          rel="noreferrer"
          className="quiet-link normal-case tracking-[0.08em]"
        >
          Built for withatman.in
        </a>
      </footer>
    </div>
  );
}
