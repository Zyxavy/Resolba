import os
from pathlib import Path
import re

from sqlalchemy import URL

SECRETS = Path("/run/secrets")


def hosted() -> bool:
    mode = os.getenv("RESOLBA_MODE", "local")
    if mode not in ("local", "hosted"):
        raise ValueError("Invalid deployment mode")
    return mode == "hosted"


def service_url(*, migration: bool = False) -> URL:
    if not hosted():
        return database_url("postgres" if migration else "resolba_api")

    if any(name.startswith("PG") for name in os.environ):
        raise ValueError("Remove inherited PostgreSQL settings")
    host = os.environ["RESOLBA_DB_HOST"]
    if host != os.environ["RESOLBA_ALLOWED_DB_HOST"] or not re.fullmatch(
        r"(?:[a-zA-Z0-9-]+\.)+[a-zA-Z]+", host
    ):
        raise ValueError("Expected an approved database hostname")
    name = os.environ["RESOLBA_DB_NAME"]
    port = int(os.getenv("RESOLBA_DB_PORT", "5432"))
    if not re.fullmatch(r"[a-zA-Z0-9_-]+", name) or not 1 <= port <= 65535:
        raise ValueError("Invalid database name or port")
    role = "resolba_migrator" if migration else "resolba_api"
    password = (SECRETS / role).read_text().rstrip("\r\n")
    ca = SECRETS / "ca.pem"
    if not password or not ca.is_file():
        raise ValueError("Missing database credentials or CA")
    return URL.create(
        "postgresql+psycopg",
        username=role,
        password=password,
        host=host,
        port=port,
        database=name,
        query={
            "connect_timeout": "3",
            "sslmode": "verify-full",
            "sslrootcert": str(ca),
            "gssencmode": "disable",
        },
    )


def database_url(user: str) -> URL:
    if hosted():
        raise ValueError("Local database helpers disabled")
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
