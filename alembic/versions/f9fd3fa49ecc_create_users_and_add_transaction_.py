
"""create users and add transaction ownership

Revision ID: f9fd3fa49ecc
Revises:
Create Date: 2026-11-29 22:10:40
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "f9fd3fa49ecc"
down_revision: Union[str, Sequence[str], None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create users table
    op.create_table(
        "users",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("email", sa.String(length=255), nullable=False),
        sa.Column("password_hash", sa.String(length=255), nullable=True),
        sa.Column("google_id", sa.String(length=255), nullable=True),
        sa.Column(
            "is_email_verified",
            sa.Boolean(),
            nullable=False,
            server_default=sa.false()
        ),
        sa.Column(
            "is_active",
            sa.Boolean(),
            nullable=False,
            server_default=sa.true()
        ),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False
        ),
        sa.PrimaryKeyConstraint("id"),
    )

    op.create_index(
        "ix_users_email",
        "users",
        ["email"],
        unique=True
    )

    op.create_index(
        "ix_users_google_id",
        "users",
        ["google_id"],
        unique=True
    )

    # Add nullable ownership to existing transactions
    op.add_column(
        "transactions",
        sa.Column("user_id", sa.Integer(), nullable=True)
    )

    op.create_index(
        "ix_transactions_user_id",
        "transactions",
        ["user_id"],
        unique=False
    )

    op.create_foreign_key(
        "fk_transactions_user_id_users",
        "transactions",
        "users",
        ["user_id"],
        ["id"]
    )


def downgrade() -> None:
    # Remove ownership relationship first
    op.drop_constraint(
        "fk_transactions_user_id_users",
        "transactions",
        type_="foreignkey"
    )

    op.drop_index(
        "ix_transactions_user_id",
        table_name="transactions"
    )

    op.drop_column("transactions", "user_id")

    op.drop_index("ix_users_google_id", table_name="users")
    op.drop_index("ix_users_email", table_name="users")

    op.drop_table("users")
