TenantOS/
├── docs/                          # All team documentation & research
│   ├── research/                  # EDUCATION_DOMAIN.md (Sufi), FOOD_DOMAIN.md (Priya), COSMETICS_DOMAIN.md (Noor)
│   ├── Theme&Design.md            # Confirmed Blue palette & UI rules
│   └── WORK_DISTRIBUTION.md       # Team roles & task split
│
├── client/                        # React (Vite) + Tailwind Frontend
│   ├── src/
│   │   ├── components/            # Shared UI components (Navbar, Sidebar, Buttons)
│   │   ├── context/               # Theme & Auth state
│   │   ├── pages/
│   │   │   ├── public/            # [Mariyam] LandingPage.jsx, LoginPage.jsx, DomainSelect.jsx
│   │   │   ├── food/              # [Priya] Food domain workspace UI (later stage)
│   │   │   ├── cosmetics/         # [Noor] Cosmetics domain workspace UI (later stage)
│   │   │   └── education/         # [Sufi] Education domain workspace UI (later stage)
│   │   ├── App.jsx                # [Shared Entry] Route definitions
│   │   └── index.css              # [Shared Entry] Tailwind + Blue palette CSS variables
│   └── package.json
│
├── server/                        # Node.js + Express + MongoDB Backend
│   ├── config/                    # [Sufi] MasterDB connection setup
│   ├── models/
│   │   ├── master/                # [Sufi] Tenant.js (stores company name, subdomain, domain, dbUri, theme)
│   │   └── tenant/                # Isolated company schemas (User, Role, WorkspaceItem)
│   ├── middleware/                # [Sufi] tenantResolver.js (reads subdomain & connects isolated DB)
│   ├── routes/                    # API routes (authRoutes.js, tenantRoutes.js, workspaceRoutes.js)
│   ├── controllers/               # Route logic
│   └── server.js                  # [Shared Entry] Express server setup
│
└── README.md
