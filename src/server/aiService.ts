import { GoogleGenAI, Type } from '@google/genai';

const MODEL_NAME = 'gemini-4-hydrogen';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    const err = new Error('GEMINI_API_KEY is not configured on the server.');
    (err as Error & { code?: string }).code = 'AI_PROVIDER_NOT_CONFIGURED';
    throw err;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function withBackoff<T>(fn: () => Promise<T>, maxAttempts = 2): Promise<T> {
  let lastError: unknown;
  for (let i = 0; i < maxAttempts; i++) {
    try {
      return await fn();
    } catch (err: unknown) {
      lastError = err;
      const status = (err as { status?: number })?.status;
      if (status && status < 500 && status !== 429) throw err;
      if (i < maxAttempts - 1) {
        await new Promise((r) => setTimeout(r, 600 * (i + 1)));
      }
    }
  }
  throw lastError;
}

export async function generateStructuredJson<T>(opts: {
  systemInstruction: string;
  prompt: string;
  schema: Record<string, unknown>;
  imagePart?: { data: string; mimeType: string };
}): Promise<T> {
  const ai = getAiClient();
  const parts: Array<{ text: string } | { inlineData: { data: string; mimeType: string } }> = [];
  if (opts.imagePart) {
    parts.push({ inlineData: opts.imagePart });
  }
  parts.push({ text: opts.prompt });

  const response = await withBackoff(() =>
    ai.models.generateContent({
      model: MODEL_NAME,
      contents: { parts },
      config: {
        systemInstruction: opts.systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: opts.schema,
      },
    })
  );

  const raw = (response.text ?? '').trim();
  if (!raw) {
    throw new Error('Empty response received from Gemini AI.');
  }
  return JSON.parse(raw) as T;
}

export async function generateTextResponse(opts: {
  systemInstruction: string;
  prompt: string;
  imagePart?: { data: string; mimeType: string };
}): Promise<string> {
  const ai = getAiClient();
  const parts: Array<{ text: string } | { inlineData: { data: string; mimeType: string } }> = [];
  if (opts.imagePart) {
    parts.push({ inlineData: opts.imagePart });
  }
  parts.push({ text: opts.prompt });

  const response = await withBackoff(() =>
    ai.models.generateContent({
      model: MODEL_NAME,
      contents: { parts },
      config: {
        systemInstruction: opts.systemInstruction,
      },
    })
  );

  const text = (response.text ?? '').trim();
  if (!text) {
    throw new Error('Empty text response received from Gemini AI.');
  }
  return text;
}

