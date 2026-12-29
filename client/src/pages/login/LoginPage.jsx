import BrandLogo from "../../components/BrandLogo.jsx";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Mail, Lock, Eye, EyeOff, ArrowLeft, Utensils, Sparkles, GraduationCap } from "lucide-react";
import "./LoginPage.css";
import ThemeToggle from "../../components/ThemeToggle.jsx";
import api, { clearAuthSession, formatSubdomainDisplay, getBaseAppOrigin, getTenantOrigin, getTenantSubdomain, storeAuthSession } from "../../api.js";
import { useTheme } from "../../context/ThemeContext.jsx";

const domainDetails = {
  food: { name: "FOOD DOMAIN", icon: Utensils, image: "/domain-images/food.webp", alt: "Food restaurant illustration", dashboard: "/dashboard/food" },
  cosmetics: { name: "COSMETIC DOMAIN", icon: Sparkles, image: "/domain-images/cosmetic.webp", alt: "Cosmetic skincare illustration", dashboard: "/dashboard/cosmetics" },
  education: { name: "EDUCATION DOMAIN", icon: GraduationCap, image: "/domain-images/education.webp", alt: "Education graduation illustration", dashboard: "/dashboard/education" },
};

export default function LoginPage() {
  const { brand } = useTheme();
  const { domain = "" } = useParams();
  const navigate = useNavigate();
  const businessDomain = domain.toLowerCase();
  useEffect(() => {
    if (businessDomain === "cosmetic") navigate("/login/cosmetics", { replace: true });
  }, [businessDomain, navigate]);
  const currentDomain = domainDetails[businessDomain];
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [organizations, setOrganizations] = useState([]);
  const [selectedSubdomain, setSelectedSubdomain] = useState("");
  const [tenantBranding, setTenantBranding] = useState(null);

  useEffect(() => {
    if (!currentDomain) return;
    api.get(`/tenant/public-list?domain=${businessDomain}`).then(({ data }) => setOrganizations(data.tenants || [])).catch(() => setOrganizations([]));
  }, [businessDomain, currentDomain]);

  useEffect(() => {
    const subdomain = selectedSubdomain || getTenantSubdomain();
    if (!subdomain) return;
    api.get("/tenant/public-config", { headers: { "x-tenant-subdomain": subdomain }, skipAuth: true })
      .then(({ data }) => setTenantBranding(data.tenant || null))
      .catch(() => setTenantBranding(null));
  }, [selectedSubdomain]);

  if (!currentDomain) return <main className="login-invalid"><h2>Invalid domain</h2><Link to="/select-domain">Choose your domain</Link></main>;
  const DomainIcon = currentDomain.icon;

  async function handleSubmit(event) {
    event.preventDefault();
    if (isSubmitting) return;

    const previousDomain = window.sessionStorage.getItem("tenantos-business-domain")
      || window.localStorage.getItem("tenantos-business-domain");
    if (previousDomain && previousDomain !== businessDomain) clearAuthSession();

    const normalizedEmail = email.trim().toLowerCase();
    const nextErrors = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) nextErrors.email = "Enter a valid company email.";
    if (password.length < 8) nextErrors.password = "Password must contain at least 8 characters.";
    setErrors(nextErrors);
    setMessage("");
    if (Object.keys(nextErrors).length) return;

    setIsSubmitting(true);
    try {
      // API contract: POST /api/auth/login { email, password, domain }.
      // The backend identifies the tenant from the account; domain is only the business category.
      const response = await api.post("/auth/login", {
        email: normalizedEmail,
        password,
        domain: businessDomain,
        subdomain: selectedSubdomain || undefined,
        remember: rememberMe,
      });

      const payload = response.data || {};
      const token = payload.token || payload.accessToken || payload.data?.token || payload.data?.accessToken;
      const user = payload.user || payload.data?.user || null;
      const tenant = payload.tenant || payload.data?.tenant || null;

      if (!token || !tenant) throw new Error("The login response did not include workspace details.");
      setMessage("Login successful. Redirecting to your workspace...");
      const next = `${currentDomain.dashboard}`;
      if (getTenantSubdomain() === tenant.subdomain) {
        storeAuthSession({ token, user, tenant, rememberMe, businessDomain });
        navigate(next, { replace: true, state: { domainName: currentDomain.name, user, tenant } });
      } else {
        if (!payload.handoffCode) throw new Error("The login response did not include a workspace handoff code.");
        window.location.assign(`${getTenantOrigin(tenant.subdomain)}/auth/callback?code=${encodeURIComponent(payload.handoffCode)}&next=${encodeURIComponent(next)}`);
      }
    } catch (error) {
      const status = error.response?.status;
      const serverMessage = error.response?.data?.message || error.response?.data?.error;
      if (status === 401) setMessage(serverMessage || "Invalid email or password. Please try again.");
      else if (status === 403) setMessage(serverMessage || "You don't have access to this business domain.");
      else if (status === 404) setMessage(serverMessage || "Authentication service was not found. Please contact the project team.");
      else if (!error.response) setMessage("Cannot reach the server. Check that the backend is running and try again.");
      else setMessage(serverMessage || "Login failed. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleForgotPassword() {
    if (!email.trim()) {
      setErrors({ email: "Enter your company email first." });
      return;
    }
    setMessage("Password reset is not available yet. Please contact your workspace administrator.");
  }

  return (
    <main className="login-page">
      <div className="login-ocean" aria-hidden="true">
        <span className="ocean-wave ocean-wave-one" />
        <span className="ocean-wave ocean-wave-two" />
        <span className="ocean-wave ocean-wave-three" />
        <span className="ocean-glow" />
      </div>

      <header className="login-header">
          <a href={getTenantSubdomain() ? `${getBaseAppOrigin()}/` : "/"} className="login-header-brand">
          <BrandLogo  alt=""  />
          <span>{brand.brandName || "TenantOS"}</span>
          </a>
        <div className="login-header-actions">
          <a href={`${getBaseAppOrigin()}/select-domain`} className="back-domains"><ArrowLeft size={18} /> Switch company</a>
          <ThemeToggle />
        </div>
      </header>

      <section className="login-layout">
        <aside className="login-branding">
          <div className="login-brand-art">
            <img src={currentDomain.image} alt={currentDomain.alt} />
          </div>
          <h1>One platform.<br />Your business<br />workspace.</h1>
          <span className="branding-line" />
          <p>Manage your business workspace securely with TenantOS.</p>
        </aside>

        <section className="login-card">
          <div className="domain-badge">{tenantBranding?.theme?.logoUrl ? <img src={tenantBranding.theme.logoUrl} alt="" /> : <DomainIcon size={21} />}<span>{tenantBranding?.name || currentDomain.name}</span></div>
          <h2>{tenantBranding?.name ? `Welcome back to ${tenantBranding.name}` : selectedSubdomain ? `Welcome back to ${organizations.find(item=>item.subdomain===selectedSubdomain)?.name || "your workspace"}` : "Welcome back"}</h2>
          <p className="login-subtitle">Log in to your company workspace.</p>

          <form onSubmit={handleSubmit} noValidate>
            <div className="form-group">
                {organizations.length > 0 && <><label htmlFor="login-organization">Organization</label><select id="login-organization" className="login-organization" value={selectedSubdomain} onChange={(event) => setSelectedSubdomain(event.target.value)}><option value="">Auto-detect from account</option>{organizations.map((item)=><option value={item.subdomain} key={item.subdomain}>{item.name} ({formatSubdomainDisplay(item.subdomain)})</option>)}</select></>}
            </div>
            <div className="form-group">
              <label htmlFor="company-email">Company Email</label>
              <div className={`input-wrapper ${errors.email ? "input-error" : ""}`}>
                <Mail size={21} aria-hidden="true" />
                <input id="company-email" type="email" value={email} placeholder="Enter your company email"
                  autoComplete="username" required disabled={isSubmitting}
                  onChange={(event) => { setEmail(event.target.value); setErrors((old) => ({ ...old, email: "" })); setMessage(""); }} />
              </div>
              {errors.email && <span className="error-text">{errors.email}</span>}
            </div>

            <div className="form-group">
              <label htmlFor="company-password">Password</label>
              <div className={`input-wrapper ${errors.password ? "input-error" : ""}`}>
                <Lock size={21} aria-hidden="true" />
                <input id="company-password" type={showPassword ? "text" : "password"} value={password}
                  placeholder="Enter your password" autoComplete="current-password" required disabled={isSubmitting}
                  onChange={(event) => { setPassword(event.target.value); setErrors((old) => ({ ...old, password: "" })); setMessage(""); }} />
                <button type="button" className="password-toggle" onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword}>
                  {showPassword ? <EyeOff size={21} /> : <Eye size={21} />}
                </button>
              </div>
              {errors.password && <span className="error-text">{errors.password}</span>}
            </div>

            <div className="login-options">
              <label className="remember-option"><input type="checkbox" checked={rememberMe} onChange={(event) => setRememberMe(event.target.checked)} disabled={isSubmitting} /> Remember me</label>
              <span className="forgot-password" title="Contact your workspace administrator">Forgot password? Contact admin</span>
            </div>

            <button type="submit" className="login-submit" disabled={isSubmitting}>
              {isSubmitting ? "Signing in..." : "Log In"}
            </button>
            {message && <p className="login-message" role="status" aria-live="polite">{message}</p>}
            <div className="login-divider"><span />or<span /></div>
            <button type="button" className="google-login" disabled title="Google OAuth is not configured">
              <svg className="google-icon" viewBox="0 0 48 48" aria-hidden="true">
                <path fill="#4285F4" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5.1h6.6c3.9-3.6 6.1-8.8 6.1-15Z"/>
                <path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.5-4.9l-6.6-5.1c-1.8 1.2-4.1 2-6.9 2-5.3 0-9.8-3.6-11.4-8.4H5.8v5.3A20 20 0 0 0 24 44Z"/>
                <path fill="#FBBC05" d="M12.6 27.6a12 12 0 0 1 0-7.2v-5.3H5.8a20 20 0 0 0 0 17.8l6.8-5.3Z"/>
                <path fill="#EA4335" d="M24 11.9c3 0 5.7 1 7.8 3.1l5.8-5.8C34.1 5.9 29.5 4 24 4A20 20 0 0 0 5.8 15.1l6.8 5.3c1.6-4.9 6.1-8.5 11.4-8.5Z"/>
              </svg>
              Continue with Google <small>Coming soon</small>
            </button>
            <p className="signup-text">New to TenantOS? <button type="button" onClick={() => navigate(`/signup?domain=${businessDomain}`)}>Create an account</button></p>
          </form>
        </section>
      </section>
    </main>
  );
}
