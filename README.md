# KRONOS FITNESS FIELD

Official web application for **KRONOS Fitness Field** (270 Bhaba Nagar, Sanigawan Rd, near Bank of Baroda ATM, Kanpur, Uttar Pradesh 208007).

## Getting Started

1. Install dependencies:

```bash
npm install
```

2. Configure environment variables by copying `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

Set `NEXT_PUBLIC_GYM_WHATSAPP_NUMBER` to the gym owner's WhatsApp number in **international digits-only format** (country code + number, no `+` or spaces — for example `91XXXXXXXXXX`):

```env
NEXT_PUBLIC_GYM_WHATSAPP_NUMBER=
```

> **Note:** Until `NEXT_PUBLIC_GYM_WHATSAPP_NUMBER` is configured, WhatsApp trial and enquiry buttons will display a functional fallback notice instead of generating a broken `wa.me` link.

3. Run the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Scripts

- `npm run dev` — Start local development server
- `npm run build` — Run TypeScript checks and build production bundle
- `npm run start` — Serve production build
- `npm run lint` — Run ESLint
