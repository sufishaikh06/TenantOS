import BrandLogo from "../../components/BrandLogo.jsx";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, Building2, Mail, Lock, Eye, EyeOff, Utensils, Sparkles, GraduationCap, ShieldCheck, Zap, Layers, CheckCircle2 } from "lucide-react";
import api from "../../api.js";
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
  const [form, setForm] = useState({ companyName: "", email: "", domain: "", password: "", confirmPassword: "" });
  const [registrationId, setRegistrationId] = useState("");
  const [otp, setOtp] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [resendSeconds, setResendSeconds] = useState(30);

  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim());

  async function submitRegistration(event) {
    event.preventDefault();
    setError("");
    setNotice("");
    if (!form.companyName.trim()) return setError("Enter your company name.");
    if (!validEmail) return setError("Enter a valid company email.");
    if (!form.domain) return setError("Choose your business domain.");
    if (form.password.length < 8) return setError("Password must contain at least 8 characters.");
    if (form.password !== form.confirmPassword) return setError("Passwords do not match.");

    setBusy(true);
    try {
      const response = await api.post("/auth/register", {
        companyName: form.companyName.trim(),
        email: form.email.trim().toLowerCase(),
        domain: form.domain,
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
      await api.post("/auth/verify-demo-otp", { registrationId, otp });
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
        <Link to="/" className="signup-brand"><BrandLogo  alt=""  /><span>{brand.brandName || "TenantOS"}</span></Link>
        <nav className="signup-nav"><a href="#platform">Platform</a><a href="#solutions">Solutions⌄</a><a href="#pricing">Pricing</a><a href="#resources">Resources⌄</a></nav>
        <div className="signup-header-actions"><Link to="/select-domain" className="signup-login-link">Log In</Link><ThemeToggle /></div>
      </header>

      <div className="signup-main">
        <aside className="signup-intro">
          <span className="signup-kicker"><Layers size={17} /> Get Started with TenantOS</span>
          <h1>{step === 1 ? <>Create Your <em>Account</em></> : step === 2 ? <>Verify Your <em>Email</em></> : <>You're All <em>Set!</em></>}</h1>
          <p>Sign up to launch and manage your business workspace in minutes.</p>
          <div className="signup-illustration">
            <div className="signup-device"><div className="device-top"><span/><span/><span/></div><div className="device-body"><div className="device-sidebar"><i/><i/><i/><i/></div><div className="device-content"><b/><b/><div className="device-chart"><i/><i/><i/><i/><i/></div></div></div></div>
            <div className="signup-shield"><ShieldCheck size={46}/></div>
            <div className="signup-plant">✦</div>
          </div>
          <ul className="signup-benefits">
            <li><Zap/> Quick &amp; Secure Signup</li>
            <li><ShieldCheck/> Demo Email Verification</li>
            <li><Layers/> Create Your Workspace</li>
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
              <h2>Create Your Account</h2>
              <p className="panel-subtitle">Fill in your details to get started with TenantOS.</p>
              <label className="signup-field"><Building2/><input value={form.companyName} onChange={e=>update("companyName",e.target.value)} placeholder="Company Name" maxLength={120} autoComplete="organization" required/></label>
              <label className="signup-field"><Mail/><input type="email" value={form.email} onChange={e=>update("email",e.target.value)} placeholder="Company Email" autoComplete="email" required/></label>
              <label className="signup-label" htmlFor="signup-domain">Select Domain</label>
              <select id="signup-domain" className="signup-select" value={form.domain} onChange={e=>update("domain",e.target.value)} required>
                <option value="">Choose your business domain</option>
                {domainOptions.map(({value,label})=><option value={value} key={value}>{label}</option>)}
              </select>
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
              <p className="panel-subtitle">We've sent a 6-digit OTP to <strong>{form.email}</strong>.</p>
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
              <p className="success-company">{form.companyName} · {domainOptions.find(d=>d.value===form.domain)?.label}</p>
              <button className="signup-primary" onClick={()=>navigate("/select-domain",{replace:true,state:{registeredEmail:form.email,registeredDomain:form.domain}})}>Continue to Domain Selection <ArrowRight/></button>
            </div>
          )}
        </section>
      </div>
      <footer className="signup-footer"><span>© TenantOS</span><span>Secure multi-domain workspace</span></footer>
    </main>
  );
}
