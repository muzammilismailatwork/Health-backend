# HealthMate Backend (scaffold)

Steps to run:

1. Copy `.env.example` to `.env` and fill values (MONGO_URI, JWT_SECRET, CLOUDINARY_*, OPENAI_API_KEY).
2. `cd backend`
3. `npm install`
4. `npm run dev` (or `npm start`)

Notes:
- Gemini/OpenAI integration is a placeholder in `utils/gemini.js`. Read official docs to choose Vertex AI or OpenAI compatibility layer and update that file accordingly.