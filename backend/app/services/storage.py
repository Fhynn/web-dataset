from __future__ import annotations

import io
import json
from dataclasses import dataclass, field
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Protocol
from uuid import uuid4

import pandas as pd

from app.config import (
    FIREBASE_CREDENTIALS_FILE,
    FIREBASE_CREDENTIALS_JSON,
    FIREBASE_PROJECT_ID,
    FIREBASE_STORAGE_BUCKET,
    FIRESTORE_COLLECTION,
    GCS_BUCKET,
    GCS_PREFIX,
    LOCAL_STORAGE_DIR,
    STORAGE_BACKEND,
)


@dataclass
class DatasetSession:
    id: str
    filename: str
    raw_dataframe: pd.DataFrame
    profile: dict[str, Any]
    uploaded_at: datetime = field(default_factory=lambda: datetime.now(timezone.utc))
    recommendations: dict[str, Any] | None = None
    cleaned_dataframe: pd.DataFrame | None = None
    cleaned_profile: dict[str, Any] | None = None
    cleaning_result: dict[str, Any] | None = None


class SessionStore(Protocol):
    name: str

    def create_session(
        self,
        filename: str,
        dataframe: pd.DataFrame,
        profile: dict[str, Any],
    ) -> DatasetSession:
        ...

    def save_session(self, session: DatasetSession) -> None:
        ...

    def get_session(self, session_id: str) -> DatasetSession:
        ...

    def list_sessions(self) -> list[dict[str, Any]]:
        ...


class MemorySessionStore:
    name = "memory"

    def __init__(self) -> None:
        self._sessions: dict[str, DatasetSession] = {}

    def create_session(
        self,
        filename: str,
        dataframe: pd.DataFrame,
        profile: dict[str, Any],
    ) -> DatasetSession:
        session = build_session(filename, dataframe, profile)
        self._sessions[session.id] = session
        return session

    def save_session(self, session: DatasetSession) -> None:
        self._sessions[session.id] = session

    def get_session(self, session_id: str) -> DatasetSession:
        try:
            return self._sessions[session_id]
        except KeyError as exc:
            raise KeyError("Dataset session not found.") from exc

    def list_sessions(self) -> list[dict[str, Any]]:
        return sorted(
            [build_session_summary(session) for session in self._sessions.values()],
            key=lambda item: item["uploaded_at"],
            reverse=True,
        )


class LocalSessionStore(MemorySessionStore):
    name = "local"

    def __init__(self, root_dir: str) -> None:
        super().__init__()
        self.root = Path(root_dir)
        self.root.mkdir(parents=True, exist_ok=True)

    def create_session(
        self,
        filename: str,
        dataframe: pd.DataFrame,
        profile: dict[str, Any],
    ) -> DatasetSession:
        session = build_session(filename, dataframe, profile)
        self.save_session(session)
        return session

    def save_session(self, session: DatasetSession) -> None:
        super().save_session(session)
        session_dir = self.root / session.id
        session_dir.mkdir(parents=True, exist_ok=True)
        write_json(session_dir / "metadata.json", session_to_metadata(session))
        write_dataframe(session_dir / "raw.csv", session.raw_dataframe)
        if session.cleaned_dataframe is not None:
            write_dataframe(session_dir / "cleaned.csv", session.cleaned_dataframe)

    def get_session(self, session_id: str) -> DatasetSession:
        if session_id in self._sessions:
            return self._sessions[session_id]

        session_dir = self.root / session_id
        metadata_path = session_dir / "metadata.json"
        raw_path = session_dir / "raw.csv"
        if not metadata_path.exists() or not raw_path.exists():
            raise KeyError("Dataset session not found.")

        session = session_from_parts(
            metadata=read_json(metadata_path),
            raw_dataframe=read_dataframe(raw_path),
            cleaned_dataframe=read_dataframe(session_dir / "cleaned.csv")
            if (session_dir / "cleaned.csv").exists()
            else None,
        )
        self._sessions[session.id] = session
        return session

    def list_sessions(self) -> list[dict[str, Any]]:
        summaries: list[dict[str, Any]] = []
        for metadata_path in self.root.glob("*/metadata.json"):
            try:
                summaries.append(build_summary_from_metadata(read_json(metadata_path)))
            except (OSError, ValueError, KeyError, json.JSONDecodeError):
                continue
        return sorted(summaries, key=lambda item: item["uploaded_at"], reverse=True)


