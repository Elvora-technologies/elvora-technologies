-- Provision elvora_app LOGIN with a generated password out of band first.
-- Never put the login password in a migration or commit it to Git.
GRANT USAGE ON SCHEMA elvora TO elvora_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA elvora TO elvora_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA elvora TO elvora_app;
-- The backend enforces user-specific permissions. This role is server-only.
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['users','sessions','staff','enquiries','records','audit',
    'settings','account_policy','uploads','reset_tokens','assessments']
  LOOP
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='elvora'
      AND tablename=t AND policyname='backend_access') THEN
      EXECUTE format('CREATE POLICY backend_access ON elvora.%I TO elvora_app USING (true) WITH CHECK (true)', t);
    END IF;
  END LOOP;
END $$;
