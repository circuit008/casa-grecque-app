-- Applied to the existing Supabase project via SQL editor; do not reapply there.
-- Existing profile rows are not backfilled. Obtain approval before applying elsewhere.
BEGIN;

ALTER TABLE public.profiles
    ADD COLUMN address text;

CREATE OR REPLACE FUNCTION public.sync_profile_from_auth()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    INSERT INTO public.profiles (id, full_name, phone, address)
    VALUES (
        NEW.id,
        COALESCE(
            NULLIF(btrim(NEW.raw_user_meta_data ->> 'name'), ''),
            NULLIF(btrim(NEW.raw_user_meta_data ->> 'full_name'), ''),
            'Casa Guest'
        ),
        NULLIF(btrim(NEW.raw_user_meta_data ->> 'phone'), ''),
        NULLIF(btrim(NEW.raw_user_meta_data ->> 'address'), '')
    )
    ON CONFLICT (id) DO NOTHING;
    RETURN NEW;
END;
$$;

CREATE FUNCTION public.sync_profile_from_auth_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    old_name text := COALESCE(
        NULLIF(btrim(OLD.raw_user_meta_data ->> 'name'), ''),
        NULLIF(btrim(OLD.raw_user_meta_data ->> 'full_name'), '')
    );
    new_name text := COALESCE(
        NULLIF(btrim(NEW.raw_user_meta_data ->> 'name'), ''),
        NULLIF(btrim(NEW.raw_user_meta_data ->> 'full_name'), '')
    );
    old_phone text := NULLIF(btrim(OLD.raw_user_meta_data ->> 'phone'), '');
    new_phone text := NULLIF(btrim(NEW.raw_user_meta_data ->> 'phone'), '');
    old_address text := NULLIF(btrim(OLD.raw_user_meta_data ->> 'address'), '');
    new_address text := NULLIF(btrim(NEW.raw_user_meta_data ->> 'address'), '');
BEGIN
    IF old_name IS NOT DISTINCT FROM new_name
        AND old_phone IS NOT DISTINCT FROM new_phone
        AND old_address IS NOT DISTINCT FROM new_address THEN
        RETURN NEW;
    END IF;

    INSERT INTO public.profiles AS profile (id, full_name, phone, address)
    VALUES (NEW.id, COALESCE(new_name, 'Casa Guest'), new_phone, new_address)
    ON CONFLICT (id) DO UPDATE SET
        full_name = CASE
            WHEN old_name IS DISTINCT FROM new_name THEN COALESCE(new_name, 'Casa Guest')
            ELSE profile.full_name
        END,
        phone = CASE WHEN old_phone IS DISTINCT FROM new_phone THEN new_phone ELSE profile.phone END,
        address = CASE WHEN old_address IS DISTINCT FROM new_address THEN new_address ELSE profile.address END,
        updated_at = now();
    RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_metadata_updated
AFTER UPDATE OF raw_user_meta_data ON auth.users
FOR EACH ROW
WHEN (OLD.raw_user_meta_data IS DISTINCT FROM NEW.raw_user_meta_data)
EXECUTE FUNCTION public.sync_profile_from_auth_update();

COMMIT;
