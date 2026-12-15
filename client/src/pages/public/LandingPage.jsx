import { motion } from "framer-motion";
import "./LandingPage.css";
import BrandLogo from "../../components/BrandLogo";
import ThemeToggle from "../../components/ThemeToggle";
import { Link } from "react-router-dom";

const domains = [
  {
    title: "Food",
    description: "Manage restaurants, food delivery and daily operations with ease.",
    image: "/domain-images/food.webp",
    alt: "Restaurant food and dining",
    className: "food-card",
    icon: "🍴",
  },
  {
    title: "Cosmetic",
    description: "Discover skincare, beauty and personal care products in one place.",
    image: "/domain-images/cosmetic.webp",
    alt: "Skincare and beauty products",
    className: "cosmetic-card",
    icon: "✧",
  },
  {
    title: "Education",
    description: "Manage schools, institutes and learning workflows seamlessly.",
    image: "/domain-images/education.webp",
    alt: "Education and learning",
    className: "education-card",
    icon: "🎓",
  },
];

const features = [
  { title: "Tenant Isolation", description: "Keep each business's data separate, private and secure.", image: "/tenantos-logo.png" },
  { title: "White-label Branding", description: "Deliver a unique branded experience for every tenant.", icon: "✧" },
  { title: "Role-based Access", description: "Manage permissions with flexible role-level controls.", icon: "♙" },
  { title: "Metered API Billing", description: "Track and manage API usage with metered billing.", icon: "⌘" },
];

const steps = [
  { title: "Choose a domain", description: "Select Food, Cosmetic or Education.", icon: "▦" },
  { title: "Configure workspace", description: "Set up your brand, users and settings.", icon: "◈" },
  { title: "Manage & grow", description: "Run operations, track performance and scale.", icon: "↗" },
];

const bars = [35, 52, 43, 68, 57, 82, 72, 95];

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.65, ease: "easeOut" } },
};

const stagger = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.13 } },
};

function DashboardPreview() {
  return (
    <motion.div
      className="hero-visual"
      initial={{ opacity: 0, y: 34, x: 24 }}
      animate={{ opacity: 1, y: 0, x: 0 }}
      transition={{ duration: 0.9, delay: 0.18, ease: [0.22, 1, 0.36, 1] }}
    >
      <motion.span
        className="dashboard-orbit orbit-one"
        aria-hidden="true"
        animate={{ rotate: 360 }}
        transition={{ duration: 34, repeat: Infinity, ease: "linear" }}
      />
      <motion.span
        className="dashboard-orbit orbit-two"
        aria-hidden="true"
        animate={{ rotate: -360 }}
        transition={{ duration: 46, repeat: Infinity, ease: "linear" }}
      />
      <span className="dashboard-glow glow-one" aria-hidden="true" />
      <span className="dashboard-glow glow-two" aria-hidden="true" />

      <motion.div
        className="dashboard-preview"
        animate={{ y: [0, -8, 0], rotateX: [0, 1.2, 0] }}
        transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
        whileHover={{ y: -5, scale: 1.012, transition: { duration: 0.3 } }}
      >
        <div className="dashboard-top">
          <a href="/" className="footer-logo">
  <BrandLogo />
</a>
          <div className="dashboard-top-icons">
            <span>⌕</span><span>♧</span><span className="dashboard-avatar">M</span>
          </div>
        </div>

        <div className="dashboard-body">
          <aside className="dashboard-sidebar">
            <span className="active">▦ Overview</span>
            <span>♙ Tenants</span>
            <span>▤ Workspaces</span>
            <span>♧ Users</span>
            <span>▣ Billing</span>
            <span>⚙ Settings</span>
          </aside>

          <div className="dashboard-content">
            <div className="dashboard-title-row">
              <h3>Platform Overview</h3>
              <span className="dashboard-period"><i /> Live overview</span>
            </div>
            <div className="dashboard-stats">
              {[
                { label: "Total Tenants", value: "128", change: "+12.5%" },
                { label: "Active Users", value: "3,420", change: "+8.2%" },
                { label: "Total Revenue", value: "₹4.86L", change: "+18.4%" },
              ].map((stat, index) => (
                <motion.div
                  key={stat.label}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.55, delay: 0.55 + index * 0.12 }}
                >
                  <span>{stat.label}</span>
                  <strong>{stat.value}</strong>
                  <small>{stat.change} this month</small>
                </motion.div>
              ))}
            </div>

            <div className="dashboard-analytics">
              <div className="analytics-chart">
                <div className="analytics-heading">
                  <strong>Business Growth</strong>
                  <span>Jan — Aug</span>
                </div>
                <div className="chart-bars">
                  {bars.map((height, index) => (
                    <motion.span
                      key={index}
                      initial={{ height: 0, opacity: 0.35 }}
                      animate={{ height: `${height}%`, opacity: 1 }}
                      transition={{ duration: 0.8, delay: 0.75 + index * 0.07, ease: "easeOut" }}
                    />
                  ))}
                </div>
              </div>
              <div className="domain-chart">
                <strong>By Domain</strong>
                <motion.div
                  className="donut-chart"
                  initial={{ rotate: -90, scale: 0.7, opacity: 0 }}
                  animate={{ rotate: 0, scale: 1, opacity: 1 }}
                  transition={{ duration: 0.9, delay: 0.9 }}
                />
                <div className="domain-legend">
                  <span>● Food</span><span>● Cosmetic</span><span>● Education</span>
                </div>
              </div>
            </div>
          </div>
        </div>
        <span className="dashboard-scanline" aria-hidden="true" />
      </motion.div>

      <motion.div className="domain-floating food-floating" animate={{ y: [0, -9, 0], x: [0, 2, 0] }} transition={{ duration: 4.2, repeat: Infinity, ease: "easeInOut" }}>
        <img className="floating-domain-image" src="/domain-images/food.webp" alt="" /> Food
      </motion.div>
      <motion.div className="domain-floating cosmetic-floating" animate={{ y: [0, 8, 0], x: [0, -2, 0] }} transition={{ duration: 4.8, repeat: Infinity, ease: "easeInOut" }}>
        <img className="floating-domain-image" src="/domain-images/cosmetic.webp" alt="" /> Cosmetic
      </motion.div>
      <motion.div className="domain-floating education-floating" animate={{ y: [0, -7, 0], x: [0, 2, 0] }} transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}>
        <img className="floating-domain-image" src="/domain-images/education.webp" alt="" /> Education
      </motion.div>
    </motion.div>
  );
}

