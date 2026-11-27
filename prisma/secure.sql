-- Sécurité Supabase : le schéma "app" (commandes, clients, comptes admin) reste invisible
-- pour l'API publique de Supabase (clé publishable / rôles anon et authenticated).
-- Seul le serveur du site (Prisma, rôle postgres) y accède.
-- Relancé automatiquement par `npm run setup` et `npm run db:push`.

REVOKE ALL ON SCHEMA app FROM anon, authenticated, PUBLIC;
REVOKE ALL ON ALL TABLES IN SCHEMA app FROM anon, authenticated, PUBLIC;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA app FROM anon, authenticated, PUBLIC;
ALTER DEFAULT PRIVILEGES IN SCHEMA app REVOKE ALL ON TABLES FROM anon, authenticated, PUBLIC;

DO $$
DECLARE t record;
BEGIN
  FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'app' LOOP
    EXECUTE format('ALTER TABLE app.%I ENABLE ROW LEVEL SECURITY', t.tablename);
  END LOOP;
END $$;