class GcsSessionStore(MemorySessionStore):
    name = "gcs"

    def __init__(self, bucket_name: str, prefix: str) -> None:
        super().__init__()
        if not bucket_name:
            raise RuntimeError("CLEANSET_GCS_BUCKET is required when CLEANSET_STORAGE_BACKEND=gcs.")
        try:
            from google.cloud import storage as gcs_storage
        except ImportError as exc:
            raise RuntimeError("Install google-cloud-storage to use GCS session storage.") from exc

        self.client = gcs_storage.Client()
        self.bucket = self.client.bucket(bucket_name)
        self.prefix = prefix.strip("/")

    def create_session(
        self,
        filename: str,
        dataframe: pd.DataFrame,
        profile: dict[str, Any],
    ) -> DatasetSession:
        session = build_session(filename, dataframe, profile)
        self.save_session(session)
        return session

    def save_session(self, session: DatasetSession) -> None:
        super().save_session(session)
        self._upload_text(session.id, "metadata.json", json_dumps(session_to_metadata(session)))
        self._upload_text(session.id, "raw.csv", dataframe_to_csv(session.raw_dataframe), "text/csv")
        if session.cleaned_dataframe is not None:
            self._upload_text(
                session.id,
                "cleaned.csv",
                dataframe_to_csv(session.cleaned_dataframe),
                "text/csv",
            )

    def get_session(self, session_id: str) -> DatasetSession:
        if session_id in self._sessions:
            return self._sessions[session_id]

        try:
            metadata = json.loads(self._download_text(session_id, "metadata.json"))
            raw_dataframe = csv_to_dataframe(self._download_text(session_id, "raw.csv"))
        except Exception as exc:
            raise KeyError("Dataset session not found.") from exc

        cleaned_dataframe: pd.DataFrame | None = None
        try:
            cleaned_dataframe = csv_to_dataframe(self._download_text(session_id, "cleaned.csv"))
        except Exception:
            cleaned_dataframe = None

        session = session_from_parts(metadata, raw_dataframe, cleaned_dataframe)
        self._sessions[session.id] = session
        return session

    def list_sessions(self) -> list[dict[str, Any]]:
        summaries: list[dict[str, Any]] = []
        prefix = object_name(self.prefix, "", "")
        for blob in self.client.list_blobs(self.bucket, prefix=prefix):
            if not blob.name.endswith("/metadata.json"):
                continue
            try:
                summaries.append(build_summary_from_metadata(json.loads(blob.download_as_text())))
            except (ValueError, KeyError, json.JSONDecodeError):
                continue
        return sorted(summaries, key=lambda item: item["uploaded_at"], reverse=True)

    def _upload_text(
        self,
        session_id: str,
        filename: str,
        content: str,
        content_type: str = "application/json",
    ) -> None:
        blob = self.bucket.blob(object_name(self.prefix, session_id, filename))
        blob.upload_from_string(content, content_type=content_type)

    def _download_text(self, session_id: str, filename: str) -> str:
        blob = self.bucket.blob(object_name(self.prefix, session_id, filename))
        return blob.download_as_text()


