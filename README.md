# SKP – Connect • Share • Grow

Complete full-stack SKP User Panel and 35-section Admin Panel (`/admin612600`).

## Quick Start (No API Keys Required)

1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the development server:
   ```bash
   npm run dev
   ```
3. Open:
   - User Panel: `http://localhost:3000/home`
   - Admin Login: `http://localhost:3000/admin612600` (redirects automatically to `/admin612600/login`)

## Configuring API Keys Later

You do not need any `.env` file to boot the app. All external services start with empty fields and honestly display **Not Configured**.

When ready, sign in to `/admin612600/login`, open **35. API Configuration**, and add credentials for:
- Cloudinary (images/videos)
- Agora (audio/video calls)
- SMTP (email)
- FCM (push notifications)
- Google OAuth 2.0

All secrets entered in Section 35 are encrypted server-side using AES-256-GCM.

## Optional Environment Variables

See `.env.example` for optional `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `CONFIG_ENCRYPTION_KEY`, and integration keys.
