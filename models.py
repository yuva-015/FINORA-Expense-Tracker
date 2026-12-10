
from sqlalchemy import (
    Column,
    Integer,
    String,
    Numeric,
    Date,
    DateTime,
    Text,
    Boolean,
    ForeignKey,
    UniqueConstraint,
)
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship

from database import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)

    email = Column(String(255), nullable=False, unique=True, index=True)

    password_hash = Column(String(255), nullable=True)

    google_id = Column(String(255), nullable=True, unique=True, index=True)

    is_email_verified = Column(Boolean, default=False, nullable=False)

    is_active = Column(Boolean, default=True, nullable=False)

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )

    transactions = relationship(
        "Transaction",
        back_populates="user"
    )


class Transaction(Base):
    __tablename__ = "transactions"

    id = Column(Integer, primary_key=True, index=True)

    title = Column(String(150), nullable=False)

    amount = Column(Numeric(10, 2), nullable=False)

    category = Column(String(100), nullable=False)

    transaction_type = Column(String(20), nullable=False)

    date = Column(Date, nullable=False)

    description = Column(Text, nullable=True)

    user_id = Column(
        Integer,
        ForeignKey("users.id"),
        nullable=True,
        index=True
    )

    user = relationship(
        "User",
        back_populates="transactions"
    )

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )
