// Supabase Edge Function — Veste AI
// Deploy: supabase functions deploy veste-ai --no-verify-jwt
// Secrets: FAL_KEY, GEMINI_API_KEY, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY (opcional para Storage)
//
// Contrato chamado pelo app (src/lib/ai.ts):
//   POST /remover-fundo { image }            -> { image }
//   POST /classificar   { image }            -> SugestaoIA
//   POST /provar        { person, garment }  -> { image }
//
// A imagem enviada pelo app pode ser data URI (base64) ou URL pública.
// Antes de colocar em produção, confirme modelos e preços vigentes em fal.ai.

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Content-Type': 'application/json',
};

const FAL_KEY = Deno.env.get('FAL_KEY') ?? '';
const GEMINI_KEY = Deno.env.get('GEMINI_API_KEY') ?? '';

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: CORS });
}

async function toDataUri(image: string): Promise<string> {
  if (image.startsWith('data:') || image.startsWith('http')) return image;
  // Upload de arquivo local (file:// / content://) não é possível direto na Edge Function:
  // o app deve converter para base64 antes do envio. Consulte src/lib/ai.ts.
  return image;
}

async function fal(model: string, input: Record<string, unknown>): Promise<string> {
  const res = await fetch(`https://fal.run/${model}`, {
    method: 'POST',
    headers: { Authorization: `Key ${FAL_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  if (!res.ok) throw new Error(`fal.ai ${model}: ${res.status} ${await res.text()}`);
  const data = await res.json();
  const url = data?.images?.[0]?.url ?? data?.image?.url;
  if (!url) throw new Error('Resposta da IA sem imagem');
  return url;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'Use POST' }, 405);

  const url = new URL(req.url);
  const acao = url.pathname.split('/').pop();

  try {
    const body = await req.json();

    if (acao === 'remover-fundo') {
      const image = await toDataUri(String(body.image ?? ''));
      // Bria Remove Background via fal.ai (~US$ 0,018/imagem)
      const out = await fal('fal-ai/bria/rm-bg/2.1', { image_url: image });
      return json({ image: out });
    }

    if (acao === 'provar') {
      const person = await toDataUri(String(body.person ?? ''));
      const garment = await toDataUri(String(body.garment ?? ''));
      // Um piece por geração; o app encadeia as chamadas para looks com várias peças.
      const out = await fal('fal-ai/image-apps-v2/virtual-try-on', {
        person_url: person,
        garment_url: garment,
      });
      return json({ image: out });
    }

    if (acao === 'classificar') {
      const image = await toDataUri(String(body.image ?? ''));
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_KEY}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{
              parts: [
                { text: 'Classifique esta peça de roupa. Responda APENAS JSON com chaves: categoria (Blusas|Calças|Vestidos|Saias|Calçados|Bolsas|Acessórios), posicao (cima|baixo|vestido|calcado|bolsa|acessorio), cor (Ameixa|Rosa|Off-white|Bege|Preto|Azul|Terracota|Dourado|Outra), cor_hex (#RRGGBB), estacao (Primavera|Verão|Outono|Inverno|Todas), ocasioes (array de Trabalho|Festa|Casual|Viagem), nome_sugerido (string curta em português).' },
                { inline_data: { mime_type: 'image/jpeg', data: image.replace(/^data:image\/[a-z]+;base64,/, '') } },
              ],
            }],
            generationConfig: { responseMimeType: 'application/json' },
          }),
        },
      );
      if (!res.ok) throw new Error(`Gemini: ${res.status} ${await res.text()}`);
      const data = await res.json();
      const texto = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? '{}';
      return json({ ...JSON.parse(texto), confianca: 'ia' });
    }

    return json({ error: 'Ação desconhecida' }, 404);
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : 'Erro desconhecido' }, 500);
  }
});
