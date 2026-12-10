# Findly AI (core build)
Run `npm install && npm test && npm start`, open http://localhost:8080.
Set GEMINI_API_KEY and GEMINI_MODEL (a current model from Google AI Studio). Without them it uses fallback matching.

Demo: as asha answer "blue keychain" and "star sticker"; as admin approve; confirm as asha and ravi.

## Deploy (Vercel)
Import the GitHub repo at vercel.com/new. Env vars: GEMINI_API_KEY, GEMINI_MODEL, FIREBASE_SERVICE_ACCOUNT (the whole key JSON; never commit it).

Limits: demo users (anyone can pick admin), simultaneous edits can overwrite each other. Do not enter real personal data.
