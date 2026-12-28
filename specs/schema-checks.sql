-- Fictional, single-session constraint checks. Run with stop-on-error.
BEGIN;
DO $$
DECLARE
    r uuid;
    other uuid;
    a uuid;
    b uuid;
    actor uuid;
    office uuid;
    policy uuid;
    cycle uuid;
    digest_a bytea := uuid_send(gen_random_uuid());
    digest_b bytea := uuid_send(gen_random_uuid());
BEGIN
    -- C02, C14, C30. Neither report needs a known project.
    INSERT INTO private.reports(receipt_id, source_channel, category, private_description, submitted_reference)
    VALUES ('fixture-a','local','defect','Loose railing','{"dataset":"dpwh","project":"00042"}') RETURNING id INTO r;
    INSERT INTO private.reports(receipt_id, source_channel, category, private_description, site_context)
    VALUES ('fixture-b','local','defect','Loose railing','East footbridge') RETURNING id INTO other;
    IF NOT EXISTS (SELECT FROM private.reports WHERE id = r AND source_record_id IS NULL
                   AND submitted_reference->>'project' = '00042') THEN
        RAISE EXCEPTION 'Lost original reference';
    END IF;
    BEGIN
        INSERT INTO private.reports(receipt_id,source_channel,category,private_description)
        VALUES ('fixture-c','local','defect','Loose railing');
        RAISE EXCEPTION 'Missing context accepted';
    EXCEPTION WHEN check_violation THEN NULL;
    END;

    -- C03, C28. Identical operation keys in distinct scopes are permitted.
    INSERT INTO restricted.report_access(report_id,token_digest) VALUES (r,digest_a),(other,digest_b);
    INSERT INTO restricted.intake_idempotency(token_digest, report_id, idempotency_key, canonical_body_hash)
    VALUES (digest_a,r,repeat('x',16),digest_b);
    BEGIN
        INSERT INTO restricted.intake_idempotency(token_digest, report_id, idempotency_key, canonical_body_hash)
        VALUES (uuid_send(gen_random_uuid()),other,repeat('x',16),digest_b);
        RAISE EXCEPTION 'Unbound digest accepted';
    EXCEPTION WHEN foreign_key_violation THEN NULL;
    END;
    INSERT INTO restricted.intake_idempotency(token_digest, report_id, idempotency_key, canonical_body_hash)
    VALUES (digest_b,other,repeat('x',16),digest_b);
    BEGIN
        INSERT INTO restricted.intake_idempotency SELECT * FROM restricted.intake_idempotency WHERE report_id = r;
        RAISE EXCEPTION 'Duplicate operation accepted';
    EXCEPTION WHEN unique_violation THEN NULL;
    END;
    UPDATE private.reports SET triage_state = 'under_review' WHERE id = r;
    IF NOT EXISTS (SELECT FROM restricted.intake_idempotency WHERE report_id = r AND initial_triage_state = 'received')
        THEN RAISE EXCEPTION 'Replay changed'; END IF;
    BEGIN
        UPDATE private.reports SET receipt_id = 'changed' WHERE id = r;
        RAISE EXCEPTION 'Receipt changed';
    EXCEPTION WHEN check_violation THEN NULL;
    END;

    -- C07, C09. Preserve link history and reject circular redirects.
    INSERT INTO core.actors(kind,subject_ref) VALUES ('staff','fixture-reviewer') RETURNING id INTO actor;
    INSERT INTO core.organizations(name,type) VALUES ('Example desk','test') RETURNING id INTO office;
    INSERT INTO core.policy_versions(category,configuration,approved_by,effective_at)
    VALUES ('fixture','{}',actor,now()) RETURNING id INTO policy;
    INSERT INTO core.cases(public_id,category) VALUES ('fixture-one','defect') RETURNING id INTO a;
    INSERT INTO core.cases(public_id,category) VALUES ('fixture-two','defect') RETURNING id INTO b;
    INSERT INTO private.report_case_links(report_id,case_id,actor_id,reason) VALUES (r,a,actor,'fixture');
    BEGIN
        INSERT INTO private.report_case_links(report_id,case_id,actor_id,reason) VALUES (r,b,actor,'fixture');
        RAISE EXCEPTION 'Two current links';
    EXCEPTION WHEN unique_violation THEN NULL;
    END;
    UPDATE private.report_case_links SET ended_at = now() WHERE report_id = r;
    INSERT INTO private.report_case_links(report_id,case_id,actor_id,reason) VALUES (r,b,actor,'correction');
    UPDATE core.cases SET canonical_case_id = b WHERE id = a;
    BEGIN
        UPDATE core.cases SET canonical_case_id = a WHERE id = b;
        RAISE EXCEPTION 'Redirect cycle';
    EXCEPTION WHEN check_violation THEN NULL;
    END;
    INSERT INTO core.assignments(case_id,organization_id,routing_policy_id) VALUES (b,office,policy);
    BEGIN
        INSERT INTO core.assignments(case_id,organization_id,routing_policy_id) VALUES (b,office,policy);
        RAISE EXCEPTION 'Two current assignments';
    EXCEPTION WHEN unique_violation THEN NULL;
    END;

    -- C08, C10, C11. A dispatch needs proof and a decision belongs to one issue.
    BEGIN
        INSERT INTO private.deliveries(case_id,adapter,dedupe_key,recipient_org_id,routing_policy_id,approved_by,state)
        VALUES (b,'local','fixture',office,policy,actor,'delivered');
        RAISE EXCEPTION 'Delivery without proof';
    EXCEPTION WHEN check_violation THEN NULL;
    END;
    INSERT INTO core.resolution_cycles(case_id,cycle_no) VALUES (b,1) RETURNING id INTO cycle;
    BEGIN
        UPDATE core.cases SET current_cycle_id = cycle WHERE id = a;
        RAISE EXCEPTION 'Cross-case cycle';
    EXCEPTION WHEN foreign_key_violation THEN NULL;
    END;
    BEGIN
        UPDATE core.resolution_cycles SET disposition = 'no_defect_found', agency_response_at = now(),
            verification_state = 'confirmed' WHERE id = cycle;
        RAISE EXCEPTION 'Non-repair confirmed';
    EXCEPTION WHEN check_violation THEN NULL;
    END;

    -- C15. Retain invalid upstream coordinates in the source snapshot only.
    INSERT INTO private.location_observations(case_id,point,observer_scope,source_type,review_state)
    VALUES (b,'SRID=4326;POINT(120 12)','fixture','manual','pending');
    BEGIN
        INSERT INTO private.location_observations(case_id,point,observer_scope,source_type,review_state)
        VALUES (b,'SRID=4326;POINT(120 95)','fixture','manual','pending');
        RAISE EXCEPTION 'Latitude out of range';
    EXCEPTION WHEN check_violation THEN NULL;
    END;

    -- C13, C40. Remove the published revision and refuse a stale rebuild.
    INSERT INTO publication.public_cases(public_id,projection_version,approved_title,sanitized_summary,
        state_label,verification_label,published_at)
    VALUES ('fixture-two',1,'Bridge','Railing','triage','not_applicable',now());
    INSERT INTO publication.public_events(public_id,projection_version,sequence,type,recorded_at,summary)
    VALUES ('fixture-two',1,1,'review',now(),'Review started');
    INSERT INTO core.withdrawals(public_id,projection_version,reason_code) VALUES ('fixture-two',1,'fixture');
    IF EXISTS (SELECT FROM publication.public_events WHERE public_id = 'fixture-two')
        THEN RAISE EXCEPTION 'Stale timeline'; END IF;
    BEGIN
        INSERT INTO publication.public_cases(public_id,projection_version,approved_title,sanitized_summary,
            state_label,verification_label,published_at)
        VALUES ('fixture-two',1,'Bridge','Railing','triage','not_applicable',now());
        RAISE EXCEPTION 'Stale projection accepted';
    EXCEPTION WHEN check_violation THEN NULL;
    END;
END
$$;
ROLLBACK;
