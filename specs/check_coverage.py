"""Check the planned coverage in the technical guides without running the application."""

import re
from pathlib import Path


DOCS = Path(__file__).resolve().parents[1] / "docs" / "technical"


def table(name, header):
    active = False
    for line in (DOCS / name).read_text(encoding="utf8").splitlines():
        if not line.startswith("|"):
            active = False
        elif line.startswith(header):
            active = True
        elif active and not line.startswith("|---"):
            yield [cell.strip() for cell in line.strip("|").split("|")]


def indexed(rows, prefix, count):
    records = {}
    for row in rows:
        key = re.split(r"[. ]", row[0], maxsplit=1)[0]
        if key in records:
            raise ValueError(f"Duplicate row for {key}")
        records[key] = row
    expected = {f"{prefix}{i:02}" for i in range(1, count + 1)}
    if records.keys() != expected:
        raise ValueError(f"Missing or unexpected {prefix} rows: {sorted(expected ^ records.keys())}")
    return records


def references(cell, allowed, key):
    refs = set(cell.split(", "))
    if refs - allowed.keys():
        raise ValueError(f"{key} has unknown references: {sorted(refs - allowed.keys())}")
    return refs


def main():
    features = indexed(table("requirements.md", "| ID | Priority |"), "F", 24)
    quality = indexed(table("requirements.md", "| ID | Target |"), "N", 10)
    requirements = features | quality
    work = indexed(table("backlog.md", "| ID | Priority |"), "B", 29)
    threats = indexed(table("security.md", "| ID / threat |"), "T", 14)
    tests = indexed(table("testing.md", "| Test | Trace |"), "C", 44)
    procedures = set()
    for key, action, result in table("testing.md", "| Requirement | Procedure |"):
        if key not in requirements or key in procedures or not action or not result:
            raise ValueError(f"Invalid or duplicate procedure for {key}")
        procedures.add(key)

    traces = {key: set() for key in requirements | threats}
    for test, (_, trace, result) in tests.items():
        refs = references(trace, traces, test)
        if not result or not refs.intersection(requirements):
            raise ValueError(f"{test} needs a requirement and an expected result")
        for key in refs:
            traces[key].add(test)

    procedure_link = "[Procedure](testing.md#evidence-beyond-the-numbered-scenarios)"
    for key, row in requirements.items():
        references(row[-2], work, key)
        expected = traces[key].copy()
        if key in procedures:
            expected.add(procedure_link)
        if not expected or set(row[-1].split(", ")) != expected:
            raise ValueError(f"{key} has {row[-1]!r} in Checks. Expected {sorted(expected)}")
    for key in threats:
        if not traces[key]:
            raise ValueError(f"No scenario covers {key}")
    print(
        f"Planned coverage: {len(requirements)} requirements, {len(threats)} threats, "
        f"{len(tests)} scenarios and {len(procedures)} separate procedures."
    )


if __name__ == "__main__":
    main()
