"""Bootstrap only the isolated Compose environment. Never replace a provisioned key."""

from hashlib import sha256
from pathlib import Path
from secrets import token_bytes

from sqlalchemy import create_engine, text

from .database import SECRETS, database_url, hosted

DIRECTORY = Path("/app/local-keys")
VERSIONS = (1, 2)


def load_keys() -> dict[int, bytes]:
    if hosted():
        mounted = {
            int(path.name): path.read_bytes()
            for path in (SECRETS / "keys").iterdir()
            if path.name.isdecimal() and path.name == str(int(path.name))
        }
        if not mounted or any(len(key) != 32 for key in mounted.values()):
            raise ValueError("Invalid mounted key set")
        return mounted
    keys = {}
    for version in VERSIONS:
        try:
            raw = (DIRECTORY / str(version)).read_bytes()
        except OSError:
            continue
        if len(raw) == 32:
            keys[version] = raw
    return keys


def bootstrap() -> None:
    engine = create_engine(database_url("postgres"), hide_parameters=True)
    with engine.begin() as db:
        db.execute(text("LOCK TABLE restricted.intake_policy IN EXCLUSIVE MODE"))
        for table in ("intake_keys", "intake_policy", "report_access", "retirement_markers"):
            if db.scalar(text(f"SELECT EXISTS(SELECT FROM restricted.{table})")):
                return
        for version in VERSIONS:
            path = DIRECTORY / str(version)
            if not path.exists():
                with path.open("xb") as output:
                    output.write(token_bytes(32))
        keys = load_keys()
        if len(keys) != len(VERSIONS):
            raise RuntimeError("Local key set is incomplete")
        for version, key in keys.items():
            db.execute(
                text("INSERT INTO restricted.intake_keys VALUES (:version, :fingerprint)"),
                {"version": version, "fingerprint": sha256(key).digest()},
            )
        db.execute(
            text("INSERT INTO restricted.intake_policy (active_version,lookup_versions) VALUES (1,'{1,2}')")
        )


if __name__ == "__main__":
    bootstrap()
