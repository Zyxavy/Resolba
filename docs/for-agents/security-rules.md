# Security review

Trace each changed field through the [access rules](../technical/security.md) and [processing register](../technical/data-governance.md). Check who can read it in searches, individual records, files, logs, exports and restored backups.

Use fictional identities to test a revoked session, an unrelated office and a reporter with the wrong token. Review [evidence handling](../technical/verification.md) before changing uploads or image processing.

Withdraw an approved test record. Check the page, media, cached copies and both export formats after recovery. Record unresolved risks against the [release gates](../technical/requirements.md#release-gates).
