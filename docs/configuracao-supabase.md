# Configuração Supabase

1. Crie o projeto em https://supabase.com → copie `URL` + `anon key` + `service_role` (só servidor).
2. `cp .env.example .env.local` e preencha `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`.
3. No SQL Editor, execute `supabase/migrations/0001_init.sql` (cria tabelas + RLS + triggers).
4. **Auth**: Authentication → Providers → ative Email; crie o primeiro usuário; insira `companies` + `profiles` (role `admin`) vinculados ao `user_id`:
   ```sql
   insert into companies (name) values ('Transportadora Modelo') returning id;
   insert into profiles (user_id, company_id, full_name, role) values ('<uid>', '<company_id>', 'Admin', 'admin');
   ```
5. **Storage**: crie bucket privado `fleet-docs`; pastas `fleet-docs/{company_id}/...`; política: leitura/escrita apenas se `auth.uid()` pertence à empresa (exemplo customizável por prefixo de objeto).
6. Teste: `npm run dev` → login demo local continua; chamadas via `getBrowserClient()` passam a persistir no Supabase quando configurado. Sem variáveis, o app segue 100% funcional em modo local (badge "local").
