import BrandLogo from "../../components/BrandLogo.jsx";
import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, Building2, Mail, Lock, Eye, EyeOff, Utensils, Sparkles, GraduationCap, ShieldCheck, Zap, Layers, CheckCircle2 } from "lucide-react";
import api from "../../api.js";
import { formatSubdomainDisplay, getBaseAppOrigin, getHostSubdomain, getTenantOrigin, storeAuthSession } from "../../api.js";
import ThemeToggle from "../../components/ThemeToggle.jsx";
import { useTheme } from "../../context/ThemeContext.jsx";
import "./SignupPage.css";

const domainOptions = [
  { value: "food", label: "Food", Icon: Utensils },
  { value: "cosmetics", label: "Cosmetics", Icon: Sparkles },
  { value: "education", label: "Education", Icon: GraduationCap },
];

export default function SignupPage() {
  const { brand } = useTheme();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [searchParams] = useSearchParams();
  const [form, setForm] = useState({ email: "", domain: "", subdomain: "", password: "", confirmPassword: "" });
  const [organizations, setOrganizations] = useState([]);
  const [loadingOrganizations, setLoadingOrganizations] = useState(false);
  const [organizationError, setOrganizationError] = useState("");
  const [organizationRetry, setOrganizationRetry] = useState(0);
  const [registrationId, setRegistrationId] = useState("");
  const [otp, setOtp] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [resendSeconds, setResendSeconds] = useState(30);

  useEffect(() => {
    if (getHostSubdomain()) window.location.replace(`${getBaseAppOrigin()}${window.location.pathname}${window.location.search}`);
  }, []);

  useEffect(() => {
    if (resendSeconds <= 0) return undefined;
    const timer = window.setInterval(() => setResendSeconds((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [resendSeconds]);

  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim());

  useEffect(() => {
    const requested = searchParams.get("domain")?.toLowerCase();
    if (["food", "cosmetics", "education"].includes(requested) && requested !== form.domain) update("domain", requested);
  }, [searchParams]);

  useEffect(() => {
    if (!form.domain) { setOrganizations([]); return undefined; }
    let cancelled = false;
    setLoadingOrganizations(true); setOrganizationError("");
    api.get(`/tenant/public-list?domain=${encodeURIComponent(form.domain)}`)
      .then(({ data }) => { if (!cancelled) setOrganizations(data.tenants || []); })
      .catch((err) => {
        if (!cancelled) {
          const status = err.response?.status;
          const message = err.response?.data?.message;
          setOrganizationError(
            message || (status ? `Organization request failed (HTTP ${status}). Please retry.` : "Cannot reach the TenantOS API. Check that the backend is running on port 5000.")
          );
        }
      })
      .finally(() => { if (!cancelled) setLoadingOrganizations(false); });
    return () => { cancelled = true; };
  }, [form.domain, organizationRetry]);

  async function submitRegistration(event) {
    event.preventDefault();
    setError("");
    setNotice("");
    if (!validEmail) return setError("Enter a valid company email.");
    if (!form.domain) return setError("Choose your business domain.");
    if (!form.subdomain) return setError("Choose an organization.");
    if (form.password.length < 8) return setError("Password must contain at least 8 characters.");
    if (form.password !== form.confirmPassword) return setError("Passwords do not match.");

    setBusy(true);
    try {
      const response = await api.post("/auth/register", {
        email: form.email.trim().toLowerCase(),
        domain: form.domain,
        subdomain: form.subdomain,
        password: form.password,
      });
      setRegistrationId(response.data.registrationId);
      setStep(2);
      setNotice("Your registration details have been saved. Enter any six digits to complete demo verification.");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to save your registration. Check that the backend is running.");
    } finally {
      setBusy(false);
    }
  }

  async function verifyDemoOtp(event) {
    event.preventDefault();
    setError("");
    if (!/^\d{6}$/.test(otp)) return setError("Enter any six-digit number for this demo.");
    setBusy(true);
    try {
      const response = await api.post("/auth/verify-demo-otp", { registrationId, otp });
      if (response.data?.token) {
        const tenant = response.data.tenant;
        const next = `/dashboard/${form.domain}`;
        if (getHostSubdomain() === tenant?.subdomain) {
          storeAuthSession({ token: response.data.token, user: response.data.user, tenant, businessDomain: form.domain, rememberMe: false });
        } else if (response.data.handoffCode) {
          window.location.assign(`${getTenantOrigin(tenant?.subdomain)}/auth/callback?code=${encodeURIComponent(response.data.handoffCode)}&next=${encodeURIComponent(next)}`);
        } else {
          throw new Error("The registration response did not include a workspace handoff code.");
        }
      }
      setStep(3);
      setNotice("Your demo email verification is complete and your account has been created.");
    } catch (err) {
      setError(err.response?.data?.message || "Verification failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  function resendDemoOtp() {
    setOtp("");
    setResendSeconds(30);
    setNotice("Demo mode: no email is sent. Enter any six-digit number to verify.");
  }

  return (
    <main className="signup-page">
      <div className="signup-bg-glow signup-glow-one" />
      <div className="signup-bg-glow signup-glow-two" />
      <header className="signup-header">
        <a href={`${getBaseAppOrigin()}/`} className="signup-brand"><BrandLogo  alt=""  /><span>{brand.brandName || "TenantOS"}</span></a>
        <nav className="signup-nav"><a href="#platform">Platform</a><a href="#solutions">Solutions</a><a href="#how-it-works">How it works</a></nav>
        <div className="signup-header-actions"><a href={`${getBaseAppOrigin()}/select-domain`} className="signup-login-link">Log In</a><ThemeToggle /></div>
      </header>

      <div className="signup-main">
        <aside className="signup-intro">
          <span className="signup-kicker"><Layers size={17} /> Get Started with TenantOS</span>
          <h1>{step === 1 ? <>Create Your <em>Account</em></> : step === 2 ? <>Verify Your <em>Email</em></> : <>You're All <em>Set!</em></>}</h1>
          <p>Select your organization and access its secure workspace in minutes.</p>
          <div className="signup-illustration">
            <div className="signup-device"><div className="device-top"><span/><span/><span/></div><div className="device-body"><div className="device-sidebar"><i/><i/><i/><i/></div><div className="device-content"><b/><b/><div className="device-chart"><i/><i/><i/><i/><i/></div></div></div></div>
            <div className="signup-shield"><ShieldCheck size={46}/></div>
            <div className="signup-plant">✦</div>
          </div>
          <ul className="signup-benefits">
            <li><Zap/> Quick &amp; Secure Signup</li>
            <li><ShieldCheck/> Demo Email Verification</li>
            <li><Layers/> Access Your Workspace</li>
          </ul>
        </aside>

        <section className="signup-workflow">
          <div className="signup-progress" aria-label={`Step ${step} of 3`}>
            {[["1","Create Account"],["2","Verify Email"],["3","Get Started"]].map(([number,label],index) => (
              <div className={`progress-step ${step >= index + 1 ? "is-active" : ""}`} key={number}>
                <span className="progress-number">{step > index + 1 ? <CheckCircle2 size={20}/> : number}</span>
                <strong>{label}</strong>
              </div>
            ))}
          </div>

          {step === 1 && (
            <form className="signup-panel" onSubmit={submitRegistration}>
              <div className="panel-icon"><Building2 size={28}/></div>
              <h2>Select Your Organization</h2>
              <p className="panel-subtitle">Choose your domain, then join an available organization workspace.</p>
              <label className="signup-label" htmlFor="signup-domain">Step 1: Select Domain</label>
              <div className="signup-domain-pills">{domainOptions.map(({value,label,Icon})=><button type="button" key={value} className={form.domain===value?"active":""} onClick={()=>setForm(current=>({...current,domain:value,subdomain:""}))}><Icon size={17}/>{label}</button>)}</div>
              <label className="signup-label">Step 2: Select Organization</label>
              <div className="organization-grid" aria-live="polite">
                {loadingOrganizations && [1,2].map((item)=><div className="organization-card skeleton" key={item} />)}
                {!loadingOrganizations && organizationError && <div className="organization-state"><span>{organizationError}</span><button type="button" onClick={()=>setOrganizationRetry(value=>value+1)}>Retry</button></div>}
                {!loadingOrganizations && !organizationError && form.domain && !organizations.length && <div className="organization-state">No active organizations found for this domain.</div>}
                {!loadingOrganizations && organizations.map((organization)=><button type="button" key={organization.subdomain} className={`organization-card ${form.subdomain===organization.subdomain?"selected":""}`} onClick={()=>update("subdomain",organization.subdomain)} style={{"--org-accent":organization.theme?.accentColor||organization.theme?.primaryColor}}><img src={organization.theme?.logoUrl||"/tenantos-logo.png"} alt=""/><span><strong>{organization.name}</strong><small>{formatSubdomainDisplay(organization.subdomain)} · Tenant ID: {organization.id || organization._id || "Not provided by API"}</small></span><i aria-hidden="true">{form.subdomain===organization.subdomain?"✓":""}</i></button>)}
              </div>
              <label className="signup-field"><Mail/><input type="email" value={form.email} onChange={e=>update("email",e.target.value)} placeholder="Company Email" autoComplete="email" required/></label>
              <label className="signup-field"><Lock/><input type={showPassword?"text":"password"} value={form.password} onChange={e=>update("password",e.target.value)} placeholder="Password (minimum 8 characters)" autoComplete="new-password" required/><button type="button" onClick={()=>setShowPassword(v=>!v)} aria-label="Toggle password visibility">{showPassword?<EyeOff/>:<Eye/>}</button></label>
              <label className="signup-field"><Lock/><input type={showPassword?"text":"password"} value={form.confirmPassword} onChange={e=>update("confirmPassword",e.target.value)} placeholder="Confirm Password" autoComplete="new-password" required/></label>
              {error && <p className="signup-alert error" role="alert">{error}</p>}
              <button className="signup-primary" type="submit" disabled={busy}>{busy?"Saving details...":"Send Verification OTP"} <ArrowRight/></button>
              <p className="signup-bottom">Already have an account? <Link to="/select-domain">Log In</Link></p>
            </form>
          )}

          {step === 2 && (
            <form className="signup-panel otp-panel" onSubmit={verifyDemoOtp}>
              <button className="signup-back" type="button" onClick={()=>{setStep(1);setError("");}}><ArrowLeft size={19}/> Back</button>
              <div className="otp-art"><Mail size={54}/><Lock size={25}/></div>
              <h2>Verify Your Email</h2>
              <p className="panel-subtitle">Demo verification for <strong>{form.email}</strong>: enter any six digits.</p>
              <div className="otp-inputs">
                {Array.from({length:6},(_,i)=><input key={i} aria-label={`OTP digit ${i+1}`} inputMode="numeric" maxLength={1} value={otp[i]||""} onChange={e=>{const digit=e.target.value.replace(/\D/g,"").slice(-1);const next=otp.split("");next[i]=digit;setOtp(next.join("").slice(0,6));if(digit&&e.target.nextElementSibling)e.target.nextElementSibling.focus();}} onKeyDown={e=>{if(e.key==="Backspace"&&!otp[i]&&e.target.previousElementSibling)e.target.previousElementSibling.focus();}} />)}
              </div>
              <p className="demo-note">Demo verification: enter any six digits. No email or real OTP is sent.</p>
              <button type="button" className="resend-demo" onClick={resendDemoOtp} disabled={resendSeconds>0}>Resend OTP {resendSeconds>0?`(${resendSeconds}s)`:""}</button>
              {notice && <p className="signup-alert info">{notice}</p>}
              {error && <p className="signup-alert error" role="alert">{error}</p>}
              <button className="signup-primary" type="submit" disabled={busy}>{busy?"Verifying...":"Verify & Continue"} <ArrowRight/></button>
            </form>
          )}

          {step === 3 && (
            <div className="signup-panel success-panel">
              <div className="success-mark"><CheckCircle2 size={66}/></div>
              <h2>Account Created!</h2>
              <p className="panel-subtitle">Your email has been verified successfully.</p>
              <div className="success-details"><div><Mail/><span>Email Verified</span><CheckCircle2/></div><div><Building2/><span>Account Created</span><CheckCircle2/></div></div>
               <p className="success-company">{organizations.find(item=>item.subdomain===form.subdomain)?.name} · {domainOptions.find(d=>d.value===form.domain)?.label}</p>
               <button className="signup-primary" onClick={()=>navigate(`/settings/branding`,{replace:true})}>Configure workspace branding <ArrowRight/></button>
            </div>
          )}
        </section>
      </div>
      <footer className="signup-footer"><span>© TenantOS</span><span>Secure multi-domain workspace</span></footer>
    </main>
  );
}
