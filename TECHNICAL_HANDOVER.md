# Banker Expert - Technical Handover Document

> **Project Name:** Banker Expert (AI Banking)
> **Repo name:** `AI_Banking`
> **Monorepo Type:** npm Workspaces
> **Last Updated:** July 2026

---

## Table of Contents

1. [Project Purpose](#1-project-purpose)
2. [Repository Structure](#2-repository-structure)
3. [Tech Stack](#3-tech-stack)
4. [Environment Variables](#4-environment-variables)
5. [Running the Monorepo](#5-running-the-monorepo)
6. [Backend Architecture and API Reference](#6-backend-architecture-and-api-reference)
7. [Frontend Architecture and Pages](#7-frontend-architecture-and-pages)
8. [End-to-End Data Flow](#8-end-to-end-data-flow)
9. [Supported Blockchain Networks](#9-supported-blockchain-networks)
10. [Known Issues and Tech Debt](#10-known-issues-and-tech-debt)
11. [Testing](#11-testing)
12. [Deployment Notes](#12-deployment-notes)

---

## 1. Project Purpose

**Banker Expert** is a full-stack AI-powered crypto portfolio analysis platform. It acts as a personal financial advisor for crypto users: given a blockchain wallet address and network, it fetches all on-chain transactions, calculates profit/loss and trading statistics, and sends them to a local LLM (Ollama running `gemma3:4b`) to generate personalized tax and investment insights.

The AI insights are personalized per user using a set of 10 investment preference scores (1-10 scale) stored in the user profile.

---

## 2. Repository Structure

```
AI_Banking/                          <- Monorepo root (npm workspaces)
|-- package.json                     <- Root: workspace config + `npm run dev`
|-- package-lock.json
|-- .env                             <- Runtime secrets (NOT committed)
|-- .env.example                     <- Template for setting up .env
|-- .gitignore
|-- README.md
|-- TECHNICAL_HANDOVER.md            <- This document
|-- readmeFiles/
|   `-- Diagram.png
|
|-- backend/                         <- Node.js / Express workspace
|   |-- package.json
|   `-- src/
|       |-- api.js                   <- Server entry point
|       |-- database/
|       |   `-- db.js                <- MongoDB connection
|       |-- models/
|       |   `-- userModel.js         <- Mongoose User schema
|       |-- middlewares/
|       |   `-- verifyToken.js       <- JWT auth middleware
|       |-- routes/
|       |   |-- authenticationRoute.js
|       |   |-- reportRoute.js
|       |   `-- userRoutes.js
|       |-- controllers/
|       |   |-- authenticationController.js
|       |   |-- reportController.js
|       |   `-- userController.js
|       |-- services/
|       |   |-- authentication/
|       |   |   |-- authentication.js  <- Barrel export
|       |   |   |-- login.js
|       |   |   |-- register.js
|       |   |   |-- delete.js
|       |   |   |-- update.js
|       |   |   `-- update/
|       |   |       |-- updateEmail.js
|       |   |       |-- updatePassword.js
|       |   |       `-- updatePreferences.js
|       |   |-- report/
|       |   |   |-- generateReport.js          <- Report orchestrator
|       |   |   |-- generateActionReport.js    <- Trade stats (FIFO)
|       |   |   |-- generateProfitAndLossReport.js
|       |   |   `-- generateLlmAnalysis.js     <- Ollama LLM call
|       |   `-- user/
|       |       `-- getUserPreferencesByUsername.js
|       |-- externals/
|       |   `-- abstractLayersForAPI/
|       |       `-- fetchWalletData/
|       |           |-- fetchWalletData.js           <- Chain router
|       |           `-- fetchTokensAndNativeWalletData.js
|       |-- utils/
|       |   `-- jsonResponses/
|       |       |-- jsonResponses.js
|       |       `-- responsesModules/
|       |           |-- successModule.js
|       |           |-- badRequestModule.js
|       |           |-- notFoundModule.js
|       |           |-- unauthorizedModule.js
|       |           `-- internalErrorModule.js
|       `-- tests/
|           |-- controllers/
|           |-- externals/
|           `-- services/
|
`-- frontend/                        <- React workspace
    |-- package.json
    |-- tailwind.config.js
    |-- postcss.config.js
    |-- .env                         <- PORT=3001
    `-- src/
        |-- index.js
        |-- App.js                   <- Router + route definitions
        |-- assets/
        |   `-- images/
        |       |-- Logo.png
        |       |-- accounting-office.png
        |       |-- nyc-skyline.png
        |       `-- businessmen-handshake.png
        |-- utils/
        |   |-- ProtectedRoute.js    <- JWT guard component
        |   `-- decodeJWT.js
        `-- components/
            |-- Home/
            |-- ProfilePage/
            |-- ReportPage/
            |-- LoginPopup/
            |-- RegisterPopup/
            |-- DeletePopup/
            |-- UpdateEmailPopup/
            |-- UpdatePasswordPopup/
            `-- Popup/
```

---

## 3. Tech Stack

### Backend

| Layer | Technology | Version |
|---|---|---|
| Runtime | Node.js | v22.14.0 |
| Framework | Express.js | ^5.1.0 |
| Database | MongoDB via Mongoose | ^8.13.2 |
| Authentication | jsonwebtoken (JWT) | ^9.0.2 |
| Password Hashing | bcryptjs | ^3.0.2 |
| Blockchain Data | Moralis SDK | ^2.27.2 |
| AI / LLM | Ollama REST API, model gemma3:4b | - |
| HTTP Client | axios | ^1.9.0 |
| Environment Config | dotenv | ^16.5.0 |
| Process Monitor | nodemon (dev only) | ^3.0.2 |
| Testing | Jest | ^29.0.0 |

### Frontend

| Layer | Technology | Version |
|---|---|---|
| Framework | React | ^18.2.0 |
| Routing | React Router DOM | ^7.6.0 |
| HTTP Calls | Native fetch API | - |
| JWT Decoding | jwt-decode | ^4.0.0 |
| Icons | Font Awesome | ^0.2.2 |
| CSS Utility | Tailwind CSS | ^3.4.17 |
| Bundler | react-scripts (CRA) | 5.0.1 |

### Infrastructure

| Concern | Tool |
|---|---|
| Monorepo management | npm Workspaces |
| Concurrent process start | concurrently |
| LLM inference server | Ollama (runs separately, Docker recommended) |
| Database hosting | MongoDB Atlas (cloud) |

---

## 4. Environment Variables

Copy `.env.example` to `.env` in the **repo root** and fill in real values:

```
MONGO_URI=mongodb+srv://admin:<db_password>@cluster0.u7vuvuk.mongodb.net/
JWT_SECRET=your_jwt_secret_here
MORALIS_API_KEY=your_moralis_api_key_here
NODE_ENV=development
PORT=8000
```

**Critical notes:**
- `MORALIS_API_KEY` is required for ALL report functionality. Get one at https://moralis.io/
- `MONGO_URI` is required for login, register, and all auth endpoints
- `JWT_SECRET` must remain the same across restarts - changing it invalidates all existing tokens

The backend loads `.env` from the repo root via:
```js
require('dotenv').config({ path: require('path').resolve(__dirname, '../../.env') });
```
This line is in `backend/src/api.js`.

### Frontend Environment

`frontend/.env` only needs:
```
PORT=3001
```
This prevents port conflicts since CRA defaults to 3000.

---

## 5. Running the Monorepo

```bash
# Install all workspace dependencies from repo root
npm install

# Run both backend and frontend concurrently
npm run dev
```

| Script | What it does |
|---|---|
| `npm run dev` | Runs backend + frontend concurrently |
| `npm run start:backend` | Runs backend only (node src/api.js) |
| `npm run start:frontend` | Runs frontend only (react-scripts start) |

**Service URLs:**

| Service | URL |
|---|---|
| Backend API | http://localhost:8000 |
| Frontend App | http://localhost:3001 |
| Ollama LLM | http://ollama:11434 (Docker internal hostname) |

**WARNING:** Ollama must be running separately for AI insights to work. If `http://ollama:11434` is unreachable, the report endpoint will throw an error.

---

## 6. Backend Architecture and API Reference

The backend follows a layered architecture:

```
Request -> Route -> Middleware -> Controller -> Service -> [Model / External API] -> Response
```

### 6.1 Entry Point - backend/src/api.js

- Loads `.env` from repo root
- Calls `connectDB()` to establish MongoDB connection
- Mounts three route groups: `/auth`, `/report`, `/user`
- Starts Express server on port 8000

### 6.2 Database Layer - backend/src/database/db.js

- Connects to MongoDB using `MONGO_URI` from environment
- If `MONGO_URI` is null/undefined, connection is skipped silently

### 6.3 Data Model - User Schema (backend/src/models/userModel.js)

Single MongoDB collection: **users**

| Field | Type | Constraints |
|---|---|---|
| username | String | Required, unique, trimmed |
| password | String | Required, stored as bcrypt hash |
| email | String | Required, unique, lowercase, regex validated |
| riskAversion | Number | Required, 1-10 |
| volatilityTolerance | Number | Required, 1-10 |
| growthFocus | Number | Required, 1-10 |
| cryptoExperience | Number | Required, 1-10 |
| innovationTrust | Number | Required, 1-10 |
| impactInterest | Number | Required, 1-10 |
| diversification | Number | Required, 1-10 |
| holdingPatience | Number | Required, 1-10 |
| monitoringFrequency | Number | Required, 1-10 |
| adviceOpenness | Number | Required, 1-10 |
| createdAt / updatedAt | Date | Auto-managed (timestamps: true) |

The 10 preference fields (1-10 scale) are used to **personalize AI insights** - they are injected into the Ollama LLM prompt alongside wallet transaction data.

### 6.4 Middleware - backend/src/middlewares/verifyToken.js

JWT verification middleware applied to all protected routes:
- Reads `Authorization: Bearer <token>` header
- Verifies token signature against `JWT_SECRET`
- On success: attaches decoded payload to `req.user` (contains `{ username }`)
- On failure: throws an error

### 6.5 Routes

**authenticationRoute.js - mounted at /auth**

| Method | Path | Auth | Controller |
|---|---|---|---|
| POST | /auth/login | No | loginController |
| POST | /auth/register | No | registerController |
| PATCH | /auth/update | JWT | updateUserController |
| PATCH | /auth/updateEmail | JWT | updateEmailController |
| PATCH | /auth/updatePassword | JWT | updatePasswordController |
| PATCH | /auth/updatePreferences | JWT | updatePreferencesController |
| DELETE | /auth/delete | JWT | deleteUserController |

**reportRoute.js - mounted at /report**

| Method | Path | Auth | Controller |
|---|---|---|---|
| POST | /report | JWT | reportController |

**userRoutes.js - mounted at /user**

| Method | Path | Auth | Controller |
|---|---|---|---|
| POST | /user/preferences | JWT | getUserPreferencesController |

### 6.6 Controllers (backend/src/controllers/)

Controllers are thin - they validate request shape, delegate to a service, and return standardized JSON.

**authenticationController.js**

| Function | Service | Error Handling |
|---|---|---|
| loginController | authService.login(username, password) | Invalid credentials -> 401; others -> 500 |
| registerController | authService.register(userData) | User already exists -> 400; others -> 500 |
| deleteUserController | authService.deleteUser(body) | User not found -> 404; others -> 500 |
| updateUserController | authService.updateUser(body) | User not found -> 404; others -> 500 |
| updateEmailController | authService.updateEmail(username, newEmail) | Missing fields -> 400; not found -> 404 |
| updatePasswordController | authService.updatePassword(username, newPassword) | Missing fields -> 400; not found -> 404 |
| updatePreferencesController | authService.updatePreferences(username, prefs) | Invalid range -> 400; not found -> 404 |

**reportController.js** - Requires `walletAddress` and `chain` in body + `req.user.username` from JWT. Calls `generateReport()`.

**userController.js** - Reads `username` from `req.params`. Calls `getUserPreferencesByUsername()`.

### 6.7 Services Layer (backend/src/services/)

Services contain all business logic. They are pure async functions with no HTTP knowledge.

**Authentication Services:**

`register.js`:
1. Checks for existing user by username OR email ($or query)
2. Hashes password with bcrypt (salt rounds: 10)
3. Creates and saves new User document (defaults all preferences to 5)
4. Returns sanitized user object (no password)

`login.js`:
1. Finds user by username
2. Compares password with bcrypt hash
3. Signs JWT with { username } payload, 1h expiry
4. Returns signed token string

`update/updateEmail.js` - Finds user, validates email uniqueness, saves
`update/updatePassword.js` - Finds user, hashes new password, saves
`update/updatePreferences.js` - Validates all preference values are 1-10, saves

**Report Services:**

`generateReport.js` - Main orchestrator, calls all other report services in sequence:

```
generateReport(username, walletAddress, chain)
  |
  |-- fetchWalletData(walletAddress, chain)         -> { chain, balances, transactions }
  |-- getUserPreferencesByUsername(username)         -> { riskAversion, ... 9 more }
  |
  |-- generateActionReport(walletData)              -> { totalActions, tradingVolume, ... }
  |-- generateProfitAndLossReport(walletData)       -> { Gains, Loss, Fees, ... }
  `-- generateLlmAnalysis(walletData, userPrefs)    -> "Tax Insights: ...\nInvestment Advice: ..."

Returns: { balances, actions, profitAndLoss, insights }
```

`generateActionReport.js` - FIFO-based trade statistics:
- Total actions, buy/sell counts, trading volume
- Average, longest, shortest holding duration in days
- Average, max, min trade size
- First and last transaction dates

`generateProfitAndLossReport.js` - Cumulative P&L:
- Total buy/sell amounts, total fees paid
- Realized loss (absolute), portfolio return percent
- Current holdings (net = received minus sent)

`generateLlmAnalysis.js` - LLM integration:
- Sends wallet data + user preferences as JSON to Ollama
- Model: gemma3:4b
- Endpoint: http://ollama:11434/api/generate
- Prompt instructs model to act as "a crypto tax advisor and investment analyst"
- Returns two sections: Tax Insights (max 3 bullets) + Investment Advice (max 3 bullets)

**User Service:**

`getUserPreferencesByUsername.js` - Fetches and returns only the 10 preference fields from the User document.

### 6.8 External API Abstraction Layer (backend/src/externals/)

Isolates all third-party API calls from business logic.

`fetchWalletData.js` - Converts human-readable chain name to Moralis hex chain ID:

| Input | Hex ID |
|---|---|
| ethereum | 0x1 |
| polygon | 0x89 |
| avalanche | 0xa86a |
| arbitrum | 0xa4b1 |
| optimism | 0x10 |
| fantom | 0xfa |
| binance | 0x38 |
| sepolia | 0xaa36a7 |

`fetchTokensAndNativeWalletData.js` - Moralis API calls:
1. `initializeMoralis()` - Lazy singleton init of Moralis SDK
2. `getBalances(address, chain)` - Fetches native ETH balance + ERC-20 token balances
3. `getTransactions(address, chain)` - Fetches native txs + token transfers, merges, sorts by timestamp DESC, classifies as send/receive based on from_address

**Returned wallet data shape:**
```json
{
  "chain": "ethereum",
  "balances": {
    "nativeBalance": { "symbol": "ETH", "balance": 1.5 },
    "tokens": [{ "symbol": "USDC", "balance": 500.0 }]
  },
  "transactions": [
    {
      "txid": "0xabc...",
      "timestamp": "2024-01-15T10:30:00.000Z",
      "type": "send",
      "fee": 0.00021,
      "amount": 0.5,
      "symbol": "ETH",
      "isNative": true
    }
  ]
}
```

### 6.9 Utilities - JSON Response Helpers (backend/src/utils/jsonResponses/)

All API responses follow a consistent envelope structure:

| Helper | Usage |
|---|---|
| successJsonResponse(data) | Successful operations |
| badRequestJsonResponse(msg) | Validation failures, missing fields |
| notFoundJsonResponse(msg) | User not found |
| unauthorizedJsonResponse(msg) | Invalid credentials |
| internalErrorJsonResponse(msg) | Unhandled exceptions |

NOTE: HTTP status codes are embedded in the JSON body, NOT set on the HTTP response object.

### 6.10 Full API Endpoint Reference

**POST /auth/login**

Request:
```json
{ "username": "hamza", "password": "secret123" }
```
Success response:
```json
{ "status": 200, "data": "eyJhbGciOi..." }
```

---

**POST /auth/register**

Request:
```json
{
  "username": "hamza",
  "password": "secret123",
  "email": "hamza@example.com",
  "riskAversion": 7,
  "volatilityTolerance": 4,
  "growthFocus": 8,
  "cryptoExperience": 6,
  "innovationTrust": 5,
  "impactInterest": 3,
  "diversification": 9,
  "holdingPatience": 7,
  "monitoringFrequency": 5,
  "adviceOpenness": 8
}
```
All 10 preference fields default to 5 if omitted.

---

**PATCH /auth/updateEmail** (JWT required)

Request: `{ "username": "hamza", "newEmail": "new@example.com" }`

**PATCH /auth/updatePassword** (JWT required)

Request: `{ "username": "hamza", "newPassword": "newSecret456" }`

**PATCH /auth/updatePreferences** (JWT required)

Request: `{ "username": "hamza", "riskAversion": 9, "growthFocus": 7, ... }`
All preference values must be integers between 1 and 10.

**DELETE /auth/delete** (JWT required)

Request: `{ "username": "hamza" }`

---

**POST /report** (JWT required)

Request:
```json
{ "walletAddress": "0xAbC123...", "chain": "ethereum" }
```

Success response:
```json
{
  "status": 200,
  "data": {
    "balances": {
      "nativeBalance": { "symbol": "ETH", "balance": 1.234 },
      "tokens": [{ "symbol": "USDC", "balance": 500 }]
    },
    "actions": {
      "calculationMethod": "FIFO",
      "totalActions": 42,
      "tradingVolume": 15.5,
      "buyActions": 25,
      "sellActions": 17,
      "avgHoldDurationDays": 12.5,
      "longestHoldDays": 45.0,
      "shortestHoldDays": 0.0,
      "avgTradeSize": 0.36904762,
      "firstTransactionDate": "2023-01-10T08:00:00.000Z",
      "lastTransactionDate": "2024-06-15T14:22:00.000Z"
    },
    "profitAndLoss": {
      "Gains": 8.5,
      "Loss": 0.12345678,
      "Fees": 0.00421,
      "startDate": "2023-01-10T08:00:00.000Z",
      "endDate": "2024-06-15T14:22:00.000Z",
      "currentHoldings": 1.23,
      "portfolioReturnPercent": -1.45
    },
    "insights": "**Tax Insights**\n- Realized losses may offset future gains...\n\n**Investment Advice**\n- High sell frequency suggests overtrading..."
  }
}
```

**POST /user/preferences** (JWT required)

Request param: `username` via `req.params`.
Returns: Object with all 10 preference fields.

---

## 7. Frontend Architecture and Pages

The frontend is a standard Create React App project using React Router v7 for client-side navigation.

### 7.1 Routing (src/App.js)

| Route | Component | Protected |
|---|---|---|
| / | Home | No (public) |
| /profile | ProfilePage | Yes - JWT required |
| /report | ReportPage | Yes - JWT required |

### 7.2 Authentication State Management

- JWT token stored in `localStorage` under key `jwt_token`
- `ProtectedRoute.js` decodes token with `jwt-decode`, checks `exp` claim, redirects to `/` if expired or missing
- `Home.js` checks localStorage on mount to show correct nav state
- Token is NOT stored in React state - always read fresh from localStorage

### 7.3 Pages

**/ - Home (Landing Page)**
File: `components/Home/Home.js`

- Marketing landing page with hero section, image strips, and CTA
- Nav shows Login button when unauthenticated (opens LoginPopup)
- Nav shows Profile icon + Logout when authenticated
- "Get Your Report" button navigates to /report or triggers login popup
- Uses static images from `assets/images/`

---

**/profile - Profile Page (JWT protected)**
File: `components/ProfilePage/ProfilePage.js`

Two sections:

Investment Preferences:
- 10 range sliders (1-10) for all preference fields
- "Save Preferences" button calls PATCH /api/auth/updatePreferences

KNOWN BUG: ProfilePage uses `localStorage.getItem('token')` (wrong key, should be `jwt_token`) and calls `/api/auth/updatePreferences` (wrong relative URL, should be `http://localhost:8000/auth/updatePreferences`). Save preferences is currently broken.

Account Settings:
- Update Email button - opens UpdateEmailPopup
- Update Password button - opens UpdatePasswordPopup
- Delete My Account button - opens DeletePopup

---

**/report - Report Page (JWT protected)**
File: `components/ReportPage/ReportPage.js`

- Form with wallet address text input and chain dropdown (Bitcoin, Ethereum)
- On submit: calls POST http://localhost:8000/report with JWT in Authorization header
- Shows loading state during fetch
- On success: renders report in two cards (Actions, P&L) + Insights section
- On error: displays error message

NOTE: Chain dropdown only shows Bitcoin and Ethereum, but backend supports 8 chains. Extend options without backend changes.

### 7.4 Popup Components

| Component | Purpose | API Called |
|---|---|---|
| LoginPopup | Username + Password form, stores JWT | POST /auth/login |
| RegisterPopup | Registration with all 10 preference sliders | POST /auth/register |
| DeletePopup | Account deletion confirmation | DELETE /auth/delete |
| UpdateEmailPopup | New email input | PATCH /auth/updateEmail |
| UpdatePasswordPopup | New password input | PATCH /auth/updatePassword |

### 7.5 Utility Components

`utils/ProtectedRoute.js` - HOC that wraps routes. Redirects to / if no valid JWT in localStorage.
`utils/decodeJWT.js` - Helper to decode JWT token payload using jwt-decode.

---

## 8. End-to-End Data Flow

### Report Generation Flow

```
User (Browser)
     |
     | POST /report
     | Authorization: Bearer <jwt>
     | Body: { walletAddress, chain }
     v
verifyToken middleware
     | Decodes JWT -> req.user = { username: "hamza" }
     v
reportController
     | Extracts walletAddress, chain, username
     v
generateReport(username, walletAddress, chain)
     |
     |-> fetchWalletData("0x...", "ethereum")
     |       |
     |       `-> fetchTokensAndNativeWalletData("0x...", "0x1")
     |               |
     |               |-- Moralis getNativeBalance()         -> ETH balance
     |               |-- Moralis getWalletTokenBalances()   -> ERC-20 balances
     |               |-- Moralis getWalletTransactions()    -> native txs
     |               `-- Moralis getWalletTokenTransfers()  -> token txs
     |               Returns: { chain, balances, transactions[] }
     |
     |-> getUserPreferencesByUsername("hamza")
     |       `-- MongoDB User.findOne() -> preferences object
     |
     |-> generateActionReport(walletData)
     |       `-- FIFO analysis -> stats object
     |
     |-> generateProfitAndLossReport(walletData)
     |       `-- Cumulative sums -> P&L object
     |
     `-> generateLlmAnalysis(walletData, userPreferences)
             `-- POST http://ollama:11434/api/generate
                     model: gemma3:4b
                     prompt: wallet data + user prefs as JSON
                 Returns: AI insight text string

Final response: { balances, actions, profitAndLoss, insights }
```

### Authentication Flow

```
User enters credentials
     |
     | POST /auth/login
     v
loginController -> authService.login(username, password)
     |
     |-- User.findOne({ username })
     |-- bcrypt.compare(password, hash)
     |-- jwt.sign({ username }, JWT_SECRET, { expiresIn: "1h" })
     `-- Returns: signed JWT token string
     |
     v
Frontend stores token in localStorage["jwt_token"]
     |
     v
All subsequent protected requests include:
Authorization: Bearer <token>
```

---

## 9. Supported Blockchain Networks

| Chain Input | Moralis Hex ID | Native Token |
|---|---|---|
| ethereum | 0x1 | ETH |
| polygon | 0x89 | MATIC |
| avalanche | 0xa86a | AVAX |
| arbitrum | 0xa4b1 | ETH |
| optimism | 0x10 | ETH |
| fantom | 0xfa | FTM |
| binance | 0x38 | BNB |
| sepolia | 0xaa36a7 | ETH (testnet) |

---

## 10. Known Issues and Tech Debt

| # | Location | Issue | Severity |
|---|---|---|---|
| 1 | ProfilePage.js | Uses wrong localStorage key ('token' instead of 'jwt_token') | High |
| 2 | ProfilePage.js | Calls /api/auth/updatePreferences (wrong relative URL) instead of http://localhost:8000/auth/updatePreferences | High |
| 3 | ReportPage.js | report.actions.coin, report.profitAndLoss.Gain, report.profitAndLoss.Sum don't match actual backend field names (chain, Gains, no Sum field) | High |
| 4 | ReportPage.js | Chain dropdown only shows Bitcoin and Ethereum; backend supports 8 chains | Medium |
| 5 | generateLlmAnalysis.js | Ollama host is hardcoded as http://ollama:11434 (Docker-only hostname). Fails in local dev without Docker | Medium |
| 6 | verifyToken.js | Throws raw errors on auth failure instead of returning HTTP 401 | Medium |
| 7 | fetchTokensAndNativeWalletData.js:138 | References undefined variable `coinType` instead of `coinSymbol` in catch error message | Low |
| 8 | db.js | useNewUrlParser and useUnifiedTopology are deprecated options (generates driver warnings) | Low |
| 9 | api.js | CORS is fully open (no origin restrictions) - must be locked down before production | Medium |

---

## 11. Testing

Tests are in `backend/src/tests/` mirroring the source structure:

```
backend/src/tests/
|-- controllers/
|-- externals/
`-- services/
```

- Test runner: Jest
- Test environment: Node (configured in backend/package.json)
- In-memory MongoDB: mongodb-memory-server (for database tests)

Run tests:
```bash
# From repo root
npm --workspace backend test

# Or from backend directory
cd backend && npm test
```

---

## 12. Deployment Notes

**LLM (Ollama):**
The backend calls `http://ollama:11434` - this hostname resolves inside Docker networks. In Docker Compose, the Ollama service must be named `ollama`. For local dev without Docker, either run Ollama locally on port 11434 and patch the URL to `http://localhost:11434`, or use Docker Compose.

**CORS:**
Currently `app.use(cors())` allows all origins. Add an allowlist before production.

**JWT Expiry:**
Tokens expire in 1 hour. No refresh token mechanism exists yet.

**Frontend API Base URL:**
Hardcoded to `http://localhost:8000` in ReportPage.js. Use `REACT_APP_API_URL` env variable for multi-environment deployments.

**MongoDB:**
Hosted on MongoDB Atlas. Ensure the IP allowlist includes your server's outbound IP.

**MORALIS_API_KEY:**
Required for all blockchain data fetching. Without it, the entire report endpoint fails. Get a free key at https://moralis.io/

---

*This document was generated from a full codebase review of the AI_Banking monorepo.*
