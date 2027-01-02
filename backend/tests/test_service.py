import json
from urllib.error import HTTPError
from urllib.request import ProxyHandler, build_opener

import pytest
from sqlalchemy import create_engine, text

from resolba.database import database_url


@pytest.fixture
def local_http():
    return build_opener(ProxyHandler({}))


def test_running_api(local_http):
    with local_http.open("http://127.0.0.1:8000/healthz", timeout=5) as response:
        assert response.status == 200
        assert response.headers["Cache-Control"] == "no-store"
        assert json.load(response) == {"status": "ready"}


def test_intake_is_closed(local_http):
    with pytest.raises(HTTPError) as error:
        local_http.open("http://127.0.0.1:8000/api/v1/reports", data=b"{}", timeout=5)
    assert error.value.code == 404


def test_database():
    engine = create_engine(database_url("resolba_api"))
    with engine.connect() as connection:
        assert connection.scalar(text("SELECT current_database()")) == "resolba_local"
        assert connection.scalar(text("SELECT current_user")) == "resolba_api"
        assert not connection.scalar(text("SELECT rolsuper FROM pg_roles WHERE rolname = current_user"))
        assert connection.scalar(text("SELECT ST_AsText(ST_MakePoint(1, 2))")) == "POINT(1 2)"


def test_external_database_rejected(monkeypatch):
    monkeypatch.setenv("PGHOST", "example.invalid")
    with pytest.raises(ValueError, match="loopback"):
        database_url("resolba_api")
