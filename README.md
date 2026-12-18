# Tasty Restaurant (demo)
Unahitaji Node.js LTS, Supabase CLI, akaunti za Supabase, Twilio na Vercel.

## 1. Database na functions
    supabase login
    supabase init
    supabase link --project-ref PROJECT_REF
    supabase db push
Kisha bandika `supabase/seed.sql` kwenye SQL Editor ya Supabase na u-Run.

    supabase secrets set TWILIO_ACCOUNT_SID=xxx TWILIO_AUTH_TOKEN=xxx TWILIO_WHATSAPP_NUMBER=whatsapp:+14155238886 APP_BASE_URL=https://YOUR_APP.vercel.app
    supabase functions deploy create-order --no-verify-jwt
    supabase functions deploy whatsapp-webhook --no-verify-jwt
(SUPABASE_URL na SERVICE_ROLE_KEY huwekwa na Supabase yenyewe. APP_BASE_URL isiwe na / mwishoni. Thibitisha namba ya Sandbox kwenye Twilio Console.)

## 2. Website
Nakili `.env.example` kuwa `.env`, jaza URL na anon key.

    npm install
    npm run dev
Vercel: import repo, weka variables mbili hizo, deploy.

## 3. Twilio
Messaging > Try WhatsApp > Sandbox settings. "When a message comes in" (POST):
`https://PROJECT_REF.supabase.co/functions/v1/whatsapp-webhook`
Tuma ujumbe wa `join ...` kutoka simu yako, kisha `Hi`.

## 4. Admin
Supabase > Authentication > Users > Add user. Kisha kwenye SQL Editor:

    insert into admins select id from auth.users where email='YOUR_EMAIL';

Fungua `/#admin`. Ufuatiliaji wa order: `/#track`.
(Kama ulishaweka database ya awali, endesha `supabase db push` tena.)

## Bado hazijajengwa
docs/, picha halisi, mgawanyo wa folders/components wa specification, kuhariri bei na maelezo kwenye admin, rate limiting ya tracking, tests.
