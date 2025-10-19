/**
 * Placeholder helper to send a file URL to Gemini / LLM for analysis.
 * Notes:
 * - This function demonstrates how you'd call Gemini (Vertex AI) or OpenAI-compatible SDK to analyze a PDF/image.
 * - You must provide your API key in OPENAI_API_KEY (or GOOGLE_APPLICATION_CREDENTIALS / Vertex config).
 * - Replace the implementation below with the SDK you prefer (Google GenAI SDK / Vertex AI REST calls / OpenAI compatibility layer).
 */

const axios = require('axios');

async function sendToGemini(fileUrl, opts = {}) {
  // Minimal example using OpenAI-compatible endpoint (this is a placeholder).
  // Many teams call Vertex AI (Google) directly to use Gemini models for multimodal PDF processing.
  // For production, follow the official docs: https://cloud.google.com/vertex-ai and https://ai.google.dev/gemini-api
  try{
    const apiKey = process.env.OPENAI_API_KEY;
    if(!apiKey) return { note: 'No OPENAI_API_KEY configured. Summary not generated.' };

    // Example: POST to your chosen AI backend. Below is a pseudo-call.
    const resp = await axios.post('https://api.openai.com/v1/responses', {
      model: process.env.OPENAI_MODEL || 'gpt-4o',
      input: [
        {role: 'user', content: `Please summarize this medical report in English + Roman Urdu and suggest 3 doctor questions. File: ${fileUrl}`} 
      ]
    }, {
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      }
    });

    // return response body directly (adjust per API)
    return resp.data;
  }catch(e){
    console.error('Gemini call error', e.message);
    return { error: 'AI call failed', detail: e.message };
  }
}

module.exports = { sendToGemini };
