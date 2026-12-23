'use server';

export interface AiSecurityAdvisorInput {
  toolOutput: string;
  toolName: string;
  systemDescription?: string;
  apiKey?: string;
}

export interface AiSecurityAdvisorOutput {
  analysis: string;
  recommendations: string;
  chainOfThought: string;
}

const GEMINI_MODEL = 'gemini-3.8-flash';

export async function aiSecurityAdvisor(
  input: AiSecurityAdvisorInput
): Promise<AiSecurityAdvisorOutput> {
  const apiKey =
    (input.apiKey || '').trim() ||
    process.env.GOOGLE_GENAI_API_KEY ||
    process.env.GEMINI_API_KEY ||
    '';

  if (!apiKey) {
    throw new Error(
      'Missing Gemini API key. Enter your free API key from Google AI Studio in the field above.'
    );
  }

  const prompt = [
    'You are an AI Security Advisor skilled in analyzing cybersecurity tool outputs and recommending concrete next steps.',
    `Tool Name: ${input.toolName}`,
    `Tool Output:\n${input.toolOutput}`,
    input.systemDescription?.trim()
      ? `System Description: ${input.systemDescription.trim()}`
      : 'System Description: Not provided',
    'Return a concise JSON object with three string fields: "analysis", "recommendations", and "chainOfThought". Do not include markdown code fences.',
  ].join('\n\n');

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey,
    },
    body: JSON.stringify({
      contents: [
        {
          role: 'user',
          parts: [{ text: prompt }],
        },
      ],
      generationConfig: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: 'OBJECT',
          properties: {
            analysis: {
              type: 'STRING',
              description: 'Analysis of the cybersecurity tool output.',
            },
            recommendations: {
              type: 'STRING',
              description: 'Recommended next steps based on the analysis.',
            },
            chainOfThought: {
              type: 'STRING',
              description: 'Step-by-step reasoning used to arrive at the recommendations.',
            },
          },
          required: ['analysis', 'recommendations', 'chainOfThought'],
        },
      },
    }),
  });

  if (!response.ok) {
    let message = `Gemini API error (${response.status})`;
    try {
      const errJson = await response.json();
      if (errJson?.error?.message) {
        message = errJson.error.message;
      }
    } catch {
      // keep default message
    }
    throw new Error(message);
  }

  const json = await response.json();
  const rawText: string =
    json?.candidates?.[0]?.content?.parts?.[0]?.text || '';

  if (!rawText) {
    throw new Error('Gemini returned an empty response.');
  }

  const parsed = JSON.parse(rawText);
  return {
    analysis: String(parsed.analysis || ''),
    recommendations: String(parsed.recommendations || ''),
    chainOfThought: String(parsed.chainOfThought || ''),
  };
}
