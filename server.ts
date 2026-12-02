import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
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

function extractJsonBlock(text: string): Record<string, unknown> | null {
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  const start = candidate.indexOf('{');
  const end = candidate.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) return null;
  try {
    return JSON.parse(candidate.slice(start, end + 1)) as Record<string, unknown>;
  } catch {
    return null;
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/dealer-intel', async (req, res) => {
    const dealershipName =
      typeof req.body?.dealershipName === 'string' ? req.body.dealershipName.trim() : '';
    const location =
      typeof req.body?.location === 'string' ? req.body.location.trim() : '';

    if (!location && !dealershipName) {
      res.status(400).json({ error: 'Provide a dealership name or city/state location.' });
      return;
    }
    if (dealershipName.length > 120 || location.length > 120) {
      res.status(400).json({ error: 'Input length exceeds allowed limit.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'Live dealership web lookup requires GEMINI_API_KEY in Settings > Secrets. You can still use the instant city presets or edit your store details below.',
      });
      return;
    }

    try {
      const prompt = `You are an automotive dealership research assistant. Use Google Search to look up accurate, real-world details for:
Dealership: ${dealershipName || '(General dealership in this market)'}
Location: ${location || '(Infer from dealership)'}

Return ONLY a valid JSON object (no extra commentary) with these exact keys:
{
  "name": "Official dealership name",
  "streetAddress": "Real street address or main auto corridor",
  "city": "City name",
  "state": "2-letter US state abbreviation",
  "postalCode": "5-digit ZIP code",
  "phone": "Formatted US phone number like (480) 555-0100",
  "websiteUrl": "Official dealership https URL",
  "franchiseBrands": ["Primary brand(s) sold e.g. Honda, Ford, Toyota, or empty array if independent"],
  "salesTaxRate": 8.1,
  "docFeeTypical": 599,
  "areaCode": "3-digit local area code",
  "nearbyCities": ["City, ST", "Suburb 1, ST", "Suburb 2, ST", "Suburb 3, ST", "Suburb 4, ST", "Suburb 5, ST"],
  "topLocalSearchTerms": ["4 high-intent local SEO car buyer search phrases for this city and dealership"],
  "marketNotes": "2 concise sentences of practical local sales advice specific to selling cars at this dealership and city (local buyer preferences, competition, tax/trade-in advantage)."
}`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          tools: [{ googleSearch: {} }],
        },
      });

      const rawText = response.text ?? '';
      const parsed = extractJsonBlock(rawText);

      if (!parsed) {
        res.status(502).json({
          error: 'Could not parse structured dealership profile from search results. Try refining the dealership name and city.',
        });
        return;
      }

      const rawChunks =
        response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
      const groundingSources = rawChunks
        .map((chunk) => {
          const web = (chunk as { web?: { uri?: string; title?: string } }).web;
          if (!web?.uri) return null;
          return {
            title: web.title || web.uri,
            uri: web.uri,
          };
        })
        .filter((s): s is { title: string; uri: string } => Boolean(s))
        .slice(0, 5);

      res.json({
        dealer: {
          name: typeof parsed.name === 'string' && parsed.name.trim() ? parsed.name.trim() : dealershipName,
          streetAddress: typeof parsed.streetAddress === 'string' ? parsed.streetAddress.trim() : '',
          city: typeof parsed.city === 'string' ? parsed.city.trim() : '',
          state: typeof parsed.state === 'string' ? parsed.state.trim().toUpperCase().slice(0, 2) : '',
          postalCode: typeof parsed.postalCode === 'string' ? parsed.postalCode.trim() : '',
          phone: typeof parsed.phone === 'string' ? parsed.phone.trim() : '',
          websiteUrl: typeof parsed.websiteUrl === 'string' ? parsed.websiteUrl.trim() : '',
          market: {
            salesTaxRate:
              typeof parsed.salesTaxRate === 'number' && parsed.salesTaxRate >= 0 && parsed.salesTaxRate <= 15
                ? Number(parsed.salesTaxRate.toFixed(2))
                : 8.1,
            docFeeTypical:
              typeof parsed.docFeeTypical === 'number' && parsed.docFeeTypical >= 0 && parsed.docFeeTypical <= 2500
                ? Math.round(parsed.docFeeTypical)
                : 599,
            areaCode:
              typeof parsed.areaCode === 'string' && /^\d{3}$/.test(parsed.areaCode.trim())
                ? parsed.areaCode.trim()
                : '480',
            nearbyCities: Array.isArray(parsed.nearbyCities)
              ? parsed.nearbyCities.filter((c): c is string => typeof c === 'string' && c.trim().length > 0).slice(0, 8)
              : [],
            topLocalSearchTerms: Array.isArray(parsed.topLocalSearchTerms)
              ? parsed.topLocalSearchTerms.filter((t): t is string => typeof t === 'string' && t.trim().length > 0).slice(0, 6)
              : [],
            marketNotes: typeof parsed.marketNotes === 'string' ? parsed.marketNotes.trim() : '',
            franchiseBrands: Array.isArray(parsed.franchiseBrands)
              ? parsed.franchiseBrands.filter((b): b is string => typeof b === 'string' && b.trim().length > 0)
              : [],
            groundingSources,
            lastVerifiedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
        },
      });
    } catch (err) {
      const rawMessage = err instanceof Error ? err.message : 'Unexpected dealership lookup error.';
      if (rawMessage.includes('RESOURCE_EXHAUSTED') || rawMessage.includes('429')) {
        res.status(429).json({
          error:
            'Live Gemini search quota reached (429). Select a billing-enabled API key in Settings > Secrets to use live web lookup, or use the instant city presets and manual dealership fields below.',
        });
        return;
      }
      if (rawMessage.includes('API_KEY_INVALID') || rawMessage.includes('PERMISSION_DENIED') || rawMessage.includes('403')) {
        res.status(403).json({
          error:
            'Gemini API key was rejected. Check your key in Settings > Secrets, or use the instant city presets and manual dealership fields below.',
        });
        return;
      }
      res.status(502).json({ error: `Live dealership lookup failed: ${rawMessage}` });
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Meridian Auto Desk server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
