# Deploy CleanSet AI to Google Cloud Run

This project deploys as two Cloud Run services with Firebase as the production database:

- `cleanset-ai-backend`: FastAPI, Pandas, CSV profiling, cleaning, exports.
- `cleanset-ai-frontend`: Next.js standalone app.
- Firebase Firestore stores session metadata/history.
- Firebase Storage stores raw CSV, cleaned CSV, reports, and logs.

## 1. Set Variables

```bash
export PROJECT_ID="your-google-cloud-project-id"
export REGION="asia-southeast2"
export REPOSITORY="cleanset-ai"
export STORAGE_BUCKET="$PROJECT_ID-cleanset-ai-sessions"
export FIRESTORE_COLLECTION="cleanset_sessions"

gcloud config set project "$PROJECT_ID"
```

## 2. Enable Services

```bash
gcloud services enable run.googleapis.com
gcloud services enable cloudbuild.googleapis.com
gcloud services enable artifactregistry.googleapis.com
gcloud services enable secretmanager.googleapis.com
gcloud services enable firestore.googleapis.com
gcloud services enable firebase.googleapis.com
```

## 3. Create Artifact Registry

```bash
gcloud artifacts repositories create "$REPOSITORY" \
  --repository-format=docker \
  --location="$REGION" \
  --description="CleanSet AI containers"
```

Create Firestore database for production metadata. Skip this command if your project already has a default Firestore database:

```bash
gcloud firestore databases create \
  --database="(default)" \
  --location="$REGION"
```

Create a Firebase Storage bucket for dataset files:

```bash
gcloud storage buckets create "gs://$STORAGE_BUCKET" \
  --location="$REGION" \
  --uniform-bucket-level-access
```

Grant the Cloud Run runtime service account access to that bucket:

```bash
export PROJECT_NUMBER="$(gcloud projects describe "$PROJECT_ID" --format='value(projectNumber)')"
export RUNTIME_SERVICE_ACCOUNT="$PROJECT_NUMBER-compute@developer.gserviceaccount.com"

gcloud storage buckets add-iam-policy-binding "gs://$STORAGE_BUCKET" \
  --member="serviceAccount:$RUNTIME_SERVICE_ACCOUNT" \
  --role="roles/storage.objectAdmin"

gcloud projects add-iam-policy-binding "$PROJECT_ID" \
  --member="serviceAccount:$RUNTIME_SERVICE_ACCOUNT" \
  --role="roles/datastore.user"
```

Optional Gemini secret:

```bash
printf "your-gemini-api-key" | gcloud secrets create GEMINI_API_KEY --data-file=-
```

## 4. Build and Deploy Backend

```bash
export BACKEND_IMAGE="$REGION-docker.pkg.dev/$PROJECT_ID/$REPOSITORY/backend:latest"

gcloud builds submit . \
  --config deployment/cloudbuild-backend.yaml \
  --substitutions "_IMAGE=$BACKEND_IMAGE"

gcloud run deploy cleanset-ai-backend \
  --image "$BACKEND_IMAGE" \
  --region "$REGION" \
  --allow-unauthenticated \
  --memory 2Gi \
  --cpu 1 \
  --timeout 300 \
  --set-env-vars CLEANSET_MAX_UPLOAD_MB=25,CLEANSET_STORAGE_BACKEND=firebase,FIREBASE_PROJECT_ID="$PROJECT_ID",FIREBASE_STORAGE_BUCKET="$STORAGE_BUCKET",FIRESTORE_COLLECTION="$FIRESTORE_COLLECTION",CLEANSET_GCS_PREFIX=cleanset-ai,CLEANSET_AI_PROVIDER=rule_based
```

To enable Gemini recommendations, add the secret and model:

```bash
gcloud run services update cleanset-ai-backend \
  --region "$REGION" \
  --update-secrets GEMINI_API_KEY=GEMINI_API_KEY:latest \
  --update-env-vars CLEANSET_AI_PROVIDER=gemini,GEMINI_MODEL=gemini-2.5-flash
```

Save the backend URL:

```bash
export BACKEND_URL="$(gcloud run services describe cleanset-ai-backend \
  --region "$REGION" \
  --format='value(status.url)')"

echo "$BACKEND_URL"
```

## 5. Build and Deploy Frontend

The frontend needs the backend URL at build time because `NEXT_PUBLIC_CLEANSET_API_URL` is compiled into the browser bundle. The Docker build now **fails on purpose** if this value is empty or points to `localhost`/`127.0.0.1`, so you cannot accidentally ship a frontend that calls the wrong host. (For local Docker testing against a backend on the host, add `--build-arg ALLOW_LOCALHOST_API_URL=1`.)

```bash
export FRONTEND_IMAGE="$REGION-docker.pkg.dev/$PROJECT_ID/$REPOSITORY/frontend:latest"

gcloud builds submit . \
  --config deployment/cloudbuild-frontend.yaml \
  --substitutions "_IMAGE=$FRONTEND_IMAGE,_NEXT_PUBLIC_CLEANSET_API_URL=$BACKEND_URL"
```

Deploy the frontend:

```bash
gcloud run deploy cleanset-ai-frontend \
  --image "$FRONTEND_IMAGE" \
  --region "$REGION" \
  --allow-unauthenticated \
  --memory 1Gi \
  --cpu 1
```

Save the frontend URL:

```bash
export FRONTEND_URL="$(gcloud run services describe cleanset-ai-frontend \
  --region "$REGION" \
  --format='value(status.url)')"

echo "$FRONTEND_URL"
```

## 6. Update Backend CORS

```bash
gcloud run services update cleanset-ai-backend \
  --region "$REGION" \
  --set-env-vars "CLEANSET_ALLOWED_ORIGINS=$FRONTEND_URL,http://localhost:3000,http://127.0.0.1:3000"
```

## 7. Verify

```bash
curl "$BACKEND_URL/api/v1/health"
curl "$BACKEND_URL/api/v1/status"
```

Then open:

```bash
echo "$FRONTEND_URL"
```

## Notes

- Production sessions use Firebase when `CLEANSET_STORAGE_BACKEND=firebase`.
- Firestore stores metadata only; CSV/report files stay in Firebase Storage.
- The backend sends dataset summaries to Gemini, not raw CSV rows.
- Login/database are still optional; add them only when user-owned private workspaces are needed.
