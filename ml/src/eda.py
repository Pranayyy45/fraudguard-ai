from pathlib import Path
import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns

# ---------------------------------------------------------
# 1. Define Paths (works reliably from the project root)
# ---------------------------------------------------------
PROJECT_ROOT = Path(__file__).resolve().parents[2]
DATA_PATH = PROJECT_ROOT / "ml" / "dataset" / "creditcard.csv"
REPORTS_DIR = PROJECT_ROOT / "ml" / "reports"
REPORTS_DIR.mkdir(parents=True, exist_ok=True)


def run_eda() -> None:
    # Verify dataset exists before loading
    if not DATA_PATH.exists():
        raise FileNotFoundError(
            f"Dataset not found at {DATA_PATH}.\n"
            "Please download creditcard.csv from Kaggle and place it in ml/dataset/."
        )

    print("Loading dataset...")
    df = pd.read_csv(DATA_PATH)

    # ---------------------------------------------------------
    # 2. Basic Structure & Data Quality Checks
    # ---------------------------------------------------------
    print("\n--- Dataset Shape ---")
    print(f"Rows (Transactions): {df.shape[0]:,}")
    print(f"Columns (Features) : {df.shape[1]}")

    print("\n--- Column Names ---")
    print(list(df.columns))

    print("\n--- Missing Values ---")
    total_missing = int(df.isnull().sum().sum())
    print(f"Total missing values across entire dataset: {total_missing}")

    print("\n--- Duplicate Rows ---")
    duplicate_count = int(df.duplicated().sum())
    print(f"Exact duplicate rows found: {duplicate_count:,}")

    # ---------------------------------------------------------
    # 3. Class Imbalance Analysis
    # ---------------------------------------------------------
    print("\n--- Class Distribution (0 = Normal, 1 = Fraud) ---")
    class_counts = df["Class"].value_counts()
    class_pct = df["Class"].value_counts(normalize=True) * 100

    normal_count = int(class_counts.get(0, 0))
    fraud_count = int(class_counts.get(1, 0))
    print(f"Normal (0): {normal_count:,} ({class_pct.get(0, 0):.4f}%)")
    print(f"Fraud  (1): {fraud_count:,} ({class_pct.get(1, 0):.4f}%)")

    # ---------------------------------------------------------
    # 4. Transaction Amount Summary
    # ---------------------------------------------------------
    print("\n--- Transaction Amount Summary by Class ---")
    print(df.groupby("Class")["Amount"].describe().round(2))

    # ---------------------------------------------------------
    # 5. Save Visualizations to ml/reports/
    # ---------------------------------------------------------
    sns.set_theme(style="whitegrid")

    # Plot 1: Class Imbalance Bar Chart (Log Scale for visibility)
    plt.figure(figsize=(7, 5))
    ax = sns.countplot(x="Class", data=df, hue="Class", palette=["#2563eb", "#dc2626"], legend=False)
    ax.set_yscale("log")
    ax.set_title("Transaction Class Distribution (Log Scale)")
    ax.set_xlabel("Class (0 = Normal, 1 = Fraud)")
    ax.set_ylabel("Count (Log Scale)")
    for container in ax.containers:
        ax.bar_label(container, fmt="%d")
    plt.tight_layout()
    plt.savefig(REPORTS_DIR / "class_distribution.png", dpi=150)
    plt.close()

    # Plot 2: Transaction Amount Distribution (Capped at $500 for readability)
    fig, axes = plt.subplots(1, 2, figsize=(12, 4))
    normal_amounts = df[df["Class"] == 0]["Amount"]
    fraud_amounts = df[df["Class"] == 1]["Amount"]

    sns.histplot(normal_amounts[normal_amounts <= 500], bins=50, color="#2563eb", ax=axes[0])
    axes[0].set_title("Normal Transactions (Amount <= 500)")
    axes[0].set_xlabel("Amount")

    sns.histplot(fraud_amounts[fraud_amounts <= 500], bins=50, color="#dc2626", ax=axes[1])
    axes[1].set_title("Fraud Transactions (Amount <= 500)")
    axes[1].set_xlabel("Amount")

    plt.tight_layout()
    plt.savefig(REPORTS_DIR / "amount_distribution.png", dpi=150)
    plt.close()

    # Plot 3: Top Feature Correlations with Class
    correlations = df.corr(numeric_only=True)["Class"].drop("Class").sort_values()
    top_corr = pd.concat([correlations.head(5), correlations.tail(5)])

    plt.figure(figsize=(8, 5))
    colors = ["#dc2626" if val < 0 else "#2563eb" for val in top_corr.values]
    plt.barh(top_corr.index, top_corr.values, color=colors)
    plt.title("Top Positive & Negative Correlations with Fraud Class")
    plt.xlabel("Pearson Correlation Coefficient")
    plt.tight_layout()
    plt.savefig(REPORTS_DIR / "top_correlations.png", dpi=150)
    plt.close()

    print(f"\nEDA complete! Charts saved to: {REPORTS_DIR}")


if __name__ == "__main__":
    run_eda()