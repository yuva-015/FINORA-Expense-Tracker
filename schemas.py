
from pydantic import BaseModel, Field, EmailStr, ConfigDict
from datetime import date
from decimal import Decimal
from typing import Optional


# -------------------------
# USER AUTHENTICATION
# -------------------------

class UserRegister(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class UserLogin(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class UserResponse(BaseModel):
    id: int
    email: EmailStr
    is_email_verified: bool
    is_active: bool

    model_config = ConfigDict(from_attributes=True)


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse


# -------------------------
# TRANSACTION SCHEMAS
# -------------------------

class TransactionCreate(BaseModel):
    title: str = Field(min_length=1, max_length=150)
    amount: Decimal = Field(
        gt=0,
        max_digits=10,
        decimal_places=2
    )
    category: str = Field(min_length=1, max_length=100)
    transaction_type: str = Field(
        pattern="^(income|expense)$"
    )
    date: date
    description: Optional[str] = Field(
        default=None,
        max_length=1000
    )


class TransactionResponse(BaseModel):
    id: int
    title: str
    amount: Decimal
    category: str
    transaction_type: str
    date: date
    description: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)
