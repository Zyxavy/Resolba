import json
import os
from pathlib import Path
from types import SimpleNamespace
from typing import cast

import pytest
from fastapi import Request
from sqlalchemy import create_engine

from resolba import database, local_keys
from resolba.main import health, live


@pytest.fixture
def mounted(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> Path:
    for name in list(os.environ):
        if name.startswith("PG"):
            monkeypatch.delenv(name)
    monkeypatch.setenv("RESOLBA_MODE", "hosted")
    monkeypatch.setenv("RESOLBA_DB_HOST", "db.example.invalid")
    monkeypatch.setenv("RESOLBA_ALLOWED_DB_HOST", "db.example.invalid")
    monkeypatch.setenv("RESOLBA_DB_NAME", "trial")
    monkeypatch.setattr(database, "SECRETS", tmp_path)
    monkeypatch.setattr(local_keys, "SECRETS", tmp_path)
    (tmp_path / "ca.pem").touch()
    (tmp_path / "resolba_api").write_text("fictional/@?#\n")
    return tmp_path


def test_role_isolation(mounted: Path) -> None:
    url = database.service_url()
    assert url.username == "resolba_api" and url.password == "fictional/@?#"
    assert url.query["sslmode"] == "verify-full"
    assert url.query["sslrootcert"] == str(mounted / "ca.pem")
    with pytest.raises(FileNotFoundError):
        database.service_url(migration=True)
    (mounted / "resolba_migrator").write_text("fictional")
    assert database.service_url(migration=True).username == "resolba_migrator"
    with pytest.raises(ValueError):
        local_keys.bootstrap()
    (mounted / "ca.pem").unlink()
    with pytest.raises(ValueError):
        database.service_url()


@pytest.mark.parametrize(
    ("name", "value"),
    [
        ("PGSSLMODE", "disable"),
        ("RESOLBA_DB_HOST", "other.invalid"),
        ("RESOLBA_MODE", "typo"),
        ("RESOLBA_DB_PORT", "0"),
    ],
)
def test_reject_configuration(mounted: Path, monkeypatch: pytest.MonkeyPatch, name: str, value: str) -> None:
    monkeypatch.setenv(name, value)
    with pytest.raises(ValueError):
        database.service_url()


def test_mounted_keys(mounted: Path) -> None:
    directory = mounted / "keys"
    directory.mkdir()
    with pytest.raises(ValueError):
        local_keys.load_keys()
    assert not list(directory.iterdir())
    (directory / "3").write_bytes(bytes(31))
    with pytest.raises(ValueError):
        local_keys.load_keys()
    (directory / "3").write_bytes(bytes(32))
    assert local_keys.load_keys() == {3: bytes(32)}


def test_bad_keys_block_readiness_only() -> None:
    engine = create_engine(database.database_url("resolba_api"))
    try:
        state = SimpleNamespace(engine=engine, keys={1: bytes(32)})
        request = cast(Request, SimpleNamespace(app=SimpleNamespace(state=state)))
        response = health(request)
        assert response.status_code == 503
        assert response.headers["Cache-Control"] == "no-store"
        assert json.loads(bytes(response.body)) == {"status": "unavailable"}
        assert live().status_code == 200
    finally:
        engine.dispose()
