import json
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session

from backend.app.api.deps import get_current_user
from backend.app.core.security import create_access_token, hash_password, verify_password
from backend.app.database.session import get_db
from backend.app.models.db_models import AuditLog, FraudAlert, Transaction, User
from backend.app.schemas.schemas import (
    AlertResponse,
    AlertUpdate,
    Token,
    TransactionInput,
    TransactionResponse,
    UserCreate,
    UserResponse,
)
from backend.app.services.ml_service import ml_service

router = APIRouter(prefix="/api/v1")


@router.post("/auth/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def register(user_in: UserCreate, db: Session = Depends(get_db)):
    if db.query(User).filter(User.email == user_in.email).first():
        raise HTTPException(status_code=400, detail="Email already registered")

    user = User(
        email=user_in.email,
        full_name=user_in.full_name,
        hashed_password=hash_password(user_in.password),
        role="analyst",
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@router.post("/auth/login", response_model=Token)
def login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == form_data.username).first()
    if not user or not verify_password(form_data.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Invalid email or password")

    access_token = create_access_token(subject=user.email)
    return Token(access_token=access_token)


@router.get("/auth/me", response_model=UserResponse)
def read_me(current_user: User = Depends(get_current_user)):
    return current_user


@router.post("/predictions/single", response_model=TransactionResponse)
def predict_single(
    tx_in: TransactionInput,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    payload = tx_in.model_dump()
    result = ml_service.predict(payload)

    pca_only = {k: v for k, v in payload.items() if k.startswith("V")}
    tx = Transaction(
        user_id=current_user.id,
        time_feature=payload["Time"],
        amount=payload["Amount"],
        pca_features_json=json.dumps(pca_only),
        risk_score=result["risk_score"],
        prediction_label=result["prediction_label"],
        model_version=result["model_version"],
        source="SINGLE",
    )
    db.add(tx)
    db.commit()
    db.refresh(tx)

    if tx.prediction_label == "SUSPICIOUS":
        alert = FraudAlert(transaction_id=tx.id, review_status="PENDING")
        db.add(alert)
        db.commit()

    return tx


@router.get("/transactions", response_model=list[TransactionResponse])
def list_transactions(
    limit: int = 50,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return (
        db.query(Transaction)
        .filter(Transaction.user_id == current_user.id)
        .order_by(Transaction.created_at.desc())
        .limit(limit)
        .all()
    )


@router.get("/analytics/summary")
def analytics_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    total = db.query(Transaction).filter(Transaction.user_id == current_user.id).count()
    suspicious = (
        db.query(Transaction)
        .filter(Transaction.user_id == current_user.id, Transaction.prediction_label == "SUSPICIOUS")
        .count()
    )
    normal = total - suspicious
    pct = round((suspicious / total) * 100, 2) if total > 0 else 0.0

    return {
        "total_transactions": total,
        "normal_transactions": normal,
        "suspicious_transactions": suspicious,
        "suspicious_percentage": pct,
        "model_metrics": ml_service.metadata.get("all_model_results", []),
        "best_model": ml_service.metadata.get("best_model_name"),
    }


@router.get("/alerts", response_model=list[AlertResponse])
def list_alerts(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return (
        db.query(FraudAlert)
        .join(Transaction)
        .filter(Transaction.user_id == current_user.id)
        .order_by(FraudAlert.updated_at.desc())
        .all()
    )


@router.patch("/alerts/{alert_id}", response_model=AlertResponse)
def update_alert(
    alert_id: int,
    alert_in: AlertUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    alert = db.query(FraudAlert).filter(FraudAlert.id == alert_id).first()
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")

    alert.review_status = alert_in.review_status
    alert.reviewer_notes = alert_in.reviewer_notes
    alert.reviewed_by = current_user.id

    db.add(
        AuditLog(
            user_id=current_user.id,
            action="ALERT_UPDATED",
            details=f"Alert {alert.id} set to {alert_in.review_status}",
        )
    )
    db.commit()
    db.refresh(alert)
    return alert
