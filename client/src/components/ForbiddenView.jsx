import { ShieldAlert, ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";

export default function ForbiddenView({
  title = "403 — Access forbidden",
  message = "You don't have permission to perform this action.",
  backTo = "/select-domain",
  backLabel = "Back",
}) {
  return (
    <main className="forbidden-view min-h-[60vh] grid place-items-center px-4 py-10 sm:px-6">
      <section
        role="alert"
        className="w-full max-w-lg rounded-2xl border p-6 text-center shadow-lg sm:p-9"
        style={{
          background: "var(--surface-card, #fff)",
          color: "var(--text-primary, #223A5E)",
          borderColor: "var(--border-soft, #D0E1F2)",
        }}
      >
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl"
          style={{ background: "color-mix(in srgb, var(--brand-primary, #223A5E) 13%, transparent)", color: "var(--brand-primary, #223A5E)" }}>
          <ShieldAlert size={28} />
        </span>
        <p className="mt-5 text-xs font-bold uppercase tracking-[.18em] opacity-60">Permission required</p>
        <h1 className="mt-2 text-2xl font-extrabold sm:text-3xl">{title}</h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-6 opacity-75">{message}</p>
        <Link
          to={backTo}
          className="mt-7 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-bold text-white"
          style={{ background: "var(--brand-primary, #223A5E)" }}
        >
          <ArrowLeft size={16} /> {backLabel}
        </Link>
      </section>
    </main>
  );
}
