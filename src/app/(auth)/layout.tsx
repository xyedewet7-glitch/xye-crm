import { LayoutGrid } from "lucide-react";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Form column */}
      <div className="flex flex-col justify-center px-6 py-12 sm:px-12 lg:px-20">
        <div className="mx-auto w-full max-w-sm">
          <div className="mb-10 flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-500 text-white">
              <LayoutGrid className="h-4.5 w-4.5" />
            </div>
            <span className="font-display text-lg font-semibold text-ink-900">
              Northdesk
            </span>
          </div>
          {children}
        </div>
      </div>

      {/* Brand column */}
      <div className="relative hidden overflow-hidden bg-ink-900 lg:block">
        <div
          className="absolute inset-0 opacity-40"
          style={{
            backgroundImage:
              "radial-gradient(circle at 20% 20%, rgba(67,56,202,0.5), transparent 40%), radial-gradient(circle at 80% 70%, rgba(245,158,11,0.25), transparent 45%)",
          }}
        />
        <div className="relative flex h-full flex-col justify-between p-14">
          <div />
          <div>
            <p className="figures text-xs uppercase tracking-widest text-brand-300">
              Pipeline, at a glance
            </p>
            <p className="mt-4 max-w-md font-display text-3xl font-semibold leading-tight text-white">
              Every customer, deal, and follow-up in one calm, fast place.
            </p>
          </div>
          <div className="flex gap-8 figures text-sm text-ink-300">
            <div>
              <div className="text-2xl font-semibold text-white">6</div>
              <div className="mt-1 text-xs text-ink-400">Pipeline stages</div>
            </div>
            <div>
              <div className="text-2xl font-semibold text-white">1</div>
              <div className="mt-1 text-xs text-ink-400">Place for everything</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
