import json
from urllib.error import HTTPError
from urllib.request import OpenerDirector, ProxyHandler, build_opener

import pytest
from sqlalchemy import create_engine, text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.pool import NullPool

from resolba.database import database_url


@pytest.fixture
def local_http() -> OpenerDirector:
    return build_opener(ProxyHandler({}))


def test_running_api(local_http: OpenerDirector) -> None:
    with local_http.open("http://127.0.0.1:8000/healthz", timeout=5) as response:
        assert response.status == 200
        assert response.headers["Cache-Control"] == "no-store"
        assert json.load(response) == {"status": "ready"}


def test_intake_requires_headers(local_http: OpenerDirector) -> None:
    with pytest.raises(HTTPError) as error:
        local_http.open("http://127.0.0.1:8000/api/v1/reports", data=b"{}", timeout=5)
    assert error.value.code == 400
    assert error.value.headers["Cache-Control"] == "no-store"


def test_database() -> None:
    engine = create_engine(database_url("resolba_api"))
    with engine.connect() as connection:
        assert connection.scalar(text("SELECT current_database()")) == "resolba_local"
        assert connection.scalar(text("SELECT current_user")) == "resolba_api"
        assert not connection.scalar(text("SELECT rolsuper FROM pg_roles WHERE rolname = current_user"))
        assert connection.scalar(text("SELECT ST_AsText(ST_MakePoint(1, 2))")) == "POINT(1 2)"


def test_failed_transaction_rolls_back() -> None:
    engine = create_engine(database_url("resolba_api"), poolclass=NullPool)
    with engine.connect() as connection:
        with connection.begin():
            connection.execute(text("CREATE TEMP TABLE rollback_probe (id integer PRIMARY KEY)"))
            connection.execute(text("INSERT INTO rollback_probe VALUES (1)"))

        with pytest.raises(IntegrityError), connection.begin():
            connection.execute(text("INSERT INTO rollback_probe VALUES (2)"))
            assert connection.scalar(text("SELECT count(*) FROM rollback_probe")) == 2
            connection.execute(text("INSERT INTO rollback_probe VALUES (1)"))

        assert connection.scalars(text("SELECT id FROM rollback_probe")).all() == [1]


def test_external_database_rejected(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("PGHOST", "example.invalid")
    with pytest.raises(ValueError, match="loopback"):
        database_url("resolba_api")
