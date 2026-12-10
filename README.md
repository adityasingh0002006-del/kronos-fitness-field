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

## Local FastAPI admin dashboard

The public website runs in Next.js. Admin authentication and member management use the existing FastAPI service and the existing SQLite file at `kronos.db`. The admin service binds only to `127.0.0.1` for local use; it is not exposed publicly. The Next.js `/admin` links open the local FastAPI admin portal in the same browser.

### One-time local setup

From PowerShell in the repository root:

```powershell
Set-Location C:\Users\adity\Desktop\gym
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python scripts\migrate_sqlite_auth.py
python scripts\setup_admin.py
```

The migration makes a timestamped backup beside `kronos.db` before adding the `admins.is_active` field and the `admin_sessions` and `admin_login_attempts` tables. It verifies that existing account, member, and workout row counts are unchanged. Run it with FastAPI stopped.

The admin setup command prompts without echoing the password. With the existing single admin row, it resets and activates that account without changing its username. If there is no admin row, it prompts for a username and creates one. It refuses ambiguous multiple-admin state. Passwords are bcrypt-hashed; they are never printed.

### Start FastAPI locally

In a new PowerShell window, set a fresh session secret without printing it:

```powershell
Set-Location C:\Users\adity\Desktop\gym
.\.venv\Scripts\Activate.ps1
$secretBytes = New-Object byte[] 32
$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$rng.GetBytes($secretBytes)
$env:SESSION_SECRET_KEY = [Convert]::ToBase64String($secretBytes)
$rng.Dispose()
[Array]::Clear($secretBytes, 0, $secretBytes.Length)
python -m uvicorn main:app --host 127.0.0.1 --port 8000 --reload
```

Keep this PowerShell window open while using the app. Open `http://127.0.0.1:8000/admin/login` to sign in; after login, the dashboard is at `http://127.0.0.1:8000/admin/dashboard`. The admin links on the Next.js site redirect this browser to the local FastAPI portal. Only the computer running FastAPI can use that local address.

Stop the development server with **Ctrl+C** in the PowerShell window. Do not change the host to `0.0.0.0` or forward port 8000. Closing the shell ends the temporary environment variable; generate a new secret next time. That invalidates existing signed member cookies, which can sign in again. Admin sessions are stored in SQLite and remain subject to their normal expiry and logout revocation.

Admin sessions use random opaque tokens; SQLite stores only token hashes. Sessions expire after 12 hours idle or 7 days absolute. Cookies are HttpOnly and SameSite=Lax, and Secure is added for HTTPS requests. Failed admin logins are limited to five per 15-minute window, followed by a 15-minute block. State-changing forms require CSRF tokens.
