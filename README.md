# AI Code Review Assistant // Autonomous Review Engine

A production-grade code review and architectural auditing platform featuring the **Shipcraft** obsidian-and-amber design system, powered by a **Node.js/Express** backend and Groq AI inference.

---

## 📁 Repository Structure

The project conforms to industry-standard modular full-stack conventions:

```text
mini project/
├── backend/                      # Node.js + Express + Groq AI Engine
│   ├── src/
│   │   ├── config/               # Environment & configuration loader
│   │   ├── controllers/          # Request handlers (Review, Health, Auth, Report)
│   │   ├── middlewares/          # Code-only validation & error guards
│   │   ├── models/               # Thread-safe in-memory store
│   │   ├── prompts/              # Principal Architect review prompts
│   │   ├── routes/               # Modular REST endpoints (/api/v1/...)
│   │   ├── services/             # Groq SDK & static AST heuristic engine
│   │   ├── utils/                # Standardized ApiResponse wrappers
│   │   ├── app.js                # Express app setup & CORS guards
│   │   └── server.js             # HTTP server entrypoint & graceful shutdown
│   ├── .env                      # Active environment variables
│   ├── .env.example              # Environment variable template
│   └── package.json              # Backend package manifest
│
├── frontend/                     # Shipcraft Premium Client UI
│   ├── css/                      # Modular Stylesheets
│   │   └── style.css             # Obsidian & amber design system styles
│   ├── js/                       # Modular Client Scripts
│   │   └── app.js                # Interactive runtime, AST scan & diff renderer
│   ├── assets/                   # Media & graphics
│   ├── index.html                # Semantic HTML5 entrypoint
│   ├── server.js                 # Zero-dependency local dev server
│   └── package.json              # Frontend package manifest
│
├── tests/                        # Automated Test Suites
│   ├── unit/                     # Unit Tests
│   │   └── validation.test.js    # Code-only validation & non-code rejection (24 cases)
│   ├── integration/              # Integration Tests
│   │   └── review.test.js        # Algorithmic complexity & optimization audit (10 cases)
│   └── runTests.js               # Master test suite runner
│
├── scripts/                      # Developer Tooling & Launchers
│   └── dev.js                    # Zero-dependency concurrent launcher
│
├── docs/                         # Technical Documentation
│   ├── API.md                    # REST API reference & schemas
│   └── ARCHITECTURE.md           # System architecture & data flow diagrams
│
├── .gitignore                    # Production root gitignore
├── dev.js                        # Root launcher delegate
├── package.json                  # Root orchestration manifest
├── README.md                     # Master documentation
└── run.bat                       # One-click Windows desktop launcher
```

---

## 🚀 Quick Start (Single Command)

### Option 1: Terminal
From the project root directory:

```powershell
npm run dev
```

### Option 2: Windows Launcher
Double-click **`run.bat`** in the root directory.

- **Frontend Client**: http://localhost:3000
- **Backend API**: http://localhost:5000/api/v1
- **API Health Check**: http://localhost:5000/api/v1/health

---

## 🧪 Automated Testing

Run the complete test suite (both code-only guard tests and optimal algorithm tests):

```powershell
npm test
```

Or run individual suites:
- **Unit Validation**: `npm run test:unit`
- **Integration Audit**: `npm run test:integration`

---

## 📚 Technical Documentation

- [REST API Reference](file:///docs/API.md)
- [System Architecture & Data Flow](file:///docs/ARCHITECTURE.md)
