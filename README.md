# Findly AI (core build)
Run `npm install && npm test && npm start`, open http://localhost:8080.
Set GEMINI_API_KEY and GEMINI_MODEL (a current model from Google AI Studio). Without them it uses fallback matching.

Demo: as asha answer "blue keychain" and "star sticker"; as admin approve; confirm as asha and ravi.

Deploy: `gcloud run deploy findly-ai --source . --region asia-south1 --allow-unauthenticated --max-instances 1 --set-env-vars GEMINI_MODEL=MODEL --set-secrets GEMINI_API_KEY=gemini-key:latest`
(create the gemini-key secret and grant the service account access first).

Limits: demo users (anyone can pick admin), data resets on restart. Do not enter real personal data.
