import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '1mb' }));

const PORT = Number(process.env.PORT) || 3000;

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in the server environment.');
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

function extractYouTubeId(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes('youtu.be')) {
      const id = parsed.pathname.replace('/', '').trim();
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }
    if (parsed.hostname.includes('youtube.com')) {
      const v = parsed.searchParams.get('v');
      if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
      const parts = parsed.pathname.split('/').filter(Boolean);
      if ((parts[0] === 'embed' || parts[0] === 'shorts') && parts[1] && /^[a-zA-Z0-9_-]{11}$/.test(parts[1])) {
        return parts[1];
      }
    }
  } catch {
    return null;
  }
  return null;
}

function formatIsoDuration(iso: string): string {
  const match = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return 'Video';
  const h = Number(match[1] || 0);
  const m = Number(match[2] || 0);
  const s = Number(match[3] || 0);
  const pad = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

async function fetchYoutubeOEmbed(videoId: string): Promise<{ title: string; authorName: string; thumbnailUrl: string } | null> {
  try {
    const target = `https://www.youtube.com/watch?v=${videoId}`;
    const res = await fetch(`https://www.youtube.com/oembed?url=${encodeURIComponent(target)}&format=json`);
    if (!res.ok) return null;
    const data = (await res.json()) as { title?: string; author_name?: string; thumbnail_url?: string };
    return {
      title: data.title || `YouTube Repair Video (${videoId})`,
      authorName: data.author_name || 'YouTube Creator',
      thumbnailUrl: data.thumbnail_url || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
    };
  } catch {
    return null;
  }
}

app.post('/api/diagnostics', async (req, res) => {
  try {
    const { vehicle, symptoms, dtcCodes, componentCatalog } = req.body as {
      vehicle?: {
        id: string;
        year: number;
        make: string;
        model: string;
        trim: string;
        engineSize: string;
        engineConfig: string;
        engineCode: string;
        transmission: string;
      };
      symptoms?: string;
      dtcCodes?: string[];
      componentCatalog?: { id: string; name: string; systemId: string }[];
    };

    if (!vehicle || (!symptoms?.trim() && (!dtcCodes || dtcCodes.length === 0))) {
      res.status(400).json({ error: 'Vehicle configuration and either symptoms or diagnostic trouble codes are required.' });
      return;
    }

    const ai = getGeminiClient();

    const catalogPrompt = (componentCatalog || [])
      .map((c) => `- ${c.id}: ${c.name} (${c.systemId})`)
      .join('\n');

    const prompt = `You are a master ASE-certified automotive diagnostic technician.
Analyze the following vehicle-specific diagnostic inquiry:
Vehicle: ${vehicle.year} ${vehicle.make} ${vehicle.model} ${vehicle.trim}
Engine: ${vehicle.engineSize} ${vehicle.engineConfig} (Engine Code: ${vehicle.engineCode})
Transmission: ${vehicle.transmission}
Reported Symptoms: ${symptoms?.trim() || 'None provided'}
Diagnostic Trouble Codes (DTCs): ${dtcCodes && dtcCodes.length > 0 ? dtcCodes.join(', ') : 'None provided'}

Mapped 3D Components available for this exact vehicle (use ONLY these exact IDs when populating relatedComponentId, or null if not mapped):
${catalogPrompt}

STRICT ACCURACY & SAFETY RULES:
1. Tailor every cause, test, and note strictly to this exact vehicle (${vehicle.year} ${vehicle.make} ${vehicle.model} ${vehicle.engineCode} ${vehicle.transmission}).
2. NEVER claim a part is definitively defective from a symptom or DTC alone—always distinguish confirmed faults from ranked possible causes and recommend verification tests first.
3. Do NOT fabricate torque values, part numbers, or fluid capacities if uncertain.
4. Provide actionable diagnostic tests (multimeter checks, smoke tests, fuel pressure, live scan data) and explain expected healthy vs faulty results.`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING },
            vehicleSpecificContext: { type: Type.STRING },
            disclaimer: { type: Type.STRING },
            decodedCodes: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  code: { type: Type.STRING },
                  meaning: { type: Type.STRING },
                },
              },
            },
            rankedCauses: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  cause: { type: Type.STRING },
                  likelihood: { type: Type.STRING },
                  explanation: { type: Type.STRING },
                  relatedComponentId: { type: Type.STRING, nullable: true },
                  relatedComponentName: { type: Type.STRING, nullable: true },
                },
              },
            },
            recommendedTests: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  step: { type: Type.STRING },
                  expectedResult: { type: Type.STRING },
                },
              },
            },
            safetyNotice: { type: Type.STRING },
          },
          required: ['summary', 'vehicleSpecificContext', 'disclaimer', 'decodedCodes', 'rankedCauses', 'recommendedTests', 'safetyNotice'],
        },
      },
    });

    const jsonText = (response.text || '{}').trim();
    const parsed = JSON.parse(jsonText);
    res.json(parsed);
  } catch (error) {
    console.error('Diagnostics API error:', error);
    const message = error instanceof Error ? error.message : 'Failed to run diagnostic analysis.';
    res.status(500).json({ error: message });
  }
});

