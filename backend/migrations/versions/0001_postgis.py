"""Enable PostGIS on the disposable local database."""

from alembic import op

revision = "0001_postgis"
down_revision = None


def upgrade() -> None:
    op.execute("CREATE EXTENSION IF NOT EXISTS postgis")


def downgrade() -> None:
    # The PostGIS image also installs this extension. Other objects may depend on it.
    pass
