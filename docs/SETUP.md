# Hosting

## Settings (environment variables)

| Name | What it is |
| --- | --- |
| `DATABASE_URL` | Postgres connection string. On serverless hosting use a transaction pooler. |
| `APP_URL` | Public address, such as `https://cms.example.com`. Used in emails. |
| `APP_SECRET` | Random text of 24 characters or more. Signs links and protects the scheduler. |
| `SETUP_CODE` | One-time code for creating the first account at `/setup?code=...`. |
| `RESEND_API_KEY` | From resend.com. Sending stays off without it. |
| `EMAIL_FROM` | Sender, such as `Your Company <hello@example.com>`. The domain must be verified in Resend. |

Redeploy after changing a setting.

## Database

Run `npm run db:migrate` with `DATABASE_URL` set, or run the files in `drizzle/` in order. All tables live in the schema `cms`.

## Scheduler

Newsletters and follow-ups go out when something calls the scheduler address every minute:

```
POST /api/cron
Authorization: Bearer <APP_SECRET>
```

With Supabase, the extensions `pg_cron` and `pg_net` can do this. Keep the secret in Vault:

```sql
select vault.create_secret('<APP_SECRET>', 'cms_app_secret');
select cron.schedule('cms-tick', '* * * * *', $$
  select net.http_post(
    url := 'https://cms.example.com/api/cron',
    headers := jsonb_build_object('Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'cms_app_secret'))
  );
$$);
```
