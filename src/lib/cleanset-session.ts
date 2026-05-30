"use client";

import type {
  CleaningResult,
  DatasetProfile,
  RecommendationPayload,
  UploadResponse,
} from "./cleanset-api";

const SESSION_KEY = "cleanset.currentSession";
const CLEANING_RESULT_KEY = "cleanset.cleaningResult";

export type StoredDatasetSession = {
  sessionId: string;
  filename: string;
  fileSize: number;
  uploadedAt: string;
  profile: DatasetProfile;
  recommendations: RecommendationPayload;
};

export function saveDatasetSession(response: UploadResponse) {
  const session: StoredDatasetSession = {
    sessionId: response.session_id,
    filename: response.filename,
    fileSize: response.file_size,
    uploadedAt: new Date().toISOString(),
    profile: response.profile,
    recommendations: response.recommendations,
  };
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  localStorage.removeItem(CLEANING_RESULT_KEY);
  return session;
}

export function readDatasetSession(): StoredDatasetSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as StoredDatasetSession) : null;
  } catch {
    return null;
  }
}

export function updateDatasetSession(nextSession: StoredDatasetSession) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(nextSession));
}

export function saveCleaningResult(result: CleaningResult) {
  localStorage.setItem(CLEANING_RESULT_KEY, JSON.stringify(result));
}

export function readCleaningResult(): CleaningResult | null {
  try {
    const raw = localStorage.getItem(CLEANING_RESULT_KEY);
    return raw ? (JSON.parse(raw) as CleaningResult) : null;
  } catch {
    return null;
  }
}

export function clearDatasetSession() {
  localStorage.removeItem(SESSION_KEY);
  localStorage.removeItem(CLEANING_RESULT_KEY);
}
