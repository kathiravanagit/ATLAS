"""Store the victim location a complaint reports.

Ranking measured distance from a point hashed out of the case id, so nothing a
filer entered could move the result. This column holds the reported point as
"lat,lng". It is text rather than two floats because it is personal data and
goes through the same field encryption as victim_name. Empty = not reported.
"""
from alembic import op
import sqlalchemy as sa


revision = "0010_case_victim_location"
down_revision = "0009_field_outcome_labels"
branch_labels = None
depends_on = None


def _has_column(inspector) -> bool:
    return any(col["name"] == "victim_location" for col in inspector.get_columns("cases"))


def upgrade() -> None:
    inspector = sa.inspect(op.get_bind())
    if "cases" in set(inspector.get_table_names()) and not _has_column(inspector):
        op.add_column("cases", sa.Column("victim_location", sa.Text(), nullable=True))


def downgrade() -> None:
    inspector = sa.inspect(op.get_bind())
    if "cases" in set(inspector.get_table_names()) and _has_column(inspector):
        with op.batch_alter_table("cases") as batch:
            batch.drop_column("victim_location")
