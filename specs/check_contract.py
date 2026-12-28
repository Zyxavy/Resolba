"""Offline structural checks for fictional API examples. Run with uv run."""
# /// script
# requires-python = ">=3.11"
# dependencies = ["openapi-spec-validator>=0.7,<0.9", "jsonschema[format]>=4.23,<5", "pyyaml>=6,<7"]
# ///
import csv
import json
from pathlib import Path

import yaml
from jsonschema import Draft202012Validator, FormatChecker
from openapi_spec_validator import validate


ROOT = Path(__file__).resolve().parent
EXAMPLES = ROOT / "examples"
spec = yaml.safe_load((ROOT / "openapi.yaml").read_text(encoding="utf8"))
validate(spec)
operations = {}
for path, item in spec["paths"].items():
    for verb, op in item.items():
        if verb == "parameters":
            continue
        name = op["operationId"]
        assert name not in operations, name
        operations[name] = op
        prefix = path.split("/")[1]
        auth = {"staff": "StaffBearer", "reports": "ReporterToken", "partners": "PartnerTLS"}.get(prefix)
        assert op.get("security", spec["security"]) == ([{auth: []}] if auth else []), name
        if auth:
            for code, response in op["responses"].items():
                if code.startswith("2"):
                    assert "Cache-Control" in response["headers"], name
        if verb in ("post", "put") and auth != "PartnerTLS":
            assert any(p.get("$ref", "").endswith(("Idempotency", "ReportOperation"))
                       for p in op["parameters"]), name


def check(schema, data, valid=True):
    root = {"components": spec["components"], "$ref": f"#/components/schemas/{schema}"}
    validator = Draft202012Validator(root, format_checker=FormatChecker())
    if valid:
        validator.validate(data)
    elif validator.is_valid(data):
        raise AssertionError(f"{schema} accepted invalid fixture")


examples = json.loads((EXAMPLES / "contract-examples.json").read_text(encoding="utf8"))
for name, op in operations.items():
    body = op.get("requestBody", {}).get("content", {}).get("application/json")
    if body:
        assert body["schema"]["$ref"].split("/")[-1] in examples, name
for schema, data in examples.items():
    check(schema, data)

# Remove a conditional or mandatory field, then check invalid values separately.
for schema, field in {
    "PrivateStatus": "timeline", "UploadInput": "transformation",
    "ReviewInput": "target", "Proof": "receipt_ref", "PartnerEvent": "revision",
    "EvidenceDecision": "derivative_version", "MembershipInput": "expires_at",
    "TransitionInput": "evidence_unavailable_reason", "Publication": "media_approvals",
    "Withdrawal": "publication_version", "Grouping": "report_ids", "AssessmentInput": "cycle_id",
}.items():
    check(schema, {k: v for k, v in examples[schema].items() if k != field}, False)

for schema, patch in [
    ("Receipt", {"token": "forbidden"}), ("FollowUp", {"disposition": "fixed"}),
    ("UploadInput", {"bytes": 10000001}), ("UploadCompletion", {"sha256": "short"}),
    ("Grouping", {"action": "merge"}), ("PartnerReferral", {"receipt_id": "private"}),
    ("PartnerEvent", {"status": "agency_closed"}), ("TransitionInput", {"disposition": None}),
    ("TransitionInput", {"next_state": "in_progress"}), ("MembershipDecision", {"expected_version": 0}),
]:
    check(schema, examples[schema] | patch, False)

export = json.loads((EXAMPLES / "cases.json").read_text(encoding="utf8"))
check("CaseExport", export)
case = export["items"][0]
check("CaseExport", export | {"debug": "private"}, False)
check("PublicCase", case | {"source_reference": case["source_reference"] | {"project_id": "private"}}, False)
check("PublicCase", case | {"events": [{"report_id": "private", **case["events"][0]}]}, False)
check("PublicCase", case | {"processing_state": "agency_closed", "disposition": "duplicate",
                            "verification_state": "confirmed"}, False)

columns = "schema_version generated_at public_id publication_version summary source_system dataset source_key source_version stage responsible_organization processing_state disposition verification_state overdue".split()
with (EXAMPLES / "cases.csv").open(encoding="utf8", newline="") as stream:
    rows = csv.DictReader(stream)
    assert rows.fieldnames == columns
    for row, item in zip(rows, export["items"], strict=True):
        flat = {**export, **item, **item.get("source_reference", {})}
        expected = {}
        for key in columns:
            value = flat.get(key)
            if isinstance(value, bool):
                value = str(value).lower()
            expected[key] = "" if value is None else str(value)
        assert row == expected
print(f"Passed {len(operations)} operation checks, {len(examples)} schema examples, negative cases and exports.")
