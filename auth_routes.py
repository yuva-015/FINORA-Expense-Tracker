

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

import models
import schemas
from database import get_db
from auth import (
    hash_password,
    verify_password,
    create_access_token,
    get_current_user
)


router = APIRouter(
    prefix="/auth",
    tags=["Authentication"]
)


# -------------------------
# USER REGISTRATION
# -------------------------

@router.post(
    "/register",
    response_model=schemas.TokenResponse,
    status_code=status.HTTP_201_CREATED
)
def register_user(
    user_data: schemas.UserRegister,
    db: Session = Depends(get_db)
):
    email = str(user_data.email).strip().lower()

    existing_user = (
        db.query(models.User)
        .filter(models.User.email == email)
        .first()
    )

    if existing_user:
        raise HTTPException(
            status_code=409,
            detail="Email already registered"
        )

    new_user = models.User(
        email=email,
        password_hash=hash_password(user_data.password),
        is_email_verified=False,
        is_active=True
    )

    try:
        db.add(new_user)
        db.commit()
        db.refresh(new_user)

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Email already registered"
        )

    access_token = create_access_token(new_user.id)

    return schemas.TokenResponse(
        access_token=access_token,
        token_type="bearer",
        user=new_user
    )


# -------------------------
# USER LOGIN
# -------------------------

@router.post(
    "/login",
    response_model=schemas.TokenResponse
)
def login_user(
    user_data: schemas.UserLogin,
    db: Session = Depends(get_db)
):
    email = str(user_data.email).strip().lower()

    user = (
        db.query(models.User)
        .filter(models.User.email == email)
        .first()
    )

    if (
        user is None
        or not user.is_active
        or not user.password_hash
        or not verify_password(
            user_data.password,
            user.password_hash
        )
    ):
        raise HTTPException(
            status_code=401,
            detail="Incorrect email or password"
        )

    access_token = create_access_token(user.id)

    return schemas.TokenResponse(
        access_token=access_token,
        token_type="bearer",
        user=user
    )


# -------------------------
# CURRENT LOGGED-IN USER
# -------------------------

@router.get(
    "/me",
    response_model=schemas.UserResponse
)
def get_me(
    current_user: models.User = Depends(get_current_user)
):
    return current_user


