-- Home Hub: manage who can sign in. Run in Supabase -> SQL Editor. Nothing here is stored in the repo's
-- history with real values: edit the quoted values below in the editor, run, and do not commit them.
--
-- Sign-ups are closed and nobody is approved automatically, so this is the ONLY way someone gets in.

-- 1) Create a person who can sign in (you, or later your wife). Change the three values, then run.
do $$
declare
  uid uuid := gen_random_uuid();
  v_email text := 'you@example.com';          -- <- your email
  v_pass  text := 'change-this-long-password'; -- <- choose a long password
  v_name  text := 'Your name';                 -- <- shown in the app
begin
  insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change)
  values ('00000000-0000-0000-0000-000000000000', uid, 'authenticated', 'authenticated',
    lower(v_email), crypt(v_pass, gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}', jsonb_build_object('name', v_name), now(), now(),
    '', '', '', '');
  insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (gen_random_uuid(), uid, uid::text,
    jsonb_build_object('sub', uid::text, 'email', lower(v_email), 'email_verified', true),
    'email', now(), now(), now());
  update public.profiles set approved = true where id = uid;   -- the explicit approval
end $$;

-- 2) See who exists and who is approved.
-- select p.name, u.email, p.approved from public.profiles p join auth.users u on u.id = p.id;

-- 3) Remove someone's access (this also deletes their profile). Example: the test account.
-- delete from auth.users where email = 'test@homehub.test';

-- 4) Revoke access without deleting the account.
-- update public.profiles set approved = false where id = (select id from auth.users where email = 'someone@example.com');