app.post('/api/videos/search', async (req, res) => {
  try {
    const { vehicle, componentName, partCategory } = req.body as {
      vehicle?: {
        year: number;
        make: string;
        model: string;
        engineSize: string;
        engineCode: string;
        transmissionType: string;
      };
      componentName?: string;
      partCategory?: string;
    };

    if (!vehicle || !componentName) {
      res.status(400).json({ error: 'Vehicle details and componentName are required.' });
      return;
    }

    const searchQuery = `${vehicle.year} ${vehicle.make} ${vehicle.model} ${vehicle.engineSize} ${componentName} replacement how to`;
    const youtubeApiKey = process.env.YOUTUBE_API_KEY;

    // Path A: Direct YouTube Data API v3 when YOUTUBE_API_KEY is configured
    if (youtubeApiKey) {
      const searchUrl = new URL('https://www.googleapis.com/youtube/v3/search');
      searchUrl.searchParams.set('part', 'snippet');
      searchUrl.searchParams.set('type', 'video');
      searchUrl.searchParams.set('maxResults', '6');
      searchUrl.searchParams.set('q', searchQuery);
      searchUrl.searchParams.set('videoEmbeddable', 'true');
      searchUrl.searchParams.set('key', youtubeApiKey);

      const ytSearchRes = await fetch(searchUrl.toString());
      if (!ytSearchRes.ok) {
        const errBody = await ytSearchRes.text();
        throw new Error(`YouTube API error (${ytSearchRes.status}): ${errBody}`);
      }
      const ytData = (await ytSearchRes.json()) as {
        items?: Array<{
          id?: { videoId?: string };
          snippet?: {
            title?: string;
            channelTitle?: string;
            description?: string;
            thumbnails?: { high?: { url?: string }; medium?: { url?: string } };
          };
        }>;
      };

      const ids = (ytData.items || []).map((i) => i.id?.videoId).filter((v): v is string => Boolean(v));
      const durations = new Map<string, string>();
      if (ids.length > 0) {
        const detailUrl = new URL('https://www.googleapis.com/youtube/v3/videos');
        detailUrl.searchParams.set('part', 'contentDetails');
        detailUrl.searchParams.set('id', ids.join(','));
        detailUrl.searchParams.set('key', youtubeApiKey);
        const detailRes = await fetch(detailUrl.toString());
        if (detailRes.ok) {
          const detailData = (await detailRes.json()) as {
            items?: Array<{ id: string; contentDetails?: { duration?: string } }>;
          };
          for (const item of detailData.items || []) {
            if (item.contentDetails?.duration) {
              durations.set(item.id, formatIsoDuration(item.contentDetails.duration));
            }
          }
        }
      }

      const videos = (ytData.items || [])
        .filter((item) => item.id?.videoId)
        .map((item) => {
          const videoId = item.id!.videoId!;
          const title = item.snippet?.title || componentName;
          const lower = title.toLowerCase();
          const isExact =
            lower.includes(vehicle.model.toLowerCase()) ||
            lower.includes(vehicle.engineSize.toLowerCase()) ||
            lower.includes('3800') ||
            lower.includes('1.8t');
          return {
            id: videoId,
            title,
            channelName: item.snippet?.channelTitle || 'YouTube Automotive',
            duration: durations.get(videoId) || 'Repair Guide',
            thumbnailUrl:
              item.snippet?.thumbnails?.high?.url ||
              item.snippet?.thumbnails?.medium?.url ||
              `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
            videoUrl: `https://www.youtube.com/watch?v=${videoId}`,
            embedId: videoId,
            skillLevel: 'Intermediate' as const,
            description: item.snippet?.description || '',
            matchType: isExact ? ('Exact Vehicle & Engine' as const) : ('Closest Compatible Platform' as const),
            vehicleDifferencesNote: isExact
              ? undefined
              : `Verify exact ${vehicle.year} ${vehicle.make} ${vehicle.model} (${vehicle.engineCode}) clearances and fastener torques.`,
            source: 'youtube_api' as const,
          };
        });

      res.json({ query: searchQuery, videos, mode: 'youtube_api' });
      return;
    }

    // Path B: Gemini Google Search Grounding + live YouTube oEmbed verification (zero fabricated videos)
    const ai = getGeminiClient();
    const prompt = `Search YouTube for real instructional automotive repair videos showing how to replace "${componentName}" (${partCategory || 'automotive component'}) on a ${vehicle.year} ${vehicle.make} ${vehicle.model} (${vehicle.engineSize}, ${vehicle.engineCode}, ${vehicle.transmissionType}).
If exact ${vehicle.year} ${vehicle.model} videos are scarce, find the closest compatible platform videos (e.g., GM W-body / 3800 Series II for Monte Carlo, or VW Mk4 Golf/Jetta 1.8T for GTI) and explicitly note any vehicle differences.
Include direct youtube.com/watch?v= URLs from your search results and summarize the video focus and skill level.`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
      },
    });

    const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    const candidateVideos = new Map<string, { title: string; url: string }>();

    for (const chunk of groundingChunks) {
      const web = (chunk as { web?: { uri?: string; title?: string } }).web;
      if (!web?.uri) continue;
      const ytId = extractYouTubeId(web.uri);
      if (ytId && !candidateVideos.has(ytId)) {
        candidateVideos.set(ytId, {
          title: web.title || componentName,
          url: `https://www.youtube.com/watch?v=${ytId}`,
        });
      }
    }

    // Also scan response text for grounded YouTube URLs
    const textMatches = (response.text || '').match(/https?:\/\/(?:www\.)?(?:youtube\.com\/watch\?v=|youtu\.be\/)[a-zA-Z0-9_-]{11}/g) || [];
    for (const rawUrl of textMatches) {
      const ytId = extractYouTubeId(rawUrl);
      if (ytId && !candidateVideos.has(ytId)) {
        candidateVideos.set(ytId, {
          title: `${vehicle.year} ${vehicle.make} ${vehicle.model} — ${componentName}`,
          url: `https://www.youtube.com/watch?v=${ytId}`,
        });
      }
    }

    const verifiedVideos = [];
    for (const [videoId, meta] of Array.from(candidateVideos.entries()).slice(0, 6)) {
      const oembed = await fetchYoutubeOEmbed(videoId);
      if (!oembed) continue;
      const lower = oembed.title.toLowerCase();
      const isExact =
        lower.includes(vehicle.model.toLowerCase()) ||
        lower.includes(vehicle.engineSize.toLowerCase()) ||
        lower.includes('3800') ||
        lower.includes('1.8t') ||
        lower.includes('mk4');

      verifiedVideos.push({
        id: videoId,
        title: oembed.title || meta.title,
        channelName: oembed.authorName,
        duration: 'YouTube Video',
        thumbnailUrl: oembed.thumbnailUrl,
        videoUrl: meta.url,
        embedId: videoId,
        skillLevel: 'Intermediate' as const,
        description: `Verified repair video found for ${vehicle.year} ${vehicle.make} ${vehicle.model} (${vehicle.engineCode}).`,
        matchType: isExact ? ('Exact Vehicle & Engine' as const) : ('Closest Compatible Platform' as const),
        vehicleDifferencesNote: isExact
          ? undefined
          : `Compatible platform reference—confirm fastener specs and clearances for your ${vehicle.year} ${vehicle.model} (${vehicle.engineCode}).`,
        source: 'gemini_search' as const,
      });
    }

    res.json({
      query: searchQuery,
      videos: verifiedVideos,
      summary: response.text || '',
      mode: 'gemini_search',
    });
  } catch (error) {
    console.error('Video search API error:', error);
    const message = error instanceof Error ? error.message : 'Failed to search repair videos.';
    res.status(500).json({ error: message });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MechTwin 3D server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
