# Tradish API

Private Node.js/Express backend for Tradish. The backend lives beside the Vite frontend and is deployed as a separate service.

## Requirements

- Node.js 20+
- npm

## Local setup

```bash
cd server
cp .env.example .env
npm install
npm run dev
```

The API starts on port 4000 by default. Verify it at:

```
GET http://localhost:4000/api/health
```

## Architecture boundary

- Supabase remains the primary database for Tradish orders and application data.
- MongoDB will be used only by the Echo8V notification package to persist webhook processing records.
- All secrets and payment-related credentials stay in this backend's environment; never expose them through Vite `VITE_*` variables.
- The Echo8V webhook endpoint must use `express.raw({ type: "application/json" })` before the global JSON parser. It will be wired in a later phase.

## Environment

Copy `.env.example` to `.env`. Never commit real environment files or credentials.
