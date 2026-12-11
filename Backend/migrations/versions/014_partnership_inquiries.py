"""Persist public Partnerships inquiries for the dashboard."""

from alembic import op

revision = "014_partnership_inquiries"
down_revision = "013_spend_enforcement"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("""
        CREATE TABLE IF NOT EXISTS partnership_inquiries (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            first_name TEXT NOT NULL,
            last_name TEXT NOT NULL,
            email TEXT NOT NULL,
            organization TEXT NOT NULL,
            role TEXT,
            kind TEXT NOT NULL CHECK (kind IN ('partnership', 'application')),
            objective TEXT,
            application TEXT,
            request_type TEXT,
            message TEXT NOT NULL,
            raw_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
            metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
            status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'reviewed', 'archived')),
            submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
    """)
    op.execute("CREATE INDEX IF NOT EXISTS idx_partnership_inquiries_submitted_at ON partnership_inquiries (submitted_at DESC)")
    op.execute("CREATE INDEX IF NOT EXISTS idx_partnership_inquiries_status ON partnership_inquiries (status)")


def downgrade() -> None:
    op.execute("DROP TABLE IF EXISTS partnership_inquiries")
