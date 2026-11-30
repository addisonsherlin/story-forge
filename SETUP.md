# Putting Story Forge online

Story Forge runs on **Vercel** (hosting and the server code in `/api`), stores accounts in **Neon** (Postgres), uses **Claude** for the writing professor, and takes payment with **Stripe** (test mode).

## 1. Put the code on GitHub
Commit all the files, including the `api` folder and `package.json`, to the `main` branch of `story-forge`.

## 2. Create the Vercel project
1. Sign in at vercel.com with your GitHub account.
2. **Add New… → Project**, then import `story-forge`.
3. Framework preset: **Other**. Leave the build settings empty. Click **Deploy**.
   The homepage loads now. Logging in won't work until steps 3–5 are done.

## 3. Connect Neon (the database)
1. In your Vercel project, open the **Storage** tab, then **Create Database → Neon**, and follow the prompts.
2. Connect it to the project. This adds `DATABASE_URL` for you.
   The `users` table is created automatically the first time the app runs.

## 4. Add the secret keys
In Vercel go to **Settings → Environment Variables** and add:

| Name | Value |
|---|---|
| `SESSION_SECRET` | Any long random string, 40+ characters. Mash the keyboard. |
| `ANTHROPIC_API_KEY` | From console.anthropic.com → API Keys. The account needs a few dollars of credit. |
| `STRIPE_SECRET_KEY` | Stripe dashboard in **Test mode** → Developers → API keys → Secret key (`sk_test_…`) |
| `DEMO_EMAIL` | e.g. `demo@storyforge.app` |
| `DEMO_PASSWORD` | A password you'll give your professor |

Optional: `ANTHROPIC_MODEL` switches the Claude model (default `claude-haiku-5-5`).

## 5. Redeploy
New variables only apply to new deployments. Go to **Deployments → ⋯ → Redeploy**.

## 6. Test it
- Sign up, create a story, add a part, write a few lines, and click **Get feedback on this part**.
- On **Account**, click **Upgrade to Pro**. Pay with Stripe's test card `4242 4242 4242 4242`, any future date and any CVC. You come back as Pro.
- Log out, then log back in. Your stories are still there.
- Log in with the demo email and password. It's Pro automatically. The demo account is recreated with full access every time the app starts.

## If something breaks
Vercel → your project → **Logs** shows the real error. Common causes:
- **"DATABASE_URL is not set"**: step 3 isn't done, or you didn't redeploy.
- **"SESSION_SECRET must be set"**: add it, then redeploy.
- **"The professor couldn't be reached"**: check the Anthropic key and credit. If the logs mention the model, set `ANTHROPIC_MODEL` to a model your key can use.
- **Upgrade button errors**: check that `STRIPE_SECRET_KEY` is the test **secret** key, not the publishable one.