function LandingPage() {
  return (
    <main className="tenantos-landing">
      <div className="page-atmosphere" aria-hidden="true">
        <span className="atmosphere-orb orb-a" />
        <span className="atmosphere-orb orb-b" />
        <span className="atmosphere-orb orb-c" />
        <span className="atmosphere-wave wave-a" />
        <span className="atmosphere-wave wave-b" />
      </div>
      <section className="hero-section" id="platform">
      <header className="landing-header">
  <nav className="landing-nav">

    <Link to="/" className="footer-logo">
      <BrandLogo />
    </Link>

    <div className="nav-links">
      <a href="#platform">Platform</a>
      <a href="#solutions">Solutions⌄</a>
      <a href="#features">Features</a>
      <a href="#how-it-works">Resources⌄</a>
    </div>

    <div className="nav-actions">
      <Link to="/select-domain" className="login-button">
        Log In
      </Link>

      <Link to="/select-domain" className="get-started-button">
        Get Started →
      </Link>
      <ThemeToggle />
    </div>

  </nav>
</header>

        <div className="hero-inner">
          <motion.div className="hero-content" initial="hidden" animate="visible" variants={fadeUp}>
            <span className="eyebrow">MULTI-TENANT SAAS PLATFORM</span>
            <h1>One Platform.<span>Every Business Domain.</span></h1>
            <p>Manage Food, Cosmetic and Education workspaces securely under one powerful, multi-tenant platform.</p>
            <div className="hero-actions">
              <a href="/select-domain" className="hero-primary">Get Started <span>→</span></a>
              <a href="#how-it-works" className="hero-secondary">▶ &nbsp; Explore Platform</a>
            </div>
          </motion.div>
          <DashboardPreview />
        </div>
      </section>

      {/* WORKSPACES + COMMAND CENTER */}
      <section className="solutions-section" id="solutions">
        <div className="solutions-layout">
          <div className="solutions-left">
            <motion.div className="workspace-heading" initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}>
              <span className="heading-mark">━━</span>
              <h2>Purpose-built workspaces</h2>
              <p>Domain-specific environments designed for your business needs.</p>
            </motion.div>

            <motion.div className="workspace-grid" variants={stagger} initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.2 }}>
              {domains.map((domain) => (
                <motion.article
                  className={`workspace-card ${domain.className}`}
                  key={domain.title}
                  variants={fadeUp}
                >
                  <div className="workspace-card-copy">
                    <div className="workspace-card-top">
                      <h3>{domain.title}</h3>
                    </div>
                    <p>{domain.description}</p>
                  </div>

                  <motion.div
                    className={`workspace-image-wrap ${domain.className}-art`}
                    animate={{ y: [0, -10, 0], rotate: [0, 1.2, 0, -1.2, 0] }}
                    transition={{
                      duration: domain.title === "Food" ? 4.8 : domain.title === "Cosmetic" ? 5.4 : 5.1,
                      repeat: Infinity,
                      ease: "easeInOut",
                      delay: domain.title === "Food" ? 0 : domain.title === "Cosmetic" ? 0.7 : 1.2,
                    }}
                    whileHover={{ y: -12, scale: 1.045, transition: { duration: 0.25 } }}
                  >
                    <img
                      className="product-art"
                      src={domain.image}
                      alt={domain.alt}
                      loading="lazy"
                    />
                  </motion.div>
                </motion.article>
              ))}
            </motion.div>
          </div>

          <motion.section className="command-card" id="features" initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}>
            <div className="command-heading">
              <h2>One command center</h2>
              <p>A unified dashboard to manage tenants, workspaces, users, billing and performance.</p>
            </div>
            <div className="command-content">
              <div className="command-visual" aria-label="Illustrative TenantOS analytics dashboard">
                <div className="command-preview-top">
                  <div className="command-preview-brand">
                    <img className="preview-brand-mark" src="/tenantos-logo.png" alt="" />
                    <span>TenantOS Analytics</span>
                  </div>
                  <span className="preview-live"><i /> Live</span>
                </div>

                <div className="command-preview-stats">
                  <div><span>Tenants</span><strong>128</strong></div>
                  <div><span>Users</span><strong>3.4k</strong></div>
                  <div><span>Growth</span><strong>+18%</strong></div>
                </div>

                <div className="command-preview-chart">
                  <div className="preview-chart-heading">
                    <strong>Workspace activity</strong>
                    <span>Last 7 months</span>
                  </div>
                  <div className="command-chart">
                    {[35, 52, 68, 48, 82, 65, 94].map((height, index) => (
                      <span key={index} style={{ height: `${height}%` }} />
                    ))}
                  </div>
                  <div className="command-visual-lines"><span /><span /></div>
                </div>
              </div>
              <motion.div className="feature-list" variants={stagger}>
                {features.map((feature) => (
                  <motion.article className="feature-item" key={feature.title} variants={fadeUp}>
                    <div className="feature-icon">{feature.image ? <img src={feature.image} alt="" /> : feature.icon}</div>
                    <div className="feature-copy"><h3>{feature.title}</h3><p>{feature.description}</p></div>
                  </motion.article>
                ))}
              </motion.div>
            </div>
          </motion.section>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="workflow-section" id="how-it-works">
        <motion.div
          className="workflow-heading"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.3 }}
          variants={fadeUp}
        >
          <span className="workflow-eyebrow">A SIMPLE, SECURE SETUP</span>
          <h2>How TenantOS works</h2>
          <p>From choosing your business domain to managing growth — everything happens in one connected workspace.</p>
        </motion.div>

        <motion.div
          className="workflow-steps"
          variants={stagger}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.25 }}
        >
          {steps.map((step, index) => (
            <motion.article className="workflow-item" key={step.title} variants={fadeUp}>
              <div className="workflow-step-top">
                <span className="workflow-number">0{index + 1}</span>
                <span className="workflow-icon">{step.icon}</span>
              </div>
              <div className="workflow-text">
                <h3>{step.title}</h3>
                <p>{step.description}</p>
              </div>
              <span className="workflow-progress" aria-hidden="true"><i /></span>
            </motion.article>
          ))}
        </motion.div>
      </section>

      {/* FOOTER */}
      <footer className="landing-footer">
        <div className="footer-inner">
          <div className="footer-cta">
            <div className="footer-cta-copy">
              <span className="footer-eyebrow">YOUR BUSINESS, ONE PLATFORM</span>
              <h2>Bring every business into one platform.</h2>
              <p>One secure workspace to manage, connect and grow every domain.</p>
            </div>
            <Link to="/select-domain" className="footer-button">
              Get Started Now <span aria-hidden="true">→</span>
            </Link>
          </div>

          <div className="footer-bottom">
            <div className="footer-brand-block">
              <Link to="/" className="footer-logo" aria-label="TenantOS home">
                <BrandLogo />
              </Link>
              <p>One platform. Every business domain.</p>
            </div>

            <nav className="footer-links" aria-label="Footer navigation">
              <a href="#platform">Platform</a>
              <a href="#solutions">Solutions</a>
              <a href="#features">Features</a>
              <a href="#how-it-works">How it works</a>
            </nav>

            <div className="footer-copyright">
              <span>© 2026 TenantOS</span>
              <span>Built for growing businesses.</span>
            </div>
          </div>
        </div>
      </footer>
    </main>
  );
}

export default LandingPage;