class FirebaseSessionStore(MemorySessionStore):
    name = "firebase"

    def __init__(
        self,
        project_id: str,
        bucket_name: str,
        collection_name: str,
        prefix: str,
        credentials_json: str = "",
        credentials_file: str = "",
    ) -> None:
        super().__init__()
        if not collection_name:
            raise RuntimeError("FIRESTORE_COLLECTION is required when CLEANSET_STORAGE_BACKEND=firebase.")
        if not bucket_name:
            raise RuntimeError(
                "FIREBASE_STORAGE_BUCKET or CLEANSET_GCS_BUCKET is required when "
                "CLEANSET_STORAGE_BACKEND=firebase."
            )
        try:
            import firebase_admin
            from firebase_admin import credentials, firestore, storage as firebase_storage
        except ImportError as exc:
            raise RuntimeError("Install firebase-admin to use Firebase session storage.") from exc

        try:
            app = firebase_admin.get_app()
        except ValueError:
            if credentials_file:
                credential = credentials.Certificate(credentials_file)
            elif credentials_json:
                credential = credentials.Certificate(json.loads(credentials_json))
            else:
                credential = credentials.ApplicationDefault()
            options = {"storageBucket": bucket_name}
            if project_id:
                options["projectId"] = project_id
            app = firebase_admin.initialize_app(credential, options)

        self.firestore = firestore.client(app=app)
        self.collection = self.firestore.collection(collection_name)
        self.bucket = firebase_storage.bucket(bucket_name, app=app)
        self.prefix = prefix.strip("/")

    def create_session(
        self,
        filename: str,
        dataframe: pd.DataFrame,
        profile: dict[str, Any],
    ) -> DatasetSession:
        session = build_session(filename, dataframe, profile)
        self.save_session(session)
        return session

    def save_session(self, session: DatasetSession) -> None:
        super().save_session(session)
        metadata_object = object_name(self.prefix, session.id, "metadata.json")
        raw_object = object_name(self.prefix, session.id, "raw.csv")
        cleaned_object = object_name(self.prefix, session.id, "cleaned.csv")

        metadata = session_to_metadata(session)
        self._upload_text(metadata_object, json_dumps(metadata), "application/json")
        self._upload_text(raw_object, dataframe_to_csv(session.raw_dataframe), "text/csv")
        if session.cleaned_dataframe is not None:
            self._upload_text(cleaned_object, dataframe_to_csv(session.cleaned_dataframe), "text/csv")

        self.collection.document(session.id).set(
            build_firestore_document(
                metadata,
                bucket_name=self.bucket.name,
                metadata_object=metadata_object,
                raw_object=raw_object,
                cleaned_object=cleaned_object if session.cleaned_dataframe is not None else None,
            )
        )

    def get_session(self, session_id: str) -> DatasetSession:
        if session_id in self._sessions:
            return self._sessions[session_id]

        snapshot = self.collection.document(session_id).get()
        if not snapshot.exists:
            raise KeyError("Dataset session not found.")
        document = snapshot.to_dict() or {}
        storage_metadata = document.get("storage") or {}

        metadata_object = storage_metadata.get("metadata_object") or object_name(
            self.prefix,
            session_id,
            "metadata.json",
        )
        raw_object = storage_metadata.get("raw_object") or object_name(self.prefix, session_id, "raw.csv")
        cleaned_object = storage_metadata.get("cleaned_object") or object_name(
            self.prefix,
            session_id,
            "cleaned.csv",
        )
        metadata = json.loads(self._download_text(metadata_object))
        raw_dataframe = csv_to_dataframe(self._download_text(raw_object))

        cleaned_dataframe: pd.DataFrame | None = None
        if metadata.get("cleaning_result"):
            try:
                cleaned_dataframe = csv_to_dataframe(self._download_text(cleaned_object))
            except Exception:
                cleaned_dataframe = None

        session = session_from_parts(metadata, raw_dataframe, cleaned_dataframe)
        self._sessions[session.id] = session
        return session

    def list_sessions(self) -> list[dict[str, Any]]:
        summaries: list[dict[str, Any]] = []
        for snapshot in self.collection.stream():
            document = snapshot.to_dict() or {}
            try:
                summaries.append(build_summary_from_firestore_document(document))
            except (ValueError, KeyError, TypeError):
                continue
        return sorted(summaries, key=lambda item: item["uploaded_at"], reverse=True)

    def _upload_text(self, object_path: str, content: str, content_type: str = "application/json") -> None:
        blob = self.bucket.blob(object_path)
        blob.upload_from_string(content, content_type=content_type)

    def _download_text(self, object_path: str) -> str:
        blob = self.bucket.blob(object_path)
        return blob.download_as_text()


def build_session(filename: str, dataframe: pd.DataFrame, profile: dict[str, Any]) -> DatasetSession:
    return DatasetSession(
        id=uuid4().hex,
        filename=filename,
        raw_dataframe=dataframe.copy(deep=True),
        profile=profile,
    )


def session_to_metadata(session: DatasetSession) -> dict[str, Any]:
    return {
        "id": session.id,
        "filename": session.filename,
        "uploaded_at": session.uploaded_at.isoformat(),
        "profile": session.profile,
        "recommendations": session.recommendations,
        "cleaned_profile": session.cleaned_profile,
        "cleaning_result": session.cleaning_result,
    }


def session_from_parts(
    metadata: dict[str, Any],
    raw_dataframe: pd.DataFrame,
    cleaned_dataframe: pd.DataFrame | None = None,
) -> DatasetSession:
    uploaded_at = metadata.get("uploaded_at")
    if isinstance(uploaded_at, str):
        uploaded_at_datetime = datetime.fromisoformat(uploaded_at)
    else:
        uploaded_at_datetime = datetime.now(timezone.utc)

    return DatasetSession(
        id=str(metadata["id"]),
        filename=str(metadata["filename"]),
        uploaded_at=uploaded_at_datetime,
        raw_dataframe=raw_dataframe,
        profile=metadata["profile"],
        recommendations=metadata.get("recommendations"),
        cleaned_dataframe=cleaned_dataframe,
        cleaned_profile=metadata.get("cleaned_profile"),
        cleaning_result=metadata.get("cleaning_result"),
    )


def build_session_summary(session: DatasetSession) -> dict[str, Any]:
    return build_summary_from_metadata(session_to_metadata(session))