export const AI_SCHEMAS = {
  collection: {
    type: Type.OBJECT,
    properties: {
      name: { type: Type.STRING },
      creativeConcept: { type: Type.STRING },
      fashionStory: { type: Type.STRING },
      moodBoardNotes: { type: Type.STRING },
      styleDirection: { type: Type.STRING },
      colorPalette: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            hex: { type: Type.STRING },
            name: { type: Type.STRING },
            role: { type: Type.STRING },
          },
          required: ['hex', 'name', 'role'],
        },
      },
      fabricRecommendations: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
      },
      itemsSummary: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING },
            type: { type: Type.STRING },
            fabric: { type: Type.STRING },
            description: { type: Type.STRING },
            keyColor: { type: Type.STRING },
          },
          required: ['name', 'type', 'fabric', 'description', 'keyColor'],
        },
      },
    },
    required: [
      'name',
      'creativeConcept',
      'fashionStory',
      'moodBoardNotes',
      'styleDirection',
      'colorPalette',
      'fabricRecommendations',
      'itemsSummary',
    ],
  },
  garment: {
    type: Type.OBJECT,
    properties: {
      title: { type: Type.STRING },
      suggestedFabric: { type: Type.STRING },
      constructionNotes: { type: Type.STRING },
      designDescription: { type: Type.STRING },
      primaryHex: { type: Type.STRING },
      secondaryHex: { type: Type.STRING },
      accentHex: { type: Type.STRING },
      stitchingDetails: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
      },
    },
    required: [
      'title',
      'suggestedFabric',
      'constructionNotes',
      'designDescription',
      'primaryHex',
      'secondaryHex',
      'accentHex',
      'stitchingDetails',
    ],
  },
  pattern: {
    type: Type.OBJECT,
    properties: {
      patternPieces: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING },
            cutCount: { type: Type.STRING },
            widthCm: { type: Type.NUMBER },
            heightCm: { type: Type.NUMBER },
            grainline: { type: Type.STRING },
            notes: { type: Type.STRING },
          },
          required: ['name', 'cutCount', 'widthCm', 'heightCm', 'grainline', 'notes'],
        },
      },
      bomItems: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            item: { type: Type.STRING },
            specification: { type: Type.STRING },
            quantity: { type: Type.STRING },
          },
          required: ['item', 'specification', 'quantity'],
        },
      },
      stitchingSteps: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
      },
      gradingSummary: { type: Type.STRING },
      estimatedConsumptionM: { type: Type.NUMBER },
    },
    required: ['patternPieces', 'bomItems', 'stitchingSteps', 'gradingSummary', 'estimatedConsumptionM'],
  },
  textile: {
    type: Type.OBJECT,
    properties: {
      title: { type: Type.STRING },
      fabricSummary: { type: Type.STRING },
      recommendedColors: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
      },
      careAdvice: { type: Type.STRING },
      sustainabilityConsiderations: { type: Type.STRING },
    },
    required: ['title', 'fabricSummary', 'recommendedColors', 'careAdvice', 'sustainabilityConsiderations'],
  },
  colorPalette: {
    type: Type.OBJECT,
    properties: {
      name: { type: Type.STRING },
      harmonyType: { type: Type.STRING },
      swatches: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            hex: { type: Type.STRING },
            name: { type: Type.STRING },
            role: { type: Type.STRING },
            pantoneRef: { type: Type.STRING },
          },
          required: ['hex', 'name', 'role'],
        },
      },
      applicationNotes: { type: Type.STRING },
    },
    required: ['name', 'harmonyType', 'swatches', 'applicationNotes'],
  },
  lookbook: {
    type: Type.OBJECT,
    properties: {
      title: { type: Type.STRING },
      subtitle: { type: Type.STRING },
      pages: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            pageNumber: { type: Type.INTEGER },
            layout: { type: Type.STRING },
            heading: { type: Type.STRING },
            caption: { type: Type.STRING },
            accentHex: { type: Type.STRING },
          },
          required: ['pageNumber', 'layout', 'heading', 'caption', 'accentHex'],
        },
      },
    },
    required: ['title', 'subtitle', 'pages'],
  },
  brandKit: {
    type: Type.OBJECT,
    properties: {
      brandName: { type: Type.STRING },
      tagline: { type: Type.STRING },
      story: { type: Type.STRING },
      typography: { type: Type.STRING },
      colors: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
      },
      packagingNotes: { type: Type.STRING },
    },
    required: ['brandName', 'tagline', 'story', 'typography', 'colors', 'packagingNotes'],
  },
  trend: {
    type: Type.OBJECT,
    properties: {
      summary: { type: Type.STRING },
      uncertaintyNotice: { type: Type.STRING },
      signals: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            theme: { type: Type.STRING },
            confidence: { type: Type.STRING },
            rationale: { type: Type.STRING },
            suggestedProducts: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: ['theme', 'confidence', 'rationale', 'suggestedProducts'],
        },
      },
      recommendedColors: { type: Type.ARRAY, items: { type: Type.STRING } },
    },
    required: ['summary', 'uncertaintyNotice', 'signals', 'recommendedColors'],
  },
  production: {
    type: Type.OBJECT,
    properties: {
      unitCostEstimate: { type: Type.NUMBER },
      timelineWeeks: { type: Type.INTEGER },
      bomRows: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            item: { type: Type.STRING },
            specification: { type: Type.STRING },
            quantity: { type: Type.STRING },
            estimatedUnitCostUsd: { type: Type.NUMBER },
          },
          required: ['item', 'specification', 'quantity', 'estimatedUnitCostUsd'],
        },
      },
      qcChecklist: { type: Type.ARRAY, items: { type: Type.STRING } },
      sustainabilityNotes: { type: Type.STRING },
      carbonAssumptions: { type: Type.STRING },
    },
    required: ['unitCostEstimate', 'timelineWeeks', 'bomRows', 'qcChecklist', 'sustainabilityNotes', 'carbonAssumptions'],
  },
};
