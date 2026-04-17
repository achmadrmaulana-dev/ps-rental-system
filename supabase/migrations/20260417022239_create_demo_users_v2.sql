
/*
  # Create Demo User Accounts v2
  Uses DO block with existence checks instead of ON CONFLICT
*/
DO $$
DECLARE
  admin_id uuid;
  owner_id uuid;
  kasir_id uuid;
  staff_id uuid;
BEGIN
  -- Admin
  SELECT id INTO admin_id FROM auth.users WHERE email = 'admin@psrental.com';
  IF admin_id IS NULL THEN
    admin_id := gen_random_uuid();
    INSERT INTO auth.users (id, instance_id, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, email_change, email_change_token_new, recovery_token)
    VALUES (admin_id, '00000000-0000-0000-0000-000000000000', 'admin@psrental.com', crypt('password123', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Administrator","role":"admin"}', now(), now(), '', '', '', '');
    INSERT INTO auth.identities (id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at)
    VALUES (gen_random_uuid(), admin_id, 'admin@psrental.com', 'email', jsonb_build_object('sub', admin_id::text, 'email', 'admin@psrental.com'), now(), now(), now());
  END IF;
  INSERT INTO profiles (id, full_name, role) VALUES (admin_id, 'Administrator', 'admin') ON CONFLICT (id) DO UPDATE SET full_name = 'Administrator', role = 'admin';

  -- Owner
  SELECT id INTO owner_id FROM auth.users WHERE email = 'owner@psrental.com';
  IF owner_id IS NULL THEN
    owner_id := gen_random_uuid();
    INSERT INTO auth.users (id, instance_id, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, email_change, email_change_token_new, recovery_token)
    VALUES (owner_id, '00000000-0000-0000-0000-000000000000', 'owner@psrental.com', crypt('password123', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Owner Toko","role":"owner"}', now(), now(), '', '', '', '');
    INSERT INTO auth.identities (id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at)
    VALUES (gen_random_uuid(), owner_id, 'owner@psrental.com', 'email', jsonb_build_object('sub', owner_id::text, 'email', 'owner@psrental.com'), now(), now(), now());
  END IF;
  INSERT INTO profiles (id, full_name, role) VALUES (owner_id, 'Owner Toko', 'owner') ON CONFLICT (id) DO UPDATE SET full_name = 'Owner Toko', role = 'owner';

  -- Kasir
  SELECT id INTO kasir_id FROM auth.users WHERE email = 'kasir@psrental.com';
  IF kasir_id IS NULL THEN
    kasir_id := gen_random_uuid();
    INSERT INTO auth.users (id, instance_id, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, email_change, email_change_token_new, recovery_token)
    VALUES (kasir_id, '00000000-0000-0000-0000-000000000000', 'kasir@psrental.com', crypt('password123', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Kasir Utama","role":"kasir"}', now(), now(), '', '', '', '');
    INSERT INTO auth.identities (id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at)
    VALUES (gen_random_uuid(), kasir_id, 'kasir@psrental.com', 'email', jsonb_build_object('sub', kasir_id::text, 'email', 'kasir@psrental.com'), now(), now(), now());
  END IF;
  INSERT INTO profiles (id, full_name, role) VALUES (kasir_id, 'Kasir Utama', 'kasir') ON CONFLICT (id) DO UPDATE SET full_name = 'Kasir Utama', role = 'kasir';

  -- Staff
  SELECT id INTO staff_id FROM auth.users WHERE email = 'staff@psrental.com';
  IF staff_id IS NULL THEN
    staff_id := gen_random_uuid();
    INSERT INTO auth.users (id, instance_id, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, email_change, email_change_token_new, recovery_token)
    VALUES (staff_id, '00000000-0000-0000-0000-000000000000', 'staff@psrental.com', crypt('password123', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Staff Operator","role":"staff"}', now(), now(), '', '', '', '');
    INSERT INTO auth.identities (id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at)
    VALUES (gen_random_uuid(), staff_id, 'staff@psrental.com', 'email', jsonb_build_object('sub', staff_id::text, 'email', 'staff@psrental.com'), now(), now(), now());
  END IF;
  INSERT INTO profiles (id, full_name, role) VALUES (staff_id, 'Staff Operator', 'staff') ON CONFLICT (id) DO UPDATE SET full_name = 'Staff Operator', role = 'staff';
END $$;
