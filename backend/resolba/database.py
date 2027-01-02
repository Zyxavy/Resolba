import os

from sqlalchemy import URL


def database_url(user: str) -> URL:
    host = os.environ.get("PGHOST", "/var/run/postgresql")
    if host not in ("/var/run/postgresql", "127.0.0.1"):
        raise ValueError("Use the Compose socket or a disposable loopback database")
    return URL.create(
        "postgresql+psycopg",
        username=user,
        host=host,
        port=int(os.environ.get("PGPORT", "5432")),
        database="resolba_local",
        query={"connect_timeout": "3"},
    )
