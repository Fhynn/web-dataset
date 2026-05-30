# CleanSet AI Environment Setup

Use `.env.local` for local development and Cloud Run environment variables for production.

## Local Setup

Copy the template:

```bash
cp .env.local.example .env.local
```

For local development without Firebase, set:

```env
CLEANSET_STORAGE_BACKEND=memory
CLEANSET_AI_PROVIDER=rule_based
```

For local Firebase testing, fill:

```env
CLEANSET_STORAGE_BACKEND=firebase
FIREBASE_PROJECT_ID=your-firebase-project-id
FIREBASE_STORAGE_BUCKET=your-firebase-storage-bucket
FIRESTORE_COLLECTION=cleanset_sessions
FIREBASE_CREDENTIALS_FILE=./service-account-key-new.json
```

Keep the service account JSON file only on your local machine. Do not commit it.

## Cloud Run Production

Do not use `.env.local` in Cloud Run. Set these as service environment variables:

```env
NEXT_PUBLIC_CLEANSET_API_URL=https://your-backend-url
CLEANSET_ALLOWED_ORIGINS=https://your-frontend-url
CLEANSET_MAX_UPLOAD_MB=25
CLEANSET_STORAGE_BACKEND=firebase
CLEANSET_GCS_PREFIX=cleanset-ai
FIREBASE_PROJECT_ID=your-google-cloud-project-id
FIREBASE_STORAGE_BUCKET=your-firebase-storage-bucket
FIRESTORE_COLLECTION=cleanset_sessions
CLEANSET_AI_PROVIDER=rule_based
```

`CLEANSET_ALLOWED_ORIGINS` must match the deployed frontend exactly, otherwise the
browser blocks every API call via CORS. If you set it to only localhost (or leave it
unset), the backend logs a startup warning. You can verify the active config any time:

```bash
curl https://your-backend-url/api/v1/status   # see the "cors" block
```

To allow any Cloud Run frontend URL without knowing it in advance, use a regex instead:

```env
CLEANSET_ALLOWED_ORIGIN_REGEX=https://.*\.run\.app
```

For Gemini:

```env
CLEANSET_AI_PROVIDER=gemini
GEMINI_API_KEY=your-gemini-api-key
GEMINI_MODEL=gemini-2.5-flash
GEMINI_TIMEOUT_SECONDS=20
```

On Cloud Run, leave `FIREBASE_CREDENTIALS_JSON` empty. The runtime service account should use IAM roles:

- `roles/datastore.user`
- `roles/storage.objectAdmin` on the Firebase Storage bucket

## Required Fields

Firebase production requires:

- `CLEANSET_STORAGE_BACKEND=firebase`
- `FIREBASE_PROJECT_ID`
- `FIREBASE_STORAGE_BUCKET`
- `FIRESTORE_COLLECTION`

Gemini requires:

- `CLEANSET_AI_PROVIDER=gemini`
- `GEMINI_API_KEY`

Frontend requires:

- `NEXT_PUBLIC_CLEANSET_API_URL`
