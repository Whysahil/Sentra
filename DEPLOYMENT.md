# FraudShield AI Deployment Guide

This document outlines the procedure for deploying the FraudShield AI backend to Render, configuring the Neon PostgreSQL database, and building the Flutter front-end for production release.

## 1. Environment Setup

### Environment Variables (.env)
You must configure the following environment variables in your production environment (e.g., Render Dashboard):

- `NODE_ENV`: Set to `production`
- `PORT`: (Render will assign this automatically, but default is 3000)
- `DATABASE_URL`: Your Neon PostgreSQL connection string. (e.g., `postgresql://user:password@ep-name.region.aws.neon.tech/dbname?sslmode=require`)
- `JWT_SECRET`: A strong, randomly generated string for JWT signing. (Run `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`)
- `GEMINI_API_KEY`: API key from Google AI Studio.
- `VIRUSTOTAL_API_KEY`: API key from VirusTotal.

---

## 2. Infrastructure Setup

### Neon PostgreSQL (Database)
1. Sign up/Log in to [Neon.tech](https://neon.tech/).
2. Create a new project and database.
3. Copy the **Connection String**.
4. In your local terminal, set the `DATABASE_URL` environment variable and run the drizzle migrations:
   ```bash
   export DATABASE_URL="your-neon-connection-string"
   npm run generate
   npx drizzle-kit push:pg
   ```

### Render (Backend Deployment)
1. Sign in to [Render](https://render.com/).
2. Create a new **Web Service** linked to your GitHub repository.
3. If using `render.yaml` (Blueprint): Render will detect the configuration and set up the service.
4. If setting up manually:
   - **Environment**: `Node`
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `npm start`
5. Go to the "Environment" tab in the Render dashboard and add your environment variables (`DATABASE_URL`, `JWT_SECRET`, `GEMINI_API_KEY`, `VIRUSTOTAL_API_KEY`).
6. Save and deploy.

---

## 3. Flutter Release Build

To build the Flutter Android application for production:

1. Update the `baseUrl` in `flutter_app/lib/features/scanner/data/repositories/scanner_repository.dart` and `flutter_app/lib/core/network/api_client.dart` to point to your live Render API URL (e.g., `https://fraudshield-api.onrender.com`).
2. Run the build command:
   ```bash
   cd flutter_app
   flutter build apk --release
   ```
3. The generated APK will be located at `flutter_app/build/app/outputs/flutter-apk/app-release.apk`.
4. Distribute this APK or upload to the Google Play Console. Remember to sign the app using an upload key before publishing.

---

## 4. Security Checklist

Before finalizing the production release, ensure the following checks are complete:

- [ ] **HTTPS Enforced**: Render provides SSL/TLS out of the box. Ensure the Flutter app uses `https://` for all API calls.
- [ ] **CORS Properly Configured**: Ensure CORS in `server.ts` is restricted to known origins if using a web front-end. For mobile, relying on secure token storage is key.
- [ ] **JWT Secret Strength**: The `JWT_SECRET` in production is a highly entropic string and NOT the default development fallback.
- [ ] **Neon DB Security**: The Neon `DATABASE_URL` implies `sslmode=require`. Ensure IP allowlisting is applied if desired.
- [ ] **API Key Rotation & Least Privilege**: The `GEMINI_API_KEY` and `VIRUSTOTAL_API_KEY` have spending limits and billing alerts configured.
- [ ] **Input Validation**: Zod is actively validating all requests as defined in the routes.
- [ ] **Sensitive Data Scrubbing**: Ensure loggers (like Winston or standard console logs) do not output passwords or raw JWTs in production.

---

## 5. CI/CD Pipeline

A GitHub Actions workflow has been generated at `.github/workflows/deploy.yml`.

- **Backend CI/CD**: Tests the build on every push. Deploys to Render automatically when pushing to the `main` branch (requires `RENDER_DEPLOY_HOOK_URL` secret added to GitHub).
- **Frontend CI**: Builds the Flutter APK artifact to verify compilation integrity without manual work.
