import json
from pathlib import Path

import joblib
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
import seaborn as sns
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    average_precision_score,
    confusion_matrix,
    f1_score,
    precision_recall_curve,
    precision_score,
    recall_score,
)
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import RobustScaler
from xgboost import XGBClassifier

# ---------------------------------------------------------
# 1. Paths Configuration
# ---------------------------------------------------------
PROJECT_ROOT = Path(__file__).resolve().parents[2]
DATA_PATH = PROJECT_ROOT / "ml" / "dataset" / "creditcard.csv"
MODELS_DIR = PROJECT_ROOT / "ml" / "models"
REPORTS_DIR = PROJECT_ROOT / "ml" / "reports"

MODELS_DIR.mkdir(parents=True, exist_ok=True)
REPORTS_DIR.mkdir(parents=True, exist_ok=True)

RANDOM_STATE = 42


def find_best_threshold(y_true: np.ndarray, y_probs: np.ndarray) -> tuple[float, float]:
    """Find the probability threshold that maximizes F1-Score on validation data."""
    precisions, recalls, thresholds = precision_recall_curve(y_true, y_probs)
    # Compute F1 for each threshold (avoid division by zero)
    f1_scores = np.where(
        (precisions[:-1] + recalls[:-1]) > 0,
        2 * (precisions[:-1] * recalls[:-1]) / (precisions[:-1] + recalls[:-1]),
        0.0,
    )
    best_idx = int(np.argmax(f1_scores))
    return float(thresholds[best_idx]), float(f1_scores[best_idx])


def evaluate_model(
    name: str,
    y_true: np.ndarray,
    y_probs: np.ndarray,
    threshold: float,
) -> dict:
    """Calculate fraud-relevant metrics at the chosen probability threshold."""
    y_pred = (y_probs >= threshold).astype(int)
    cm = confusion_matrix(y_true, y_pred)

    return {
        "model_name": name,
        "threshold": round(threshold, 4),
        "pr_auc": round(float(average_precision_score(y_true, y_probs)), 4),
        "precision": round(float(precision_score(y_true, y_pred, zero_division=0)), 4),
        "recall": round(float(recall_score(y_true, y_pred, zero_division=0)), 4),
        "f1_score": round(float(f1_score(y_true, y_pred, zero_division=0)), 4),
        "confusion_matrix": {
            "true_negative": int(cm[0, 0]),
            "false_positive": int(cm[0, 1]),
            "false_negative": int(cm[1, 0]),
            "true_positive": int(cm[1, 1]),
        },
    }


def save_confusion_matrix_plot(cm_dict: dict, model_name: str, output_path: Path) -> None:
    """Save a clean heatmap visualization of the best model's confusion matrix."""
    matrix = np.array([
        [cm_dict["true_negative"], cm_dict["false_positive"]],
        [cm_dict["false_negative"], cm_dict["true_positive"]],
    ])
    plt.figure(figsize=(6, 5))
    sns.heatmap(
        matrix,
        annot=True,
        fmt=",d",
        cmap="Blues",
        xticklabels=["Normal (0)", "Fraud (1)"],
        yticklabels=["Normal (0)", "Fraud (1)"],
    )
    plt.title(f"Confusion Matrix — {model_name} (Test Set)")
    plt.xlabel("Predicted Label")
    plt.ylabel("Actual Label")
    plt.tight_layout()
    plt.savefig(output_path, dpi=150)
    plt.close()


