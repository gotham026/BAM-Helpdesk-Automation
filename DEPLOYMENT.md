# Deploying BAM AI Helpdesk Automation to GitHub & Cloud Run

This app uses:
- **Express + Vite** (`dist/server.cjs` serving `dist/client` and authenticated `/api/*` proxies)
- **Firebase Auth & Firestore** (persistent workspace data secured by `firestore.rules`)
- **Gemini Interactions API** (`gemini-helium`) on the server for ticket classification
- **External BAM 3 API proxy** strictly confined to your configured `BAM_API_BASE_URL`

---

## 1. Export to GitHub

1. Click the **Export to GitHub** action in AI Studio (or push this repository to your own GitHub repo).
2. Confirm that **no `.env` file or API keys** are committed. Only `.env.example` should be in the repository.

---

## 2. Configure Secrets in Google Cloud Secret Manager

Create secrets in your Google Cloud project (replace `PROJECT_ID` with your GCP project ID, e.g. `steam-fx-56rpq`):

```bash
gcloud config set project PROJECT_ID

# Required for AI ticket classification
printf '%s' 'YOUR_GEMINI_API_KEY' | gcloud secrets create GEMINI_API_KEY --data-file=-

# Required for live BAM 3 sync & execution (optional while using DRY_RUN)
printf '%s' 'https://your-bam-api.example.com' | gcloud secrets create BAM_API_BASE_URL --data-file=-
printf '%s' 'YOUR_BAM_API_KEY' | gcloud secrets create BAM_API_KEY --data-file=-
```

Grant your Cloud Run runtime service account `roles/secretmanager.secretAccessor` on those secrets.

---

## 3. Deploy to Cloud Run

From the repository root:

```bash
gcloud run deploy bam-ai-helpdesk \
  --source . \
  --region us-central1 \
  --allow-unauthenticated \
  --port 8080 \
  --set-env-vars "NODE_ENV=production,AUTOMATION_MODE=DRY_RUN" \
  --set-secrets "GEMINI_API_KEY=GEMINI_API_KEY:latest,BAM_API_BASE_URL=BAM_API_BASE_URL:latest,BAM_API_KEY=BAM_API_KEY:latest"
```

Optional BAM 3 endpoint path overrides (set via `--set-env-vars` if your API differs from the defaults):
- `BAM_API_LIST_TICKETS_ENDPOINT` (default `/api/v1/helpdesk/tickets`)
- `BAM_API_GET_TRIP_ENDPOINT` (default `/api/v1/fleet/trips/{tripId}`)
- `BAM_API_LIST_PARTS_ENDPOINT` (default `/api/v1/fleet/parts`)
- `BAM_API_APPROVE_TICKET_ENDPOINT` (default `/api/v1/helpdesk/tickets/{id}/approve`)
- `BAM_API_REJECT_TICKET_ENDPOINT` (default `/api/v1/helpdesk/tickets/{id}/reject`)
- `BAM_API_INSTALL_PART_ENDPOINT` (default `/api/v1/fleet/trips/{tripId}/parts/install`)
- `BAM_API_REMOVE_PART_ENDPOINT` (default `/api/v1/fleet/trips/{tripId}/parts/remove`)
- `BAM_API_REPLACE_PART_ENDPOINT` (default `/api/v1/fleet/trips/{tripId}/parts/replace`)
- `BAM_API_UPDATE_TRIP_ENDPOINT` (default `/api/v1/fleet/trips/{id}`)
- `BAM_API_ASSIGN_TRIP_ENDPOINT` (default `/api/v1/fleet/trips/{id}/assign`)
- `BAM_API_CANCEL_TRIP_ENDPOINT` (default `/api/v1/fleet/trips/{id}/cancel`)
- `BAM_API_CLOSE_TICKET_ENDPOINT` (default `/api/v1/helpdesk/tickets/{id}/close`)
- `BAM_API_TIMEOUT_MS` (default `10000`)

Keep `AUTOMATION_MODE=DRY_RUN` until you have tested your live BAM 3 connection and rules in the Settings view.

---

## 4. Authorize Your Cloud Run Domain in Firebase Auth

After Cloud Run prints your service URL (e.g. `https://bam-ai-helpdesk-xxxx.a.run.app`):

1. Open **Firebase Console** → **Authentication** → **Settings** → **Authorized domains**.
2. Add your Cloud Run hostname (`bam-ai-helpdesk-xxxx.a.run.app`, without `https://`).
3. Verify that **Google** sign-in provider is enabled.

---

## 5. Review & Deploy Firestore Security Rules

Firestore rules for this workspace are stored in `firestore.rules`. Before sharing broadly, review role access (`admins` and `operators` collections) and redeploy whenever you update rules:

```bash
npm install -g firebase-tools
firebase login
firebase deploy --only firestore:rules --project steam-fx-56rpq
```

---

## 6. Post-Deploy Verification Checklist

1. Open `https://<your-cloud-run-url>/api/health` — verify `status: "Healthy"`, `geminiKeyConfigured: true`, `firebaseAuthReady: true`.
2. Sign in with your verified Google account.
3. Open **Settings** → confirm **Firestore**, **Gemini**, and **BAM 3 API** health checks.
4. Click **Test BAM 3 Connection**, then **Sync Live BAM 3 Tickets** (or **Load Dev Seed Tickets** to test in `DRY_RUN` first).
5. Run a test classification in **Playground**, then process a ticket in `DRY_RUN` before switching to `LIVE`.
