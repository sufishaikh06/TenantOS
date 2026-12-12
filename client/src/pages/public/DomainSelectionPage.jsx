import { useState } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import "./DomainSelectionPage.css";
import BrandLogo from "../../components/BrandLogo";

const domains = [
  {
    id: "food",
    name: "Food",
    subtitle: "Restaurants, Cafes &",
    secondLine: "Food Delivery",
    image:
      "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1000&q=85",
    alt: "A welcoming restaurant interior",
    icon: "🍽",
    className: "domain-food",
  },
  {
    id: "cosmetic",
    name: "Cosmetic",
    subtitle: "Beauty, Skincare &",
    secondLine: "Retail",
    image:
      "https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&w=1000&q=85",
    alt: "Skincare and cosmetic products",
    icon: "✦",
    className: "domain-cosmetic",
  },
  {
    id: "education",
    name: "Education",
    subtitle: "Schools, Institutes &",
    secondLine: "E-Learning",
    image:
      "https://images.unsplash.com/photo-1503676260728-1c00da094a0b?auto=format&fit=crop&w=1000&q=85",
    alt: "Students learning in a classroom",
    icon: "🎓",
    className: "domain-education",
  },
];

const pageVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.12, delayChildren: 0.08 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 24 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] },
  },
};

function DomainSelectionPage() {
  const [selectedDomain, setSelectedDomain] = useState("");
  const navigate = useNavigate();

  const handleContinue = () => {
    if (!selectedDomain) return;

    // Pass the selected workspace to the next page.
    navigate("/login", {
      state: {
        selectedDomain,
        domainName: domains.find((domain) => domain.id === selectedDomain)?.name,
      },
    });
  };

  return (
    <main className="domain-selection-page">
      <div className="domain-background-glow glow-left" aria-hidden="true" />
      <div className="domain-background-glow glow-right" aria-hidden="true" />
      <div className="domain-grid-overlay" aria-hidden="true" />

      <svg
        className="domain-wave domain-wave-top"
        viewBox="0 0 1440 250"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path d="M0 105 C180 205 290 205 470 132 S760 52 930 125 S1240 210 1440 70" />
        <path d="M0 125 C180 225 290 225 470 152 S760 72 930 145 S1240 230 1440 90" />
      </svg>

      <svg
        className="domain-wave domain-wave-bottom"
        viewBox="0 0 1440 220"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path d="M0 90 C180 10 300 25 470 95 S760 170 940 92 S1250 10 1440 92 L1440 220 L0 220Z" />
        <path d="M0 118 C180 38 300 53 470 123 S760 198 940 120 S1250 38 1440 120" />
      </svg>

      <header className="domain-header">
        <a className="domain-brand" href="/" aria-label="TenantOS home">
          <a href="/" className="footer-logo">
  <BrandLogo />
</a>

        </a>

        <span className="domain-header-divider" />

        <nav className="domain-nav" aria-label="Main navigation">
          <a href="/#platform">Platform</a>
          <a href="/#solutions">Solutions <span>⌄</span></a>
          <a href="/#features">Pricing</a>
          <a href="/#how-it-works">Resources <span>⌄</span></a>
        </nav>

        <a className="domain-login-link" href="/login">
          Log In
        </a>
      </header>

      <motion.section
        className="domain-selection-content"
        variants={pageVariants}
        initial="hidden"
        animate="visible"
      >
        <motion.div className="domain-page-eyebrow" variants={itemVariants}>
          <span className="eyebrow-logo">▰</span>
          TENANTOS WORKSPACE SETUP
        </motion.div>

        <motion.div className="domain-page-heading" variants={itemVariants}>
          <h1>Choose Your Business Domain</h1>
          <p>Select the workspace that best fits the way your business works.</p>
        </motion.div>

        <motion.div className="domain-choice-grid" variants={pageVariants}>
          {domains.map((domain) => {
            const isSelected = selectedDomain === domain.id;

            return (
              <motion.button
                type="button"
                key={domain.id}
                className={`domain-choice-card ${domain.className} ${
                  isSelected ? "selected" : ""
                }`}
                onClick={() => setSelectedDomain(domain.id)}
                variants={itemVariants}
                whileHover={{ y: -7, scale: 1.015 }}
                whileTap={{ scale: 0.985 }}
                aria-pressed={isSelected}
              >
                <span className="domain-choice-radio" aria-hidden="true">
                  {isSelected && <span />}
                </span>

                <span className="domain-choice-image">
                  <img src={domain.image} alt={domain.alt} />
                </span>

                <span className="domain-choice-copy">
                  <span className="domain-choice-title">
                    <span className="domain-choice-icon">{domain.icon}</span>
                    {domain.name}
                  </span>
                  <span className="domain-choice-description">
                    {domain.subtitle}
                    <br />
                    {domain.secondLine}
                  </span>
                </span>

                <span className="domain-card-wave" aria-hidden="true" />
                {isSelected && (
                  <motion.span
                    className="domain-selected-label"
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                  >
                    Selected
                  </motion.span>
                )}
              </motion.button>
            );
          })}
        </motion.div>

        <motion.div className="domain-continue-area" variants={itemVariants}>
          <motion.button
            type="button"
            className="domain-continue-button"
            onClick={handleContinue}
            disabled={!selectedDomain}
            whileHover={selectedDomain ? { scale: 1.035 } : {}}
            whileTap={selectedDomain ? { scale: 0.97 } : {}}
          >
            Continue <span aria-hidden="true">→</span>
          </motion.button>
          <p>
            {selectedDomain
              ? `You selected ${domains.find((domain) => domain.id === selectedDomain)?.name}. You can change your selection later.`
              : "Select a workspace to continue. You can change your selection later."}
          </p>
        </motion.div>

        <motion.footer className="domain-page-footer" variants={itemVariants}>
          <span />
          <p>© TenantOS <b>•</b> Secure multi-domain workspace</p>
          <span />
        </motion.footer>
      </motion.section>
    </main>
  );
}

export default DomainSelectionPage;
