from typing import Any

import psycopg

from resolba.database import database_url


def connect(user: str = "resolba_api") -> psycopg.Connection[tuple[Any, ...]]:
    url = database_url(user)
    return psycopg.connect(
        host=url.host,
        port=url.port,
        dbname=url.database,
        user=user,
        connect_timeout=3,
        options="-c statement_timeout=10000",
    )
