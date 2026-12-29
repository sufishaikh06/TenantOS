import BrandLogo from "../../components/BrandLogo.jsx";
import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import "./DomainSelectionPage.css";
import ThemeToggle from "../../components/ThemeToggle.jsx";
import { clearAuthSession, getAuthToken, getBaseAppOrigin, getHostSubdomain, storeSelectedBusinessDomain } from "../../api.js";

const domains = [
  { id: "food", name: "Food", description: "Restaurants, cafes and food delivery", image: "/domain-images/food.webp", alt: "Food domain restaurant illustration" },
  { id: "cosmetics", name: "Cosmetics", description: "Beauty, skincare and personal care", image: "/domain-images/cosmetic.webp", alt: "Cosmetics domain skincare illustration" },
  { id: "education", name: "Education", description: "Schools, institutes and e-learning", image: "/domain-images/education.webp", alt: "Education domain graduation illustration" },
];

export default function DomainSelectionPage() {
  const [selectedDomain, setSelectedDomain] = useState("");
  const navigate = useNavigate();
  const selected = domains.find((item) => item.id === selectedDomain);

  useEffect(() => {
    if (getHostSubdomain()) window.location.replace(`${getBaseAppOrigin()}${window.location.pathname}${window.location.search}`);
  }, []);

  return (
    <main className="domain-page">
      <header className="domain-header">
         <a href={`${getBaseAppOrigin()}/`} className="domain-brand"><BrandLogo  alt="TenantOS"  /><span>TenantOS</span></a>
        <div className="domain-header-actions">
           <span className="domain-header-label">TENANTOS WORKSPACE SETUP</span><div className="domain-top-links"><Link to="/login/education">Log In</Link><Link to="/signup">Sign Up</Link></div>
          <div className="domain-header-controls">
            {getAuthToken() && (
              <button
                type="button"
                className="domain-logout"
                onClick={() => { clearAuthSession(); navigate("/select-domain", { replace: true }); }}
              >
                Log out
              </button>
            )}
            <ThemeToggle />
          </div>
        </div>
      </header>

      <section className="domain-content">
        <p className="domain-eyebrow">YOUR WORKSPACE STARTS HERE</p>
        <h1>Choose Your Business Domain</h1>
        <p className="domain-subtitle">Select the workspace that best fits the way your business works.</p>

        <div className="domain-grid">
          {domains.map((domain) => {
            const active = selectedDomain === domain.id;
            return (
              <button type="button" key={domain.id}
                className={`domain-card ${active ? "selected" : ""}`}
                onClick={() => setSelectedDomain(domain.id)}
                aria-pressed={active}>
                <span className="domain-radio" aria-hidden="true">{active ? "✓" : ""}</span>
                <span className="domain-image-frame"><img src={domain.image} alt={domain.alt} className="domain-image" /></span>
                <h2>{domain.name}</h2>
                <p>{domain.description}</p>
                <span className="domain-select-note">{active ? "Selected workspace" : "Select workspace"}</span>
              </button>
            );
          })}
        </div>

        <button className="domain-continue" onClick={() => {
          if (!selected) return;
          storeSelectedBusinessDomain(selected.id);
          navigate(`/login/${selected.id}`, { state: { domainName: selected.name, businessDomain: selected.id } });
        }} disabled={!selectedDomain}>
          Continue <span aria-hidden="true">→</span>
        </button>
        <p className="domain-hint">{selected ? `${selected.name} selected. You can change your selection later.` : "Select a workspace to continue."}</p>
      </section>

      <footer className="domain-footer">© TenantOS <span>•</span> Secure multi-domain workspace</footer>
    </main>
  );
}
