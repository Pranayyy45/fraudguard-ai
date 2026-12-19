import json
from pathlib import Path
import joblib
import pandas as pd

PROJECT_ROOT = Path(__file__).resolve().parents[3]
MODELS_DIR = PROJECT_ROOT / "ml" / "models"


class MLService:
    def __init__(self) -> None:
        self.model = None
        self.scaler = None
        self.metadata: dict = {}

    def load_artifacts(self) -> None:
        self.model = joblib.load(MODELS_DIR / "best_model.joblib")
        self.scaler = joblib.load(MODELS_DIR / "scaler.joblib")
        with open(MODELS_DIR / "model_metadata.json", "r", encoding="utf-8") as f:
            self.metadata = json.load(f)

    def predict(self, transaction_data: dict) -> dict:
        if self.model is None or self.scaler is None:
            self.load_artifacts()

        feature_names = self.metadata["feature_names"]
        scaled_cols = self.metadata["scaled_columns"]
        threshold = float(self.metadata["optimal_threshold"])
        model_name = self.metadata["best_model_name"]

        df = pd.DataFrame([transaction_data])[feature_names]
        df[scaled_cols] = self.scaler.transform(df[scaled_cols])

        risk_score = float(self.model.predict_proba(df)[0, 1])
        label = "SUSPICIOUS" if risk_score >= threshold else "NORMAL"

        return {
            "risk_score": round(risk_score, 4),
            "prediction_label": label,
            "threshold_used": threshold,
            "model_version": model_name,
        }


ml_service = MLService()
