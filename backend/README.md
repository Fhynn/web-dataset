# CleanSet AI Backend

FastAPI backend for CSV validation, dataset profiling, AI-assisted cleaning recommendations, cleaning execution, persistent sessions, and exports.

## Setup

```bash
cd backend
python3 -m venv ../.venv
../.venv/bin/pip install -r requirements.txt
../.venv/bin/uvicorn app.main:app --reload --port 8000
```

Health check:

```bash
curl http://localhost:8000/api/v1/health
```

## Main Endpoints

- `GET /api/v1/status`
- `GET /api/v1/sessions`
- `GET /api/v1/sessions/{session_id}`
- `POST /api/v1/datasets/upload` multipart CSV upload. Returns `session_id`, profile, and rule-based recommendations when Gemini is unavailable.
- `GET /api/v1/datasets/{session_id}/profile`
- `GET /api/v1/datasets/{session_id}/recommendations`
- `POST /api/v1/datasets/{session_id}/clean`
- `GET /api/v1/datasets/{session_id}/downloads/cleaned.csv`
- `GET /api/v1/datasets/{session_id}/downloads/report.txt`
- `GET /api/v1/datasets/{session_id}/downloads/report.pdf`
- `GET /api/v1/datasets/{session_id}/downloads/cleaning_log.json`
- `POST /api/v1/datasets/{session_id}/ask`

## Cleaning Request Example

```json
{
  "selections": [
    { "column": "age", "method": "Median" },
    { "column": "city", "method": "Unknown" },
    { "column": "churn", "method": "Drop Rows" },
    { "column": "customer_id", "method": "Skip Column" }
  ]
}
```

If `selections` is empty, the backend applies its rule-based recommendations.

## Production Configuration

Storage defaults to in-memory for local development. Use Firebase on Cloud Run so session metadata is stored in Firestore and CSV/report files are stored in Firebase Storage.

```bash
CLEANSET_STORAGE_BACKEND=firebase
FIREBASE_PROJECT_ID=your-firebase-project-id
FIREBASE_STORAGE_BUCKET=your-firebase-storage-bucket
FIRESTORE_COLLECTION=cleanset_sessions
CLEANSET_GCS_PREFIX=cleanset-ai
```

The backend also supports `CLEANSET_STORAGE_BACKEND=gcs` for a simpler Cloud Storage-only deployment, but Firebase is the recommended production database mode.

For local development, copy the root env template:

```bash
cp ../.env.local.example ../.env.local
```

The backend loads `.env.local` automatically when running locally. Cloud Run should use service environment variables instead.

Gemini is optional and privacy-safe. The backend sends profile summaries only, not raw CSV rows. If Gemini is unavailable, recommendations fall back to the rule-based engine.

```bash
CLEANSET_AI_PROVIDER=gemini
GEMINI_API_KEY=your-key
GEMINI_MODEL=gemini-2.5-flash
```
