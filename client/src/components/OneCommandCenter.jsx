
import { motion } from "framer-motion";
import "./OneCommandCenter.css";

const features = [
  {
    icon: "◇",
    title: "Tenant Isolation",
    description:
      "Keep each business's data separate, private and secure.",
  },
  {
    icon: "✧",
    title: "White-label Branding",
    description:
      "Deliver a unique branded experience for every tenant.",
  },
  {
    icon: "♙",
    title: "Role-based Access",
    description:
      "Manage permissions with flexible role-level controls.",
  },
  {
    icon: "⌘",
    title: "Metered API Billing",
    description:
      "Track and manage API usage with metered billing.",
  },
];

const containerVariants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.15,
    },
  },
};

const itemVariants = {
  hidden: {
    opacity: 0,
    y: 30,
  },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.65,
      ease: "easeOut",
    },
  },
};

export default function OneCommandCenter() {
  return (
    <section className="command-section">

      <div className="command-heading">
        <span className="command-line"></span>

        <h2>One command center</h2>

        <p>
          A unified dashboard to manage tenants, workspaces,
          users, billing and performance.
        </p>
      </div>

      <div className="command-layout">

        {/* LEFT: Dashboard Preview */}

        <motion.div
          className="dashboard-preview"
          initial={{ opacity: 0, x: -45 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.8 }}
        >
          <div className="dashboard-window">

            <div className="dashboard-topbar">
              <div className="dashboard-brand">
                <img className="command-brand-logo" src="/tenantos-logo.png" alt="" />
                TenantOS
              </div>

              <div className="dashboard-dots">
                <span></span>
                <span></span>
                <span></span>
              </div>
            </div>

            <div className="dashboard-body">

              <aside className="dashboard-sidebar">
                <span className="active-menu">▦ Overview</span>
                <span>♙ Tenants</span>
                <span>▤ Workspaces</span>
                <span>♧ Users</span>
                <span>▣ Billing</span>
                <span>⚙ Settings</span>
              </aside>

              <div className="dashboard-content">

                <h3>Platform Overview</h3>

                <div className="dashboard-stats">
                  <div>
                    <small>Total Tenants</small>
                    <strong>128</strong>
                  </div>

                  <div>
                    <small>Active Users</small>
                    <strong>3,420</strong>
                  </div>

                  <div>
                    <small>Revenue</small>
                    <strong>₹4.86L</strong>
                  </div>
                </div>

                <div className="dashboard-analytics">
                  <div className="analytics-chart">
                    <h4>Business Growth</h4>

                    <div className="chart-bars">
                      {[38, 55, 46, 72, 61, 85, 68, 96].map(
                        (height, index) => (
                          <span
                            key={index}
                            style={{ height: `${height}%` }}
                          />
                        )
                      )}
                    </div>
                  </div>

                  <div className="domain-chart">
                    <h4>By Domain</h4>
                    <div className="donut-chart"></div>
                    <div className="domain-labels">
                      <span>● Food</span>
                      <span>● Cosmetic</span>
                      <span>● Education</span>
                    </div>
                  </div>
                </div>

              </div>
            </div>

          </div>
        </motion.div>

        {/* RIGHT: Features */}

        <motion.div
          className="command-features"
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.2 }}
        >
          {features.map((feature) => (
            <motion.div
              className="command-feature-card"
              key={feature.title}
              variants={itemVariants}
              whileHover={{
                y: -5,
                scale: 1.015,
              }}
              transition={{ duration: 0.25 }}
            >
              <div className={`feature-icon ${feature.title === "Tenant Isolation" ? "feature-brand-icon" : ""}`}>
                {feature.title === "Tenant Isolation" ? <img src="/tenantos-logo.png" alt="" /> : feature.icon}
              </div>

              <div className="feature-content">
                <h3>{feature.title}</h3>
                <p>{feature.description}</p>
              </div>
            </motion.div>
          ))}
        </motion.div>

      </div>
    </section>
  );
}