def build_summary_from_metadata(metadata: dict[str, Any]) -> dict[str, Any]:
    profile = metadata.get("cleaned_profile") or metadata["profile"]
    original_profile = metadata["profile"]
    summary = profile["summary"]
    original_summary = original_profile["summary"]
    cleaning_result = metadata.get("cleaning_result")
    before_after = cleaning_result.get("before_after_metrics", {}) if cleaning_result else {}
    missing_metric = before_after.get("missing_values", {})

    return {
        "session_id": metadata["id"],
        "filename": metadata["filename"],
        "uploaded_at": metadata["uploaded_at"],
        "rows": summary["rows"],
        "columns": summary["columns"],
        "health_score": summary["health_score"],
        "missing_before": missing_metric.get("before", original_summary["total_missing"]),
        "missing_after": missing_metric.get("after", summary["total_missing"]),
        "has_cleaning_result": cleaning_result is not None,
        "status": "completed" if cleaning_result else "profiled",
    }


def build_firestore_document(
    metadata: dict[str, Any],
    *,
    bucket_name: str,
    metadata_object: str,
    raw_object: str,
    cleaned_object: str | None,
) -> dict[str, Any]:
    summary = build_summary_from_metadata(metadata)
    return {
        "id": metadata["id"],
        "filename": metadata["filename"],
        "uploaded_at": metadata["uploaded_at"],
        "rows": summary["rows"],
        "columns": summary["columns"],
        "health_score": summary["health_score"],
        "missing_before": summary["missing_before"],
        "missing_after": summary["missing_after"],
        "has_cleaning_result": summary["has_cleaning_result"],
        "status": summary["status"],
        "storage": {
            "bucket": bucket_name,
            "metadata_object": metadata_object,
            "raw_object": raw_object,
            "cleaned_object": cleaned_object,
        },
    }


def build_summary_from_firestore_document(document: dict[str, Any]) -> dict[str, Any]:
    return {
        "session_id": document["id"],
        "filename": document["filename"],
        "uploaded_at": document["uploaded_at"],
        "rows": document["rows"],
        "columns": document["columns"],
        "health_score": document["health_score"],
        "missing_before": document["missing_before"],
        "missing_after": document["missing_after"],
        "has_cleaning_result": document["has_cleaning_result"],
        "status": document["status"],
    }


def dataframe_to_csv(dataframe: pd.DataFrame) -> str:
    return dataframe.to_csv(index=False)


def csv_to_dataframe(content: str) -> pd.DataFrame:
    return pd.read_csv(io.StringIO(content))


def write_dataframe(path: Path, dataframe: pd.DataFrame) -> None:
    path.write_text(dataframe_to_csv(dataframe), encoding="utf-8")


def read_dataframe(path: Path) -> pd.DataFrame:
    return csv_to_dataframe(path.read_text(encoding="utf-8"))


def write_json(path: Path, payload: dict[str, Any]) -> None:
    path.write_text(json_dumps(payload), encoding="utf-8")


def read_json(path: Path) -> dict[str, Any]:
    return json.loads(path.read_text(encoding="utf-8"))


def json_dumps(payload: dict[str, Any]) -> str:
    return json.dumps(payload, ensure_ascii=True, indent=2, default=str)


def object_name(prefix: str, session_id: str, filename: str) -> str:
    parts = [part for part in [prefix, "sessions", session_id, filename] if part]
    return "/".join(parts)


def build_store() -> SessionStore:
    if STORAGE_BACKEND == "memory":
        return MemorySessionStore()
    if STORAGE_BACKEND == "local":
        return LocalSessionStore(LOCAL_STORAGE_DIR)
    if STORAGE_BACKEND == "gcs":
        return GcsSessionStore(GCS_BUCKET, GCS_PREFIX)
    if STORAGE_BACKEND == "firebase":
        return FirebaseSessionStore(
            FIREBASE_PROJECT_ID,
            FIREBASE_STORAGE_BUCKET or GCS_BUCKET,
            FIRESTORE_COLLECTION,
            GCS_PREFIX,
            FIREBASE_CREDENTIALS_JSON,
            FIREBASE_CREDENTIALS_FILE,
        )
    raise RuntimeError(f"Unsupported CLEANSET_STORAGE_BACKEND: {STORAGE_BACKEND}")


_STORE = build_store()


def create_session(filename: str, dataframe: pd.DataFrame, profile: dict[str, Any]) -> DatasetSession:
    return _STORE.create_session(filename, dataframe, profile)


def save_session(session: DatasetSession) -> None:
    _STORE.save_session(session)


def get_session(session_id: str) -> DatasetSession:
    return _STORE.get_session(session_id)


def list_sessions() -> list[dict[str, Any]]:
    return _STORE.list_sessions()


def storage_status() -> dict[str, Any]:
    return {
        "backend": _STORE.name,
        "persistent": _STORE.name in {"local", "gcs", "firebase"},
    }
