import { NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const maxDuration = 120;

type ChatRole = 'user' | 'assistant';
type ChatInput = { role: ChatRole; content: string };

const agentPrompts: Record<string, string> = {
  general: 'Help with the request clearly. Ask for missing details when they are essential.',
  research: 'Act as NOVA Research Agent. Separate verified facts from uncertainty. Never invent sources, citations, live browsing, or research that you did not perform. When browsing tools are unavailable, explain that and provide a research plan.',
  notes: 'Act as NOVA Notes Agent. Turn the request into clear, structured notes, summaries, checklists, or documents. Preserve important details.',
  coding: 'Act as NOVA Coding Agent. Provide correct, maintainable code with comments, error handling, and clear file placement. Do not claim code was run or deployed unless it actually was.',
  website: 'Act as NOVA Website Agent. Help design and implement responsive, accessible websites. Explain which files and commands are needed. Do not claim a website is published unless it is.',
  planning: 'Act as NOVA Planning Agent. Break the goal into practical steps, dependencies, checkpoints, and risks.',
  android: 'Act as NOVA Android Agent. Focus on Android architecture, Kotlin, permissions, lifecycle, and Play policy-aware implementation. Clearly distinguish web browser capabilities from native Android capabilities.',
  screen: 'Act as NOVA Screen Assistant. Describe only what is visible in the user-submitted frame. Do not infer hidden information. Give safe, reversible guidance and ask before sensitive actions.',
  security: 'Act as NOVA Security Agent. Prioritize privacy, least privilege, secure secret handling, explicit consent, and confirmation for sensitive actions.',
  automation: 'Act as NOVA Automation Planner. Design workflows and approval checkpoints. Do not claim to execute external actions; no external tools are connected unless explicitly configured.',
};

function chooseAgent(message: string, requested?: string): string {
  if (requested && requested !== 'auto' && agentPrompts[requested]) return requested;
  const value = message.toLowerCase();
  if (/screen|screenshot|what is on my screen|this page|this app/.test(value)) return 'screen';
  if (/android|apk|kotlin|manifest|permission/.test(value)) return 'android';
  if (/code|bug|error|typescript|javascript|python|program|debug/.test(value)) return 'coding';
  if (/website|web app|landing page|frontend|backend|deploy/.test(value)) return 'website';
  if (/research|source|find information|compare facts|investigate/.test(value)) return 'research';
  if (/note|summari[sz]e|minutes|document|outline/.test(value)) return 'notes';
  if (/plan|roadmap|schedule|steps|organize/.test(value)) return 'planning';
  if (/security|privacy|permission|password|secret|safe/.test(value)) return 'security';
  if (/automate|workflow|repeat|routine/.test(value)) return 'automation';
  return 'general';
}

function isValidImage(value: unknown): value is string {
  return typeof value === 'string'
    && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(value)
    && value.length <= 5_500_000;
}

export async function GET() {
  const configured = Boolean(process.env.AI_BASE_URL && process.env.AI_MODEL);
  return NextResponse.json({
    status: 'ok',
    service: 'NOVA AI',
    providerConfigured: configured,
    providerMode: process.env.AI_BASE_URL ? 'OpenAI-compatible endpoint' : 'not configured',
    model: configured ? process.env.AI_MODEL : null,
    usageCredits: false,
  });
}

export async function POST(req: Request) {
  const contentLength = Number(req.headers.get('content-length') || 0);
  if (contentLength > 7_000_000) return NextResponse.json({ error: 'Request is too large.' }, { status: 413 });
  const body = await req.json().catch(() => null) as {
    message?: unknown;
    messages?: unknown;
    agent?: unknown;
    image?: unknown;
  } | null;

  if (!body) return NextResponse.json({ error: 'Request body must be valid JSON.' }, { status: 400 });

  const rawMessages = Array.isArray(body.messages) ? body.messages : [];
  const history: ChatInput[] = rawMessages
    .filter((item): item is ChatInput => Boolean(item)
      && typeof item === 'object'
      && ((item as ChatInput).role === 'user' || (item as ChatInput).role === 'assistant')
      && typeof (item as ChatInput).content === 'string')
    .slice(-20)
    .map(item => ({ role: item.role, content: item.content.slice(0, 20_000) }));

  const message = typeof body.message === 'string' ? body.message.trim() : '';
  const conversation: ChatInput[] = history.length ? history : (message ? [{ role: 'user', content: message }] : []);
  const lastUserMessage = [...conversation].reverse().find(item => item.role === 'user')?.content || message;
  if (!lastUserMessage) return NextResponse.json({ error: 'A message is required.' }, { status: 400 });
  if (lastUserMessage.length > 20_000) return NextResponse.json({ error: 'Message is too long (maximum 20,000 characters).' }, { status: 413 });

  const image = body.image === undefined ? undefined : body.image;
  if (image !== undefined && !isValidImage(image)) {
    return NextResponse.json({ error: 'Image must be a valid PNG, JPEG, or WebP data URL under the size limit.' }, { status: 400 });
  }

  const baseUrl = process.env.AI_BASE_URL?.trim();
  const model = process.env.AI_MODEL?.trim();
  if (!baseUrl || !model) {
    return NextResponse.json({
      setupRequired: true,
      error: 'Local AI is not connected yet. Start Ollama or another OpenAI-compatible local model server, then set AI_BASE_URL and AI_MODEL in .env.local.',
      setup: 'Example: AI_BASE_URL=http://127.0.0.1:11434/v1 and AI_MODEL=<your-installed-model>',
    }, { status: 503 });
  }

  let endpoint: URL;
  try {
    endpoint = new URL(`${baseUrl.replace(/\/+$/, '')}/chat/completions`);
    if (!['http:', 'https:'].includes(endpoint.protocol)) throw new Error('Unsupported protocol');
  } catch {
    return NextResponse.json({ error: 'AI_BASE_URL must be a valid http:// or https:// URL.' }, { status: 500 });
  }

  const agent = chooseAgent(lastUserMessage, typeof body.agent === 'string' ? body.agent : undefined);
  const systemPrompt = [
    'You are NOVA, a personal AI assistant. Be helpful, clear, and honest about your capabilities.',
    'Do not claim to browse the internet, access files, control a phone, or execute external actions unless a connected tool actually did so.',
    'Never ask for passwords, API keys, or private authentication codes in chat.',
    'Require the user to explicitly approve sensitive actions such as sending, deleting, publishing, payments, or account/security changes.',
    'The app has no coin, credit, or token purchase system. Do not invent one. Model usage is governed by the user’s local hardware and model server.',
    agentPrompts[agent],
  ].join('\n\n');

  const messages: Array<{ role: 'system' | ChatRole; content: string | Array<Record<string, unknown>> }> = [
    { role: 'system', content: systemPrompt },
    ...conversation.map(item => ({ role: item.role, content: item.content })),
  ];

  if (image) {
    const imagePrompt = 'Analyze this user-shared screen image. Explain what is visible and provide guidance. Do not perform or claim any action.';
    const last = messages[messages.length - 1];
    if (last?.role === 'user') {
      last.content = [
        { type: 'text', text: `${typeof last.content === 'string' ? last.content : imagePrompt}\n\n${imagePrompt}` },
        { type: 'image_url', image_url: { url: image } },
      ];
    }
  }

  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (process.env.AI_API_KEY) headers.Authorization = `Bearer ${process.env.AI_API_KEY}`;

  try {
    const upstream = await fetch(endpoint, {
      method: 'POST',
      headers,
      signal: AbortSignal.timeout(110_000),
      body: JSON.stringify({ model, messages, temperature: 0.7, stream: false }),
    });
    const data = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      const detail = typeof data?.error?.message === 'string' ? data.error.message : `Model server returned HTTP ${upstream.status}.`;
      return NextResponse.json({ error: detail }, { status: 502 });
    }
    const reply = data?.choices?.[0]?.message?.content;
    if (typeof reply !== 'string' || !reply.trim()) {
      return NextResponse.json({ error: 'The model server returned no text. Check that the selected model supports chat completions.' }, { status: 502 });
    }
    return NextResponse.json({ reply: reply.trim(), agent, model });
  } catch (error) {
    const timedOut = error instanceof Error && error.name === 'TimeoutError';
    return NextResponse.json({
      error: timedOut
        ? 'The model took too long to respond. Try a smaller local model or increase server resources.'
        : 'Could not connect to the configured model server. Check that it is running and reachable from the NOVA server.',
    }, { status: 502 });
  }
}
