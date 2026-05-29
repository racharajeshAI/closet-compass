// Serverless proxy so the AI key NEVER reaches the browser.
// In Vercel → Project → Settings → Environment Variables, set:
//   AI_API_KEY   (required)  your Xiaomi / MiMo (or OpenRouter) key
//   AI_API_BASE  (optional)  default https://openrouter.ai/api/v1
//   AI_MODEL     (optional)  default xiaomi/mimo-v2-omni
//
// The browser POSTs { image: <dataURL> } here; we add the key server-side,
// call the OpenAI-compatible vision endpoint, and return the parsed garment JSON.

const PROMPT = `You are a precise wardrobe cataloguer. Identify ALL visible clothing items in this image — tops, bottoms, outerwear, footwear, accessories — each as a separate entry. Reply with ONLY a JSON array, no prose:
[{"name":"short label","type":"one of: t-shirt,shirt,blouse,polo,sweater,hoodie,cardigan,jacket,blazer,coat,puffer,dress,shorts,trousers,jeans,chinos,skirt,leggings,sneakers,boots,sandals,loafers,hat,beanie,scarf,gloves","category":"one of: top,bottom,outerwear,footwear,headwear,accessory,dress","color":"primary colour","pattern":"one of: solid,striped,plaid,checked,printed,floral,graphic,denim,knit","warmth":"one of: hot,warm,mild,cool,cold","formality":"one of: loungewear,casual,smart-casual,formal","confidence":0.0}]`;

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') { res.status(405).json({ error: 'POST only' }); return; }

  const key = process.env.AI_API_KEY;
  if (!key) { res.status(500).json({ error: 'Server missing AI_API_KEY' }); return; }
  const base = (process.env.AI_API_BASE || 'https://openrouter.ai/api/v1').replace(/\/$/, '');
  const model = process.env.AI_MODEL || 'xiaomi/mimo-v2-omni';

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    const image = body && body.image;
    if (!image) { res.status(400).json({ error: 'Missing image' }); return; }

    const upstream = await fetch(base + '/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + key,
        'X-Title': 'Closet Compass',
      },
      body: JSON.stringify({
        model, max_tokens: 500, temperature: 0.2,
        messages: [{
          role: 'user',
          content: [
            { type: 'text', text: PROMPT },
            { type: 'image_url', image_url: { url: image } },
          ],
        }],
      }),
    });

    if (!upstream.ok) {
      const t = await upstream.text().catch(() => '');
      res.status(502).json({ error: 'Upstream ' + upstream.status, detail: t.slice(0, 240) });
      return;
    }
    const data = await upstream.json();
    const content = (data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content) || '';
    const raw = String(content).replace(/```json|```/g, '').trim();
    let parsed;
    try { parsed = JSON.parse(raw); } catch { parsed = raw; }
    const items = Array.isArray(parsed) ? parsed : [parsed];
    res.status(200).json(items);
  } catch (e: any) {
    res.status(500).json({ error: (e && e.message) || 'analyze failed' });
  }
}
