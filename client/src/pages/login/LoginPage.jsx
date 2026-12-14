import React, { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Mail, Lock, Eye, EyeOff, ArrowLeft, Utensils, Sparkles, GraduationCap } from "lucide-react";
import BrandLogo from "../../components/BrandLogo";
import FloatingWaves from "../../components/FloatingWaves";
import "./LoginPage.css";

const domainDetails = {
  food: { name: "FOOD DOMAIN", title: "Food", icon: Utensils, image: "/food-domain.png", dashboard: "/dashboard/food" },
  cosmetics: { name: "COSMETIC DOMAIN", title: "Cosmetic", icon: Sparkles, image: "/cosmetic-domain.png", dashboard: "/dashboard/cosmetics" },
  education: { name: "EDUCATION DOMAIN", title: "Education", icon: GraduationCap, image: "/education-domain.png", dashboard: "/dashboard/education" },
};

function GoogleMark() {
  return (
    <svg className="google-mark" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#4285F4" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5.1h6.7c3.9-3.6 6-8.8 6-15Z" />
      <path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.5-4.9l-6.7-5.1c-1.8 1.2-4 2-6.8 2-5.2 0-9.6-3.5-11.2-8.2H5.9v5.2A20 20 0 0 0 24 44Z" />
      <path fill="#FBBC05" d="M12.8 27.8a12 12 0 0 1 0-7.6V15H5.9a20 20 0 0 0 0 18l6.9-5.2Z" />
      <path fill="#EA4335" d="M24 12c3 0 5.7 1 7.8 3.1l5.8-5.8C34.1 6.1 29.5 4 24 4A20 20 0 0 0 5.9 15l6.9 5.2C14.4 15.5 18.8 12 24 12Z" />
    </svg>
  );
}

export default function LoginPage() {
  const { domain } = useParams();
  const navigate = useNavigate();
  const currentDomain = domainDetails[domain?.toLowerCase()];
  const DomainIcon = currentDomain?.icon;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");

  if (!currentDomain) {
    return <main className="login-invalid"><h2>Invalid domain</h2><Link to="/select-domain">Choose your domain</Link></main>;
  }

  const validateForm = () => {
    const nextErrors = {};
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    if (!email.trim()) nextErrors.email = "Company email is required.";
    else if (!emailPattern.test(email.trim())) nextErrors.email = "Enter a valid company email.";
    if (!password) nextErrors.password = "Password is required.";
    else if (password.length < 8) nextErrors.password = "Password must contain at least 8 characters.";
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    setMessage("");
    if (!validateForm()) return;
    setMessage("Details validated successfully. Connect your authentication API to sign in.");
  };

  const clearError = (field) => setErrors((previous) => ({ ...previous, [field]: "" }));

  return (
    <main className="login-page">
      <FloatingWaves />
      <header className="login-header">
        <Link to="/" className="login-header-brand"><BrandLogo /></Link>
        <Link to="/select-domain" className="back-domains"><ArrowLeft size={19} /> Back to domains</Link>
      </header>

      <section className="login-layout">
        <div className="login-branding">
          <div className="login-brand-mark"><img src="/tenantos-logo.png" alt="TenantOS brand mark" /></div>
          <div className="login-domain-art"><img src={currentDomain.image} alt={`${currentDomain.title} workspace illustration`} /></div>
          <h1>One platform.<br />Your business<br />workspace.</h1>
          <div className="branding-line" />
          <p>Manage your business workspace securely with TenantOS.</p>
        </div>

        <section className="login-card" aria-labelledby="login-title">
          <div className="domain-badge"><DomainIcon size={21} /><span>{currentDomain.name}</span></div>
          <h2 id="login-title">Welcome back</h2>
          <p className="login-subtitle">Log in to your company workspace.</p>

          <form onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label htmlFor="company-email">Company Email</label>
              <div className={`input-wrapper ${errors.email ? "input-error" : ""}`}>
                <Mail size={21} aria-hidden="true" />
                <input id="company-email" name="email" type="email" placeholder="Enter your company email" value={email} autoComplete="username" onChange={(event) => { setEmail(event.target.value); clearError("email"); setMessage(""); }} aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? "email-error" : undefined} />
              </div>
              {errors.email && <span className="error-text" id="email-error">{errors.email}</span>}
            </div>

            <div className="form-group">
              <label htmlFor="company-password">Password</label>
              <div className={`input-wrapper ${errors.password ? "input-error" : ""}`}>
                <Lock size={21} aria-hidden="true" />
                <input id="company-password" name="password" type={showPassword ? "text" : "password"} placeholder="Enter your password" value={password} autoComplete="current-password" onChange={(event) => { setPassword(event.target.value); clearError("password"); setMessage(""); }} aria-invalid={Boolean(errors.password)} aria-describedby={errors.password ? "password-error" : undefined} />
                <button type="button" className="password-toggle" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword}>
                  {showPassword ? <EyeOff size={21} /> : <Eye size={21} />}
                </button>
              </div>
              {errors.password && <span className="error-text" id="password-error">{errors.password}</span>}
            </div>

            <div className="login-options">
              <label className="remember-option"><input type="checkbox" checked={rememberMe} onChange={(event) => setRememberMe(event.target.checked)} /> <span>Remember me</span></label>
              <button type="button" className="forgot-password" onClick={() => { setMessage(email.trim() ? "Password reset will be available after authentication is connected." : "Enter your company email first."); if (!email.trim()) setErrors((previous) => ({ ...previous, email: "Company email is required." })); }}>Forgot password?</button>
            </div>

            <button type="submit" className="login-submit">Log In</button>
            {message && <div className="login-message" role="status">{message}</div>}
            <div className="login-divider"><span /> <p>or</p> <span /></div>
            <button type="button" className="google-login" onClick={() => setMessage("Google sign-in will be available after Firebase authentication is configured.")}><GoogleMark /> Continue with Google</button>
          </form>

          <p className="signup-text">New to TenantOS? <button type="button" onClick={() => navigate("/select-domain")}>Create an account</button></p>
        </section>
      </section>
    </main>
  );
}