def main() -> None:
    if not DATA_PATH.exists():
        raise FileNotFoundError(f"Dataset not found at {DATA_PATH}")

    print("1. Loading dataset...")
    df = pd.read_csv(DATA_PATH)
    X = df.drop(columns=["Class"])
    y = df["Class"].values
    feature_names = list(X.columns)

    # ---------------------------------------------------------
    # 2. Stratified Split: 70% Train, 15% Val, 15% Test
    # ---------------------------------------------------------
    print("2. Splitting dataset (70% Train / 15% Val / 15% Test)...")
    X_train, X_temp, y_train, y_temp = train_test_split(
        X, y, test_size=0.30, stratify=y, random_state=RANDOM_STATE
    )
    X_val, X_test, y_val, y_test = train_test_split(
        X_temp, y_temp, test_size=0.50, stratify=y_temp, random_state=RANDOM_STATE
    )

    # ---------------------------------------------------------
    # 3. Scale ONLY 'Time' and 'Amount' (Fit on Train ONLY!)
    # ---------------------------------------------------------
    print("3. Scaling Time and Amount using RobustScaler (fit on Train only)...")
    scaler = RobustScaler()
    cols_to_scale = ["Time", "Amount"]

    X_train = X_train.copy()
    X_val = X_val.copy()
    X_test = X_test.copy()

    X_train[cols_to_scale] = scaler.fit_transform(X_train[cols_to_scale])
    X_val[cols_to_scale] = scaler.transform(X_val[cols_to_scale])
    X_test[cols_to_scale] = scaler.transform(X_test[cols_to_scale])

    # Calculate class imbalance ratio for XGBoost
    neg_count = int(np.sum(y_train == 0))
    pos_count = int(np.sum(y_train == 1))
    scale_pos_weight = neg_count / max(pos_count, 1)

    # ---------------------------------------------------------
    # 4. Define Models
    # ---------------------------------------------------------
    models = {
        "Logistic Regression": LogisticRegression(
            max_iter=1000,
            class_weight="balanced",
            random_state=RANDOM_STATE,
        ),
        "Random Forest": RandomForestClassifier(
            n_estimators=100,
            max_depth=12,
            class_weight="balanced",
            n_jobs=-1,
            random_state=RANDOM_STATE,
        ),
        "XGBoost": XGBClassifier(
            n_estimators=200,
            max_depth=5,
            learning_rate=0.05,
            scale_pos_weight=scale_pos_weight,
            eval_metric="aucpr",
            n_jobs=-1,
            random_state=RANDOM_STATE,
        ),
    }

    results = []
    trained_models = {}

    # ---------------------------------------------------------
    # 5. Train, Tune Threshold on Val, Evaluate on Test
    # ---------------------------------------------------------
    for name, model in models.items():
        print(f"\n4. Training {name}...")
        model.fit(X_train, y_train)
        trained_models[name] = model

        val_probs = model.predict_proba(X_val)[:, 1]
        best_thresh, val_f1 = find_best_threshold(y_val, val_probs)
        print(f"   -> Optimal Val Threshold: {best_thresh:.4f} (Val F1: {val_f1:.4f})")

        test_probs = model.predict_proba(X_test)[:, 1]
        metrics = evaluate_model(name, y_test, test_probs, best_thresh)
        results.append(metrics)

        print(
            f"   -> Test PR-AUC: {metrics['pr_auc']:.4f} | "
            f"Precision: {metrics['precision']:.4f} | "
            f"Recall: {metrics['recall']:.4f} | "
            f"F1: {metrics['f1_score']:.4f}"
        )

    # ---------------------------------------------------------
    # 6. Select Best Model (by PR-AUC, then F1-Score)
    # ---------------------------------------------------------
    results.sort(key=lambda r: (r["pr_auc"], r["f1_score"]), reverse=True)
    best_result = results[0]
    best_model_name = best_result["model_name"]
    best_model = trained_models[best_model_name]

    print(f"\nBest Model Selected: {best_model_name} (PR-AUC: {best_result['pr_auc']:.4f})")

    # ---------------------------------------------------------
    # 7. Save Artifacts for FastAPI Backend
    # ---------------------------------------------------------
    joblib.dump(best_model, MODELS_DIR / "best_model.joblib")
    joblib.dump(scaler, MODELS_DIR / "scaler.joblib")

    metadata = {
        "best_model_name": best_model_name,
        "optimal_threshold": best_result["threshold"],
        "feature_names": feature_names,
        "scaled_columns": cols_to_scale,
        "all_model_results": results,
    }
    with open(MODELS_DIR / "model_metadata.json", "w", encoding="utf-8") as f:
        json.dump(metadata, f, indent=2)

    save_confusion_matrix_plot(
        best_result["confusion_matrix"],
        best_model_name,
        REPORTS_DIR / "best_model_confusion_matrix.png",
    )

    print(f"Saved model artifacts to: {MODELS_DIR}")
    print(f"Saved confusion matrix chart to: {REPORTS_DIR / 'best_model_confusion_matrix.png'}")


if __name__ == "__main__":
    main()