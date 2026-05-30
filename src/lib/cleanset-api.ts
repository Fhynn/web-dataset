export const CLEANSET_API_URL =
  process.env.NEXT_PUBLIC_CLEANSET_API_URL?.replace(/\/$/, "") ?? "http://127.0.0.1:8000";

export type DatasetSummary = {
  rows: number;
  columns: number;
  total_missing: number;
  missing_percentage: number;
  duplicate_rows: number;
  columns_with_missing: number;
  high_risk_columns: number;
  health_score: number;
};

export type ColumnProfile = {
  name: string;
  detected_type: string;
  missing_count: number;
  missing_percent: number;
  unique_values: number;
  risk_level: string;
  notes: string[];
  possible_id: boolean;
  possible_target: boolean;
  outlier_count: number;
  sample_values: unknown[];
  top_values: { value: unknown; count: number }[];
  numeric_stats: {
    mean: number | null;
    median: number | null;
    min: number | null;
    max: number | null;
    outlier_count: number;
  } | null;
};

export type DatasetProfile = {
  filename: string | null;
  summary: DatasetSummary;
  columns: ColumnProfile[];
  missing_chart: { column: string; missing_count: number; missing_percent: number }[];
  numeric_statistics: {
    column: string;
    mean: number | null;
    median: number | null;
    min: number | null;
    max: number | null;
    outlier_count: number;
    missing_count: number;
    risk_level: string;
  }[];
  issues: { severity: string; column: string | null; message: string }[];
  preview: {
    columns: string[];
    rows: Record<string, unknown>[];
    row_count: number;
  };
};

export type Recommendation = {
  column: string;
  type: string;
  problem: string;
  recommended_method: string;
  confidence: number;
  reason: string;
  risk_warning: string;
  alternative_method: string;
  missing_count: number;
  missing_percent: number;
  risk_level: string;
};

export type RecommendationPayload = {
  generated_by: string;
  ai_available: boolean;
  dataset_understanding: string;
  cleaning_plan: string[];
  recommendations: Recommendation[];
  risk_warnings: string[];
};

export type UploadResponse = {
  session_id: string;
  filename: string;
  file_size: number;
  status: string;
  profile: DatasetProfile;
  recommendations: RecommendationPayload;
};

export type SessionSummary = {
  session_id: string;
  filename: string;
  uploaded_at: string;
  rows: number;
  columns: number;
  health_score: number;
  missing_before: number;
  missing_after: number;
  has_cleaning_result: boolean;
  status: string;
};

export type SessionDetail = {
  session_id: string;
  filename: string;
  uploaded_at: string;
  profile: DatasetProfile;
  recommendations: RecommendationPayload | null;
  cleaned_profile: DatasetProfile | null;
  cleaning_result: CleaningResult | null;
  has_cleaning_result: boolean;
};

export type CleaningSelection = {
  column: string;
  method: string;
  constant_value?: string | number | null;
};

export type CleaningResult = {
  session_id: string;
  status: string;
  timestamp: string;
  before_after_metrics: Record<
    string,
    {
      before: number;
      after: number;
    }
  >;
  totals: {
    cells_filled: number;
    rows_removed: number;
    columns_removed: number;
    steps_applied: number;
  };
  cleaning_log: {
    column: string;
    method: string;
    status: string;
    message: string;
    cells_filled?: number;
    rows_removed?: number;
    columns_removed?: number;
  }[];
  cleaned_preview: {
    columns: string[];
    rows: Record<string, unknown>[];
    row_count: number;
  };
  downloads: Record<string, string>;
  cleaning_report: string;
};

async function parseJsonResponse<T>(response: Response): Promise<T> {
  if (response.ok) {
    return response.json() as Promise<T>;
  }

  let message = `Request failed with status ${response.status}`;
  try {
    const payload = (await response.json()) as { detail?: string };
    if (payload.detail) {
      message = payload.detail;
    }
  } catch {
    // Keep the default message.
  }
  throw new Error(message);
}

export async function uploadDataset(file: File): Promise<UploadResponse> {
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch(`${CLEANSET_API_URL}/api/v1/datasets/upload`, {
    method: "POST",
    body: formData,
  });
  return parseJsonResponse<UploadResponse>(response);
}

export async function getBackendStatus(): Promise<{
  status: string;
  service: string;
  storage: { backend: string; persistent: boolean };
  ai: { provider: string; gemini_configured: boolean; model: string | null };
  max_upload_mb: number;
}> {
  const response = await fetch(`${CLEANSET_API_URL}/api/v1/status`);
  return parseJsonResponse(response);
}

export async function listSessions(): Promise<{ sessions: SessionSummary[] }> {
  const response = await fetch(`${CLEANSET_API_URL}/api/v1/sessions`, {
    cache: "no-store",
  });
  return parseJsonResponse(response);
}

export async function getSessionDetail(sessionId: string): Promise<SessionDetail> {
  const response = await fetch(`${CLEANSET_API_URL}/api/v1/sessions/${sessionId}`, {
    cache: "no-store",
  });
  return parseJsonResponse(response);
}

export async function getProfile(sessionId: string): Promise<{ session_id: string; profile: DatasetProfile }> {
  const response = await fetch(`${CLEANSET_API_URL}/api/v1/datasets/${sessionId}/profile`);
  return parseJsonResponse(response);
}

export async function getRecommendations(
  sessionId: string,
): Promise<{ session_id: string } & RecommendationPayload> {
  const response = await fetch(`${CLEANSET_API_URL}/api/v1/datasets/${sessionId}/recommendations`);
  return parseJsonResponse(response);
}

export async function cleanDataset(
  sessionId: string,
  selections: CleaningSelection[],
): Promise<CleaningResult> {
  const response = await fetch(`${CLEANSET_API_URL}/api/v1/datasets/${sessionId}/clean`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ selections }),
  });
  return parseJsonResponse<CleaningResult>(response);
}

export async function askDataset(sessionId: string, question: string) {
  const response = await fetch(`${CLEANSET_API_URL}/api/v1/datasets/${sessionId}/ask`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question }),
  });
  return parseJsonResponse<{
    session_id: string;
    question: string;
    answer: string;
    source: string;
  }>(response);
}

export function getDownloadUrl(sessionId: string, kind: "csv" | "report" | "pdf" | "log") {
  const path =
    kind === "csv"
      ? "cleaned.csv"
      : kind === "report"
        ? "report.txt"
        : kind === "pdf"
          ? "report.pdf"
          : "cleaning_log.json";
  return `${CLEANSET_API_URL}/api/v1/datasets/${sessionId}/downloads/${path}`;
}
