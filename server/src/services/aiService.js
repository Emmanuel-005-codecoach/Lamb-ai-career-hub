/**
 * Server-side AI service supporting Google Gemini and OpenAI REST APIs.
 * API keys are read strictly from environment variables on the server.
 */

export function getAiConfiguration() {
  const preferred = (process.env.AI_PROVIDER || 'gemini').toLowerCase();
  const hasGemini = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim());
  const hasOpenAi = Boolean(process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY.trim());

  if (preferred === 'openai' && hasOpenAi) {
    return {
      configured: true,
      provider: 'openai',
      model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
    };
  }
  if (hasGemini) {
    return {
      configured: true,
      provider: 'gemini',
      model: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
    };
  }
  if (hasOpenAi) {
    return {
      configured: true,
      provider: 'openai',
      model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
    };
  }

  return {
    configured: false,
    provider: preferred,
    model: null,
    message:
      'No AI API key is configured on the server. Add GEMINI_API_KEY or OPENAI_API_KEY to server/.env and restart the backend.',
  };
}

function createServiceError(message, statusCode, code) {
  const err = new Error(message);
  err.statusCode = statusCode;
  if (code) err.code = code;
  return err;
}

function parseJsonResponse(rawText) {
  const cleaned = String(rawText || '')
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/, '')
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    throw createServiceError(
      'AI provider returned an unexpected response format. Please try again.',
      502,
      'AI_PARSE_ERROR'
    );
  }
}

/**
 * Sends a structured JSON-returning prompt to the configured AI provider.
 */
export async function generateStructuredAiJson({
  systemPrompt,
  userPrompt,
  fetchImpl = globalThis.fetch,
}) {
  const config = getAiConfiguration();
  if (!config.configured) {
    throw createServiceError(config.message, 503, 'AI_NOT_CONFIGURED');
  }

  if (config.provider === 'gemini') {
    const apiKey = process.env.GEMINI_API_KEY.trim();
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      config.model
    )}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const response = await fetchImpl(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.4,
        },
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw createServiceError(
        `Gemini API request failed (${response.status}): ${errorText.slice(0, 200)}`,
        502,
        'AI_UPSTREAM_ERROR'
      );
    }

    const data = await response.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) {
      throw createServiceError('Gemini API returned an empty response.', 502, 'AI_EMPTY_RESPONSE');
    }
    return parseJsonResponse(text);
  }

  // OpenAI provider
  const apiKey = process.env.OPENAI_API_KEY.trim();
  const response = await fetchImpl('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: config.model,
      response_format: { type: 'json_object' },
      temperature: 0.4,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw createServiceError(
      `OpenAI API request failed (${response.status}): ${errorText.slice(0, 200)}`,
      502,
      'AI_UPSTREAM_ERROR'
    );
  }

  const data = await response.json();
  const text = data?.choices?.[0]?.message?.content;
  if (!text) {
    throw createServiceError('OpenAI API returned an empty response.', 502, 'AI_EMPTY_RESPONSE');
  }
  return parseJsonResponse(text);
}
