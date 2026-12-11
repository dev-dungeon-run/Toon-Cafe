-- Roles: owner (super admin), admin, editor, user.
-- What each role may do is defined in code: backend/src/security/permissions.js
INSERT INTO roles (name)
VALUES ('owner'), ('editor')
ON CONFLICT (name) DO NOTHING;

-- Every installation needs an owner: promote the earliest active admin if none exists.
UPDATE users
SET role_id = (SELECT id FROM roles WHERE name = 'owner'),
    session_version = session_version + 1,
    updated_at = NOW()
WHERE id = (
    SELECT users.id
    FROM users
    JOIN roles ON roles.id = users.role_id
    WHERE roles.name = 'admin' AND users.is_active = TRUE
    ORDER BY users.created_at
    LIMIT 1
  )
  AND NOT EXISTS (
    SELECT 1 FROM users JOIN roles ON roles.id = users.role_id WHERE roles.name = 'owner'
  );

-- Audit log: readable labels (kept even if the account or record is deleted later),
-- text ids so settings and other non-UUID records can be logged, and search indexes.
ALTER TABLE admin_audit_log ALTER COLUMN entity_id TYPE TEXT USING entity_id::text;
ALTER TABLE admin_audit_log ADD COLUMN actor_label VARCHAR(120);
ALTER TABLE admin_audit_log ADD COLUMN entity_label VARCHAR(200);

UPDATE admin_audit_log
SET actor_label = users.display_name
FROM users
WHERE users.id = admin_audit_log.actor_id;

CREATE INDEX admin_audit_log_action_idx ON admin_audit_log (action);
CREATE INDEX admin_audit_log_entity_idx ON admin_audit_log (entity_type, entity_id);
CREATE INDEX admin_audit_log_actor_idx ON admin_audit_log (actor_id);

-- The audit log is append-only: rows cannot be edited, deleted or truncated.
-- The one allowed change is the database itself clearing actor_id when that
-- person's account is deleted (ON DELETE SET NULL); actor_label keeps their name.
CREATE FUNCTION protect_admin_audit_log() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP IN ('DELETE', 'TRUNCATE') THEN
    RAISE EXCEPTION 'The admin audit log cannot be deleted.' USING ERRCODE = 'insufficient_privilege';
  END IF;

  IF NEW.actor_id IS NULL AND OLD.actor_id IS NOT NULL
     AND NEW.id = OLD.id
     AND NEW.action = OLD.action
     AND NEW.entity_type = OLD.entity_type
     AND NEW.entity_id IS NOT DISTINCT FROM OLD.entity_id
     AND NEW.details = OLD.details
     AND NEW.created_at = OLD.created_at
     AND NEW.actor_label IS NOT DISTINCT FROM OLD.actor_label
     AND NEW.entity_label IS NOT DISTINCT FROM OLD.entity_label THEN
    RETURN NEW;
  END IF;

  RAISE EXCEPTION 'The admin audit log cannot be modified.' USING ERRCODE = 'insufficient_privilege';
END;
$$;

CREATE TRIGGER admin_audit_log_no_row_changes
BEFORE UPDATE OR DELETE ON admin_audit_log
FOR EACH ROW EXECUTE FUNCTION protect_admin_audit_log();

CREATE TRIGGER admin_audit_log_no_truncate
BEFORE TRUNCATE ON admin_audit_log
FOR EACH STATEMENT EXECUTE FUNCTION protect_admin_audit_log();
