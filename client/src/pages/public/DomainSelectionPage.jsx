import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { ArrowRight, Check } from "lucide-react";
import BrandLogo from "../../components/BrandLogo";
import "./DomainSelectionPage.css";

const domains = [
  { id: "food", name: "Food", description: "Restaurants, Cafes & Food Delivery", image: "/food-domain.png", alt: "Illustration of a restaurant" },
  { id: "cosmetics", name: "Cosmetic", description: "Beauty, Skincare & Retail", image: "/cosmetic-domain.png", alt: "Illustration of skincare and cosmetic products" },
  { id: "education", name: "Education", description: "Schools, Institutes & E-Learning", image: "/education-domain.png", alt: "Illustration of graduation cap, books and diploma" },
];

export default function DomainSelectionPage() {
  const [selectedDomain, setSelectedDomain] = useState("");
  const navigate = useNavigate();

  const handleContinue = () => {
    if (selectedDomain) navigate(`/login/${selectedDomain}`);
  };

  return (
    <main className="domain-page">
      <div className="domain-page-glow domain-page-glow-one" aria-hidden="true" />
      <div className="domain-page-glow domain-page-glow-two" aria-hidden="true" />
      <header className="domain-header">
        <Link to="/" className="domain-brand"><BrandLogo /></Link>
        <span className="domain-header-label">TENANTOS WORKSPACE SETUP</span>
      </header>

      <section className="domain-content">
        <div className="domain-heading-kicker">CHOOSE YOUR WORKSPACE</div>
        <h1>Choose Your Business Domain</h1>
        <p className="domain-subtitle">Select the workspace that best fits the way your business works.</p>

        <div className="domain-grid">
          {domains.map((domain) => {
            const selected = selectedDomain === domain.id;
            return (
              <button
                type="button"
                key={domain.id}
                className={`domain-card ${selected ? "selected" : ""}`}
                onClick={() => setSelectedDomain(domain.id)}
                aria-pressed={selected}
              >
                <span className="domain-radio" aria-hidden="true">{selected && <Check size={15} strokeWidth={3} />}</span>
                <span className="domain-image-wrap"><img src={domain.image} alt={domain.alt} className="domain-image" /></span>
                <span className="domain-card-copy">
                  <strong>{domain.name}</strong>
                  <span>{domain.description}</span>
                </span>
                {selected && <span className="domain-selected-chip">Selected</span>}
              </button>
            );
          })}
        </div>

        <div className="domain-continue-wrap">
          <button className="domain-continue" type="button" onClick={handleContinue} disabled={!selectedDomain}>
            Continue <ArrowRight size={19} />
          </button>
          <p>{selectedDomain ? `You selected ${domains.find((item) => item.id === selectedDomain)?.name}. Continue to your workspace login.` : "Select a workspace to continue. You can change your selection later."}</p>
        </div>
      </section>
      <footer className="domain-footer">© TenantOS <span>•</span> Secure multi-domain workspace</footer>
    </main>
  );
}
