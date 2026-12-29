import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import api, { getBaseAppOrigin, getHostSubdomain, storeAuthSession } from "../../api.js";

const toDomainSlug = (value) => String(value || "").trim().toLowerCase();

export default function AuthCallback() {
  const location = useLocation();
  const navigate = useNavigate();
  const [message, setMessage] = useState("Connecting to your workspace...");

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams(location.search);
    const code = params.get("code");
    const requestedNext = params.get("next");
    const next = requestedNext && (requestedNext.startsWith("/dashboard/") || requestedNext === "/settings/branding") ? requestedNext : null;
    if (!code) {
      window.location.replace(`${getBaseAppOrigin()}/select-domain?error=missing-handoff`);
      return undefined;
    }
    api.post("/auth/exchange-handoff", { code }, { headers: { "x-tenant-subdomain": getHostSubdomain() || "" }, skipAuth: true })
      .then(({ data }) => {
        if (cancelled) return;
        if (!data?.token || !data?.tenant) throw new Error("The workspace handoff response was incomplete.");
        storeAuthSession({ token: data.token, user: data.user, tenant: data.tenant, rememberMe: data.remember !== false, businessDomain: toDomainSlug(data.tenant?.domain) });
        navigate(next || `/dashboard/${toDomainSlug(data.tenant?.domain) || "education"}`, { replace: true });
      })
      .catch((error) => {
        if (cancelled) return;
        setMessage(error.response?.data?.message || "The sign-in handoff could not be completed.");
        window.setTimeout(() => window.location.replace(`${getBaseAppOrigin()}/select-domain?error=handoff-failed`), 900);
      });
    return () => { cancelled = true; };
  }, [location.search, navigate]);

  return <main className="grid min-h-screen place-items-center bg-[var(--bg-canvas)] p-6"><section className="rounded-2xl bg-white p-8 text-center shadow-xl"><h1 className="text-2xl font-extrabold text-[var(--color-navy)]">Opening workspace</h1><p className="mt-3 text-[var(--color-deep-blue)]">{message}</p></section></main>;
}
