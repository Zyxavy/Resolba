from alembic import context
from sqlalchemy import create_engine, pool

from resolba.database import service_url

engine = create_engine(service_url(migration=True), poolclass=pool.NullPool, hide_parameters=True)
with engine.connect() as connection:
    context.configure(connection=connection)
    with context.begin_transaction():
        context.run_migrations()
