# Phase 22B — Conversational EVO (review only)

Phase 22B extends the existing reception kiosk with a conversation tab, free-text questions, bilingual replies, example questions, conversation memory, a new-chat control and explicit, allowlisted destination buttons. Guided topics remain available. Returning to EVO retains the conversation in memory; reload or New chat clears it. No additional GLB, voice, lead capture, database migrations, CRM, booking or contact-form changes.

## Review without an API key

Open the Phase 22B Vercel **Preview** and enter the 3D office. Select Meet EVO from the welcome dialog or office dock. The Conversation tab should display **Practice mode — sample replies, not connected to AI**. Type a question and press Send. Practice mode uses deterministic, local English and Spanish example responses; it is not a model. It never calls OpenAI. Select Guided topics to use the original preset menu.

Suggested review questions:
- I own a painting company. How can NeoEvo help?
- What are your service packages?
- How can automation help my business?
- Tengo un negocio de pintura. ¿Cómo me pueden ayudar?
- Book a consultation.

Select a destination button to move to a monitor, portfolio, shelf or phone; **Back to EVO** returns to the existing chat. No camera movement happens merely because a response recommends a destination. Verify a narrow screen uses the readable compact dialogue; the 3D office remains in the background. Click New chat to clear text. No customer data, booking, email or telephone action should occur from chat. The booking form, contact form and phone still require the visitor's own actions.

For local design review, run `npm run dev` and navigate to the localhost office. Localhost uses practice mode. `node --test tests/*.test.mjs` runs the mocked-provider and existing office tests; no API key or paid calls are needed.

## Activate actual AI on the private preview (Juan's action)

1. Sign in to https://platform.openai.com/ and create an API project named **NeoEvo EVO Preview**. API billing is separate from ChatGPT. If needed, fund the organization at https://platform.openai.com/settings/organization/billing/overview with only the amount you choose. Disable auto-reload for initial testing if you don't want automatic purchases.
2. In the project's Limits, allow the default model `gpt-6-luna` (if available for the account), configure low model rate limits, and choose a small enforced spend limit for the project or dedicated key. Enforcement may lag, so do not assume an exact instant cap. See https://help.openai.com/en/articles/9186755-managing-projects-in-the-api-platform.
3. Create a dedicated, project-scoped secret key at https://platform.openai.com/api-keys (restricted to the needed Responses API write permission if available). Do not paste the key into chat, commit it, or use any `VITE_` variable.
4. In the existing Vercel project, open **Settings → Environment Variables**:
   - `OPENAI_API_KEY`: set the secret value; choose **Secret**; **Preview only**, specific Git branch `feature/phase22b-evo-ai`.
   - `EVO_AI_ENABLED`: set `true`; choose **Config**; **Preview only**, same branch.
   - Optional `EVO_OPENAI_MODEL`: defaults to `gpt-6-luna`. Do not set a model unless it supports structured Responses API replies and reasoning effort none; same branch scope.
   - Ensure Vercel system environment variables are available (`VERCEL_ENV` and `VERCEL_GIT_COMMIT_REF`). Keep the review deployment's existing Vercel Authentication / Deployment Protection enabled. Never add the key to Production or turn off preview protection for this feature.
5. Redeploy **only the Phase 22B preview**, not main, and reload the preview in your browser. Open EVO. The status should now say **AI assistant · powered by OpenAI**. Ask a new, non-private question. A successful response should appear with up to two fixed navigation choices. The status endpoint `GET /api/evo-chat` returns only the mode; it does not test provider credentials or reveal keys.
6. If activation fails, confirm the preview branch and scope, project model access, credits and secret permissions. Never share the value of the secret. Do not retry blindly if the provider rejects the request. To disable live usage, set `EVO_AI_ENABLED=false` and redeploy the preview (or revoke the dedicated key).

## Implementation and protective boundaries

- `api/evo-chat.js` is a Vercel Node.js server function; `server/evoChat.js` performs the request to the OpenAI Responses API with the server-only key, a bounded context, strict structured output and `store:false`. Only public NeoEvo knowledge is sent as instruction context, no access to private records. Provider-side abuse-monitoring or other retention rules can still apply: https://developers.openai.com/api/docs/guides/your-data.
- The API allows live requests **only** with Vercel Preview environment, exact review branch, explicit enable flag and key. Production always fails closed, even if accidentally merged with a key.
- The browser sends only the messages needed for the explicit question, with at most four earlier pairs; each user message is capped at 400 characters and model text at 900. No automatic sends, no background requests to OpenAI, no tool calls. Chat text is not included in analytics, localStorage, database or application logs. UI warns not to enter private data; common emails, phone numbers and pasted key patterns are rejected, but detection is not comprehensive. Existing booking/contact apps have their own behavior.
- Same-origin JSON POST, bounded request body, a timeout, ~360 output tokens, output validation and finite, typed destination codes constrain the API. The model cannot execute navigation, links, bookings, messages or other side effects. No raw provider errors are returned. The practice mode is visibly labeled and never masquerades as real AI.
- Preview process-local quotas (6 requests/minute and 30/hour per IP, 100/hour per warm runtime, bounded client map keyed by an ephemeral hash) provide additional defense, not a globally enforced budget. Vercel preview protection and OpenAI project/key limits are mandatory before activating review. Production requires durable distributed rate limiting / abuse protection, privacy policy review, spend monitoring, and a separate approved deployment gate. Keep it off until that work is verified.
- Live provider verification requires a funded OpenAI account and a correctly configured preview secret. The automated tests inject a fake provider; they do not claim live API connection. The preview without a key is intentionally limited to practice responses.
