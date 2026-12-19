# FraudGuard AI

End-to-end credit card fraud detection web application built with **FastAPI**, **PostgreSQL**, **XGBoost**, and **React (TypeScript + Vite)**.

## Features
- **JWT Authentication:** Register/login as an analyst with protected API routes.
- **Analytics Dashboard:** Live KPI cards, prediction distribution chart, recent transactions table, and model evaluation metrics.
- **Single Transaction Risk Scanner:** Score individual transactions (`Time`, `Amount`, PCA features) in real time.
- **Batch CSV Upload:** Upload a `.csv` file (up to 500 rows) to score transactions in bulk and auto-flag suspicious entries.
- **Fraud Alerts Review Queue:** Review flagged transactions and mark them as `REVIEWED_SAFE` or `CONFIRMED_SUSPICIOUS`.

## Tech Stack
- **Backend:** FastAPI, Uvicorn, SQLAlchemy, PostgreSQL
- **ML:** scikit-learn, XGBoost, pandas, joblib
- **Frontend:** React, TypeScript, Vite, Axios, Recharts, Lucide React

## Local Setup

### 1. Backend
```powershell
cd C:\projects\fraudguard-ai
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn backend.app.main:app --reload