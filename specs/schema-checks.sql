-- Fictional, single-session constraint checks. Run with stop-on-error.
BEGIN;
DO $$
DECLARE
    first_report uuid;
    second_report uuid;
    source_case uuid;
    retained_case uuid;
    actor uuid;
    publisher uuid;
    approver uuid;
    office uuid;
    policy uuid;
    cycle uuid;
    reply_id uuid;
    referral jsonb := '{"approved_description":"Loose railing","approved_site":"East entrance","instructions":"Inspect the railing"}';
    digest_a bytea := uuid_send(gen_random_uuid());
    digest_b bytea := uuid_send(gen_random_uuid());
BEGIN
    -- C02, C14, C30. Neither report needs a known project.
    INSERT INTO private.reports(receipt_id, source_channel, category, private_description, submitted_reference)
    VALUES ('fixture-a','local','defect','Loose railing','{"dataset":"dpwh","project":"00042"}') RETURNING id INTO first_report;
    INSERT INTO private.reports(receipt_id, source_channel, category, private_description, site_context)
    VALUES ('fixture-b','local','defect','Loose railing','East footbridge') RETURNING id INTO second_report;
    IF NOT EXISTS (SELECT FROM private.reports WHERE id = first_report AND source_record_id IS NULL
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
    INSERT INTO restricted.report_access(report_id,token_digest) VALUES (first_report,digest_a),(second_report,digest_b);
    INSERT INTO restricted.intake_idempotency(token_digest, report_id, idempotency_key, canonical_body_hash)
    VALUES (digest_a,first_report,repeat('x',16),digest_b);
    BEGIN
        INSERT INTO restricted.intake_idempotency(token_digest, report_id, idempotency_key, canonical_body_hash)
        VALUES (uuid_send(gen_random_uuid()),second_report,repeat('x',16),digest_b);
        RAISE EXCEPTION 'Unbound digest accepted';
    EXCEPTION WHEN foreign_key_violation THEN NULL;
    END;
    INSERT INTO restricted.intake_idempotency(token_digest, report_id, idempotency_key, canonical_body_hash)
    VALUES (digest_b,second_report,repeat('x',16),digest_b);
    BEGIN
        INSERT INTO restricted.intake_idempotency SELECT * FROM restricted.intake_idempotency WHERE report_id = first_report;
        RAISE EXCEPTION 'Duplicate operation accepted';
    EXCEPTION WHEN unique_violation THEN NULL;
    END;
    UPDATE private.reports SET triage_state = 'under_review' WHERE id = first_report;
    IF NOT EXISTS (SELECT FROM restricted.intake_idempotency WHERE report_id = first_report AND initial_triage_state = 'received')
        THEN RAISE EXCEPTION 'Replay changed'; END IF;
    BEGIN
        UPDATE private.reports SET receipt_id = 'changed' WHERE id = first_report;
        RAISE EXCEPTION 'Receipt changed';
    EXCEPTION WHEN check_violation THEN NULL;
    END;

    BEGIN
        UPDATE private.reports SET site_context = 'West side' WHERE id = second_report;
        RAISE EXCEPTION 'Original site overwritten';
    EXCEPTION WHEN check_violation THEN NULL;
    END;
    INSERT INTO private.follow_ups(report_id,kind,body) VALUES (second_report,'correction','West side'), (first_report,'confirmation','The railing is secure.');
    BEGIN
        INSERT INTO private.reports(receipt_id,source_channel,category,private_description,site_context)
        VALUES ('blank','local','defect','     ','East side');
        RAISE EXCEPTION 'Accepted blank description';
    EXCEPTION WHEN check_violation THEN NULL;
    END;
    -- C07, C09. Preserve link history and reject circular redirects.
    INSERT INTO core.actors(kind,subject_ref) VALUES ('staff','fixture-reviewer') RETURNING id INTO actor;
    INSERT INTO core.organizations(name,type) VALUES ('Example desk','test') RETURNING id INTO office;
    -- C23. The requester cannot approve a publisher grant.
    INSERT INTO core.actors(kind,subject_ref) VALUES ('staff','fixture-publisher') RETURNING id INTO publisher;
    INSERT INTO core.actors(kind,subject_ref) VALUES ('staff','fixture-approver') RETURNING id INTO approver;
    BEGIN
        INSERT INTO core.memberships(user_id,org_id,role,requested_by,granted_by,approved_at,expires_at,active)
        VALUES (publisher,office,'publisher',actor,actor,now(),now()+interval '1 day',true);
        RAISE EXCEPTION 'Publisher grant lacked a second reviewer';
    EXCEPTION WHEN check_violation THEN NULL;
    END;
    INSERT INTO core.memberships(user_id,org_id,role,requested_by,granted_by,approved_at,expires_at,active)
    VALUES (publisher,office,'publisher',actor,approver,now(),now()+interval '1 day',true);
    INSERT INTO core.policy_versions(category,configuration,approved_by,effective_at)
    VALUES ('fixture','{}',actor,now()) RETURNING id INTO policy;
    INSERT INTO core.cases(public_id,category) VALUES ('fixture-one','defect') RETURNING id INTO source_case;
    INSERT INTO core.cases(public_id,category) VALUES ('fixture-two','defect') RETURNING id INTO retained_case;
    INSERT INTO private.report_case_links(report_id,case_id,actor_id,reason) VALUES (first_report,source_case,actor,'fixture');
    BEGIN
        INSERT INTO private.report_case_links(report_id,case_id,actor_id,reason) VALUES (first_report,retained_case,actor,'fixture');
        RAISE EXCEPTION 'Two current links';
    EXCEPTION WHEN unique_violation THEN NULL;
    END;
    UPDATE private.report_case_links SET ended_at = now() WHERE report_id = first_report;
    INSERT INTO private.report_case_links(report_id,case_id,actor_id,reason) VALUES (first_report,retained_case,actor,'correction');
    UPDATE core.cases SET canonical_case_id = retained_case WHERE id = source_case;
    BEGIN
        UPDATE core.cases SET canonical_case_id = source_case WHERE id = retained_case;
        RAISE EXCEPTION 'Redirect cycle';
    EXCEPTION WHEN check_violation THEN NULL;
    END;
    INSERT INTO core.assignments(case_id,organization_id,routing_policy_id) VALUES (retained_case,office,policy);
    BEGIN
        INSERT INTO core.assignments(case_id,organization_id,routing_policy_id) VALUES (retained_case,office,policy);
        RAISE EXCEPTION 'Two current assignments';
    EXCEPTION WHEN unique_violation THEN NULL;
    END;

    -- C08, C10, C11. A dispatch needs proof and a decision belongs to one issue.
    BEGIN
        INSERT INTO private.deliveries(case_id,adapter,dedupe_key,recipient_org_id,routing_policy_id,approved_by,state,approved_referral)
        VALUES (retained_case,'local','fixture',office,policy,actor,'delivered',referral);
        RAISE EXCEPTION 'Delivery without proof';
    EXCEPTION WHEN check_violation THEN NULL;
    END;
    INSERT INTO private.deliveries(case_id,adapter,dedupe_key,recipient_org_id,routing_policy_id,approved_by,state,approved_referral)
    VALUES (retained_case,'local','fixture',office,policy,actor,'queued',referral);
    BEGIN
        UPDATE private.deliveries SET approved_referral = referral || '{"approved_site":"New site"}'::jsonb
            WHERE adapter='local';
        RAISE EXCEPTION 'The approved dispatch changed';
    EXCEPTION WHEN check_violation THEN NULL;
    END;
    BEGIN
        UPDATE private.deliveries SET state='delivered',receipt_ref='  ' WHERE adapter='local';
        RAISE EXCEPTION 'Blank proof accepted';
    EXCEPTION WHEN check_violation THEN NULL;
    END;
    INSERT INTO core.resolution_cycles(case_id,cycle_no) VALUES (retained_case,1) RETURNING id INTO cycle;
    BEGIN
        UPDATE core.cases SET current_cycle_id = cycle WHERE id = source_case;
        RAISE EXCEPTION 'Cross-case cycle';
    EXCEPTION WHEN foreign_key_violation THEN NULL;
    END;
    BEGIN
        UPDATE core.resolution_cycles SET disposition = 'no_defect_found', agency_response_at = now(),
            verification_state = 'confirmed' WHERE id = cycle;
        RAISE EXCEPTION 'Non-repair confirmed';
    EXCEPTION WHEN check_violation THEN NULL;
    END;

    UPDATE core.cases SET current_cycle_id = cycle WHERE id = retained_case;
    SET CONSTRAINTS ALL IMMEDIATE;
    BEGIN
        INSERT INTO core.cases(public_id,category,processing_state) VALUES ('orphan','defect','agency_closed');
        RAISE EXCEPTION 'Closed without a decision';
    EXCEPTION WHEN check_violation THEN NULL;
    END;
    BEGIN
        UPDATE core.resolution_cycles SET disposition='duplicate',agency_response_at=now() WHERE id = cycle;
        RAISE EXCEPTION 'Missing duplicate target';
    EXCEPTION WHEN check_violation THEN NULL;
    END;
    BEGIN
        UPDATE core.resolution_cycles SET disposition='fixed',verification_state='pending',agency_response_at=now() WHERE id = cycle;
        RAISE EXCEPTION 'Open case has a final disposition';
    EXCEPTION WHEN check_violation THEN NULL;
    END;
    SET CONSTRAINTS ALL DEFERRED;
    UPDATE core.resolution_cycles SET disposition='fixed',verification_state='pending',agency_response_at=now() WHERE id = cycle;
    UPDATE core.cases SET processing_state='agency_closed' WHERE id = retained_case;
    SET CONSTRAINTS ALL IMMEDIATE;
    SET CONSTRAINTS ALL DEFERRED;
    UPDATE core.resolution_cycles SET closed_at=now(), verification_state='disputed' WHERE id = cycle;
    INSERT INTO core.resolution_cycles(case_id,cycle_no) VALUES (retained_case,2) RETURNING id INTO cycle;
    UPDATE core.cases SET processing_state='in_progress',current_cycle_id=cycle WHERE id=retained_case;
    INSERT INTO core.resolution_cycles(case_id,cycle_no,disposition,agency_response_at,retained_case_id)
    VALUES (source_case,1,'duplicate',now(),retained_case) RETURNING id INTO cycle;
    UPDATE core.cases SET processing_state='agency_closed',current_cycle_id=cycle WHERE id=source_case;
    SET CONSTRAINTS ALL IMMEDIATE;
    BEGIN
        UPDATE core.cases SET canonical_case_id=NULL WHERE id=source_case;
        RAISE EXCEPTION 'Duplicate lost its retained case';
    EXCEPTION WHEN check_violation THEN NULL;
    END;

    -- C43. Record the office reply and the relay without changing the workflow.
    INSERT INTO core.case_events(case_id,sequence,type,actor_id,actor_org_id,source,occurred_at,
        previous_state,next_state,reason_code)
    VALUES (retained_case,1,'agency_reply',actor,office,'local',now() - interval '1 hour',
        'in_progress','in_progress','inspection') RETURNING id INTO reply_id;
    BEGIN
        INSERT INTO core.case_events(case_id,sequence,type,actor_id,actor_org_id,source,occurred_at,
            previous_state,next_state,reason_code,related_event_id)
        VALUES (retained_case,2,'response_relayed',actor,office,'local',now() - interval '2 hours',
            'in_progress','in_progress','relay',reply_id);
        RAISE EXCEPTION 'Relay preceded the reply';
    EXCEPTION WHEN check_violation THEN NULL;
    END;
    INSERT INTO core.case_events(case_id,sequence,type,actor_id,actor_org_id,source,occurred_at,
        previous_state,next_state,reason_code,related_event_id)
    VALUES (retained_case,2,'response_relayed',actor,office,'local',now(),
        'in_progress','in_progress','relay',reply_id);

    -- C15. Retain invalid upstream coordinates in the source snapshot only.
    INSERT INTO private.location_observations(case_id,point,observer_scope,source_type,review_state)
    VALUES (retained_case,'SRID=4326;POINT(120 12)','fixture','manual','pending');
    BEGIN
        INSERT INTO private.location_observations(case_id,point,observer_scope,source_type,review_state)
        VALUES (retained_case,'SRID=4326;POINT(120 95)','fixture','manual','pending');
        RAISE EXCEPTION 'Latitude out of range';
    EXCEPTION WHEN check_violation THEN NULL;
    END;

    -- C13, C40. Remove the published revision and refuse a stale rebuild.
    BEGIN
        INSERT INTO publication.public_cases(public_id,projection_version,approved_title,sanitized_summary,
            state_label,disposition,verification_label,published_at)
        VALUES ('fixture-two',1,'Bridge','Railing','agency_closed','fixed','confirmed',now());
        RAISE EXCEPTION 'Previous decision published after reopening';
    EXCEPTION WHEN check_violation THEN NULL;
    END;
    INSERT INTO publication.public_cases(public_id,projection_version,approved_title,sanitized_summary,
        state_label,verification_label,published_at)
    VALUES ('fixture-two',1,'Bridge','Railing','in_progress','not_applicable',now());
    BEGIN
        UPDATE publication.public_cases SET verification_label='confirmed' WHERE public_id='fixture-two';
        RAISE EXCEPTION 'Unverified work counted as a repair';
    EXCEPTION WHEN check_violation THEN NULL;
    END;
    BEGIN
        UPDATE publication.public_cases SET state_label='agency_closed' WHERE public_id='fixture-two';
        RAISE EXCEPTION 'Publication without a disposition';
    EXCEPTION WHEN check_violation THEN NULL;
    END;
    INSERT INTO publication.public_events(public_id,projection_version,sequence,type,recorded_at,summary)
    VALUES ('fixture-two',1,1,'review',now(),'Review started');
    INSERT INTO core.withdrawals(public_id,projection_version,reason_code,correction_instructions) VALUES ('fixture-two',1,'fixture','Remove old edition');
    IF EXISTS (SELECT FROM publication.public_cases WHERE public_id = 'fixture-two')
        THEN RAISE EXCEPTION 'Withdrawn case still visible'; END IF;
    IF EXISTS (SELECT FROM publication.public_events WHERE public_id = 'fixture-two')
        THEN RAISE EXCEPTION 'Stale timeline'; END IF;
    BEGIN
        INSERT INTO publication.public_cases(public_id,projection_version,approved_title,sanitized_summary,
            state_label,verification_label,published_at)
        VALUES ('fixture-two',1,'Bridge','Railing','in_progress','not_applicable',now());
        RAISE EXCEPTION 'Stale projection accepted';
    EXCEPTION WHEN check_violation THEN NULL;
    END;
END
$$;
ROLLBACK;
