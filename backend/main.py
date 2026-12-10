
from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from sqlalchemy.exc import SQLAlchemyError
from typing import List

import models
import schemas

from database import get_db
from auth import get_current_user
from auth_routes import router as auth_router


# -------------------------
# INITIALIZE FINORA API
# -------------------------

app = FastAPI(
    title="FINORA Expense Tracker API",
    description="Backend API for FINORA Expense Tracker",
    version="2.1.0"
)


# -------------------------
# CORS CONFIGURATION
# -------------------------

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# -------------------------
# AUTHENTICATION ROUTER
# -------------------------

app.include_router(auth_router)


# -------------------------
# HOME
# -------------------------

@app.get("/")
def home():
    return {
        "message": "Welcome to FINORA API!",
        "status": "running",
        "version": "2.1.0"
    }


# -------------------------
# HEALTH CHECK
# -------------------------

@app.get("/health")
def health():
    return {
        "status": "healthy"
    }


# -------------------------
# CREATE TRANSACTION
# -------------------------

@app.post(
    "/transactions",
    response_model=schemas.TransactionResponse
)
def create_transaction(
    transaction: schemas.TransactionCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    new_transaction = models.Transaction(
        **transaction.model_dump(),
        user_id=current_user.id
    )

    try:
        db.add(new_transaction)
        db.commit()
        db.refresh(new_transaction)

        return new_transaction

    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to create transaction"
        )


# -------------------------
# GET ALL TRANSACTIONS
# -------------------------

@app.get(
    "/transactions",
    response_model=List[schemas.TransactionResponse]
)
def get_transactions(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    return (
        db.query(models.Transaction)
        .filter(
            models.Transaction.user_id == current_user.id
        )
        .order_by(models.Transaction.id.desc())
        .all()
    )


# -------------------------
# GET ONE TRANSACTION
# -------------------------

@app.get(
    "/transactions/{transaction_id}",
    response_model=schemas.TransactionResponse
)
def get_transaction(
    transaction_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    transaction = (
        db.query(models.Transaction)
        .filter(
            models.Transaction.id == transaction_id,
            models.Transaction.user_id == current_user.id
        )
        .first()
    )

    if transaction is None:
        raise HTTPException(
            status_code=404,
            detail="Transaction not found"
        )

    return transaction


# -------------------------
# UPDATE TRANSACTION
# -------------------------

@app.put(
    "/transactions/{transaction_id}",
    response_model=schemas.TransactionResponse
)
def update_transaction(
    transaction_id: int,
    updated_data: schemas.TransactionCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    transaction = (
        db.query(models.Transaction)
        .filter(
            models.Transaction.id == transaction_id,
            models.Transaction.user_id == current_user.id
        )
        .first()
    )

    if transaction is None:
        raise HTTPException(
            status_code=404,
            detail="Transaction not found"
        )

    for key, value in updated_data.model_dump().items():
        setattr(transaction, key, value)

    try:
        db.commit()
        db.refresh(transaction)

        return transaction

    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to update transaction"
        )


# -------------------------
# DELETE TRANSACTION
# -------------------------

@app.delete("/transactions/{transaction_id}")
def delete_transaction(
    transaction_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    transaction = (
        db.query(models.Transaction)
        .filter(
            models.Transaction.id == transaction_id,
            models.Transaction.user_id == current_user.id
        )
        .first()
    )

    if transaction is None:
        raise HTTPException(
            status_code=404,
            detail="Transaction not found"
        )

    try:
        db.delete(transaction)
        db.commit()

        return {
            "message": "Transaction deleted successfully"
        }

    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to delete transaction"
        )
