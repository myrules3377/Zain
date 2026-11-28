'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Activity, ArrowUp, Bot, Check, Code2, Compass, Cpu, FileText, Globe2,
  LayoutDashboard, Menu, MessageCircle, MonitorUp, MoreHorizontal, Plus,
  Search, Settings2, ShieldCheck, Smartphone, Sparkles, SquarePen, Trash2,
  Workflow, Zap,
} from 'lucide-react';
import { agents } from '@/lib/agents';
import type { ChatMessage } from '@/lib/types';
import { VoiceAndScreen } from '@/components/VoiceAndScreen';

const STORAGE_KEY = 'nova-personal-ai-chat-v2';
const welcomeMessage: ChatMessage = {
  id: 'nova-welcome',
  role: 'assistant',
  content: 'Assalam-o-alaikum! Main NOVA hoon. Aap mujh se Roman Urdu ya English mein baat kar sakte hain. Apna task batayein; main available specialist agent select karunga.',
  time: 'Welcome',
};
const navItems = [
  { label: 'New chat', icon: SquarePen },
  { label: 'Projects', icon: LayoutDashboard },
  { label: 'AI Agents', icon: Bot },
  { label: 'Connectors', icon: Workflow },
  { label: 'Settings', icon: Settings2 },
];
const iconMap: Record<string, typeof Search> = {
  search: Search, notebook: FileText, code: Code2, globe: Globe2,
  smartphone: Smartphone, monitor: MonitorUp, workflow: Workflow,
  'shield-check': ShieldCheck,
};
const statusLabel = (status: string) => status === 'ready' ? 'Basic capability' : status === 'setup-required' ? 'Setup required' : 'Planned';
const makeId = () => typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
const nowLabel = () => new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(new Date());

export default function Home() {
  const [active, setActive] = useState('New chat');
  const [draft, setDraft] = useState('');
  const [mobileMenu, setMobileMenu] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([welcomeMessage]);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [selectedAgent, setSelectedAgent] = useState('auto');
  const [provider, setProvider] = useState<{ providerConfigured: boolean; model: string | null } | null>(null);
  const [healthError, setHealthError] = useState('');

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.every(item => item && (item.role === 'user' || item.role === 'assistant') && typeof item.content === 'string')) {
          setMessages(parsed.slice(-100) as ChatMessage[]);
        }
      }
    } catch {
      setNotice('Purani local chat history read nahi ho saki. Aap nayi chat shuru kar sakte hain.');
    }
    setLoaded(true);
    fetch('/api/chat', { method: 'GET' })
      .then(response => response.json())
      .then(data => setProvider({ providerConfigured: Boolean(data.providerConfigured), model: data.model || null }))
      .catch(() => setHealthError('NOVA server status check nahi ho saka.'));
  }, []);

  useEffect(() => {
    if (loaded) {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-100))); }
      catch { setNotice('Device storage full hai; purani chats remove karne ki zaroorat ho sakti hai.'); }
    }
  }, [loaded, messages]);

  const basicAgentCount = useMemo(() => agents.filter(agent => agent.status === 'ready').length, []);
  const latestReply = [...messages].reverse().find(item => item.role === 'assistant')?.content || '';

  async function send(text = draft, image?: string) {
    const value = text.trim();
    if ((!value && !image) || busy) return;
    const userMessage: ChatMessage = {
      id: makeId(), role: 'user',
      content: value || 'Please analyze the screen I shared.', time: nowLabel(),
    };
    const nextMessages = [...messages, userMessage];
    setMessages(nextMessages);
    setDraft('');
    setBusy(true);
    setNotice('');
    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userMessage.content,
          messages: nextMessages.filter(item => item.id !== 'nova-welcome').slice(-20).map(item => ({ role: item.role, content: item.content })),
          agent: selectedAgent,
          ...(image ? { image } : {}),
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        const errorText = typeof data.error === 'string' ? data.error : `Request failed (${response.status}).`;
        setMessages(current => [...current, { id: makeId(), role: 'assistant', content: errorText, time: nowLabel() }]);
        if (data.setupRequired) setNotice('Local AI model setup required hai. Settings mein setup steps dekhein.');
        return;
      }
      setMessages(current => [...current, {
        id: makeId(), role: 'assistant',
        content: typeof data.reply === 'string' ? data.reply : 'Model ne khaali response bheja.',
        time: nowLabel(), agent: typeof data.agent === 'string' ? data.agent : undefined,
      }]);
    } catch {
      setMessages(current => [...current, {
        id: makeId(), role: 'assistant',
        content: 'NOVA server se connection nahi ho saka. Server chal raha hai ya nahi, check karein.',
        time: nowLabel(),
      }]);
    } finally {
      setBusy(false);
    }
  }

  function startNewChat() {
    if (busy) return;
    setMessages([welcomeMessage]);
    setDraft('');
    setNotice('');
    setSelectedAgent('auto');
    setActive('New chat');
    setMobileMenu(false);
  }

  function clearHistory() {
    if (!window.confirm('Kya aap is device par saved NOVA chat history clear karna chahte hain?')) return;
    setMessages([welcomeMessage]);
    setNotice('Is device ki NOVA chat history clear kar di gayi.');
  }

  const selectedAgentName = agents.find(agent => agent.id === selectedAgent)?.name || 'Auto-select agent';

  return (
    <main className="app-shell">
      <div className="mx-auto flex min-h-screen max-w-[1600px]">
        <aside className="desktop-only flex w-[250px] shrink-0 flex-col border-r border-slate-800/80 bg-slate-950/60 p-4">
          <div className="mb-8 flex items-center gap-3 px-2">
            <div className="grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-br from-violet-500 to-blue-500 shadow-glow"><Sparkles size={21}/></div>
            <div><div className="font-semibold tracking-tight">NOVA AI</div><div className="text-xs text-slate-500">Mr Shahzad AI workspace</div></div>
          </div>
          <button onClick={startNewChat} className="mb-5 flex items-center justify-center gap-2 rounded-xl bg-violet-500 px-3 py-3 text-sm font-semibold shadow-glow hover:bg-violet-400"><Plus size={17}/> New chat</button>
          <div className="mb-2 px-2 text-[10px] font-semibold uppercase tracking-[.18em] text-slate-600">Workspace</div>
          <nav className="space-y-1">
            {navItems.slice(1).map(item => <button key={item.label} onClick={() => setActive(item.label)} className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm ${active === item.label ? 'bg-slate-800 text-white' : 'text-slate-400 hover:bg-slate-900 hover:text-white'}`}><item.icon size={17}/>{item.label}</button>)}
          </nav>
          <div className="mt-auto rounded-2xl border border-violet-400/15 bg-violet-500/[.07] p-3">
            <div className="mb-2 flex items-center gap-2 text-sm font-medium"><Cpu size={15} className="text-violet-300"/> Local AI mode</div>
            <p className="text-xs leading-5 text-slate-400">No coin or credit wallet is built into NOVA. A local model uses your own device/server resources.</p>
          </div>
          <div className="mt-4 flex items-center gap-3 border-t border-slate-800 pt-4">
            <div className="grid h-9 w-9 place-items-center rounded-full bg-slate-800 text-sm">S</div>
            <div className="min-w-0"><div className="text-sm font-medium">My workspace</div><div className="text-xs text-slate-500">Personal</div></div>
            <MoreHorizontal className="ml-auto text-slate-500" size={18}/>
          </div>
        </aside>

        <section className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-20 flex h-[68px] items-center justify-between border-b border-slate-800/70 bg-[#090e1b]/85 px-4 backdrop-blur-xl md:px-7">
            <div className="flex items-center gap-3">
              <button aria-label="Open navigation" className="md:hidden" onClick={() => setMobileMenu(value => !value)}><Menu size={21}/></button>
              <div><div className="text-sm font-semibold">{active === 'New chat' ? 'NOVA Personal AI' : active}</div><div className="flex items-center gap-1.5 text-[11px] text-slate-500"><span className={`h-1.5 w-1.5 rounded-full ${provider?.providerConfigured ? 'bg-emerald-400' : 'bg-amber-400'}`}/>{provider?.providerConfigured ? `Model configured · ${provider.model}` : 'Local model setup required'}</div></div>
            </div>
            <button onClick={() => setActive('Settings')} className="flex items-center gap-2 rounded-xl border border-slate-700 px-3 py-2 text-xs text-slate-300 hover:bg-slate-800"><Settings2 size={15}/> <span className="hidden sm:inline">AI settings</span></button>
          </header>

          {mobileMenu && <div className="border-b border-slate-800 bg-slate-950 p-3 md:hidden">{navItems.map(item => <button key={item.label} onClick={() => { setActive(item.label); setMobileMenu(false); }} className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-sm text-slate-300"><item.icon size={17}/>{item.label}</button>)}</div>}

          {active === 'New chat' ? (
            <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-5 p-4 pb-28 md:p-7 md:pb-8">
              <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
                <div className="min-w-0">
                  <div className="mb-5 mt-3">
                    <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-violet-400/20 bg-violet-400/[.08] px-3 py-1 text-[11px] text-violet-200"><Sparkles size={13}/> PERSONAL MULTI-AGENT AI</div>
                    <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">What can we <span className="bg-gradient-to-r from-violet-300 to-blue-300 bg-clip-text text-transparent">build today?</span></h1>
                    <p className="mt-2 max-w-xl text-sm leading-6 text-slate-400">Roman Urdu ya English mein batayein. NOVA available specialist agent ke through madad karega; important actions aapke control mein rahenge.</p>
                  </div>

                  <div className="glass rounded-2xl p-3 shadow-glow md:p-4">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-sm font-medium"><Bot size={17} className="text-violet-300"/> NOVA Smart Chat</div>
                      <span className="text-[11px] text-slate-500">{provider?.providerConfigured ? `Configured: ${provider.model}` : 'Local model not connected'}</span>
                    </div>
                    <div className="mb-3 flex flex-wrap items-center gap-2">
                      <label htmlFor="agent-choice" className="text-xs text-slate-400">Agent</label>
                      <select id="agent-choice" value={selectedAgent} onChange={event => setSelectedAgent(event.target.value)} className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-200 outline-none focus:border-violet-400">
                        <option value="auto">Auto-select agent</option>
                        {agents.map(agent => <option key={agent.id} value={agent.id}>{agent.name}</option>)}
                      </select>
                      <button onClick={clearHistory} className="ml-auto flex items-center gap-1 rounded-lg border border-slate-800 px-2 py-1.5 text-[11px] text-slate-400 hover:text-white"><Trash2 size={12}/> Clear history</button>
                    </div>
                    <div aria-live="polite" className="max-h-[420px] min-h-[210px] space-y-4 overflow-y-auto pr-1">
                      {messages.map(message => (
                        <div key={message.id} className={`flex gap-3 ${message.role === 'user' ? 'flex-row-reverse' : ''}`}>
                          <div className={`grid h-8 w-8 shrink-0 place-items-center rounded-xl ${message.role === 'assistant' ? 'bg-violet-500/20 text-violet-200' : 'bg-slate-700 text-white'}`}>{message.role === 'assistant' ? <Sparkles size={15}/> : <span className="text-xs">You</span>}</div>
                          <div className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-6 ${message.role === 'assistant' ? 'bg-slate-900/90 text-slate-200' : 'bg-violet-500/15 text-violet-50'}`}>
                            <div className="whitespace-pre-wrap break-words">{message.content}</div>
                            <div className="mt-1 flex items-center gap-2 text-[10px] text-slate-500"><span>{message.time}</span>{message.agent && <span>· {agents.find(agent => agent.id === message.agent)?.name || message.agent}</span>}</div>
                          </div>
                        </div>
                      ))}
                      {busy && <div className="flex items-center gap-2 text-xs text-slate-400"><span className="h-2 w-2 animate-pulse rounded-full bg-violet-400"/> NOVA model se jawab le raha hai…</div>}
                    </div>
                    <div className="mt-4 rounded-xl border border-slate-700 bg-slate-950/80 p-2">
                      <textarea value={draft} onChange={event => setDraft(event.target.value)} onKeyDown={event => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); void send(); } }} placeholder="Yahan apna task likhein…" rows={2} className="w-full resize-none bg-transparent px-2 py-2 text-sm outline-none placeholder:text-slate-600"/>
                      <div className="flex items-center justify-between gap-2 px-1">
                        <div className="flex items-center gap-1 text-[11px] text-slate-500"><span className="rounded-md bg-slate-800 px-2 py-1">Enter to send</span><span className="hidden sm:inline">· Shift + Enter new line</span></div>
                        <button disabled={!draft.trim() || busy} onClick={() => void send()} className="flex items-center gap-2 rounded-lg bg-violet-500 px-3 py-2 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-40"><ArrowUp size={15}/> Send</button>
                      </div>
                    </div>
                    {notice && <div role="status" className="mt-3 rounded-xl border border-amber-400/20 bg-amber-400/[.07] p-3 text-xs leading-5 text-amber-100">{notice}</div>}
                  </div>

                  <div className="mt-4 grid gap-2 sm:grid-cols-3">
                    {[
                      { title: 'Create a website', detail: 'Plan and write website code', icon: Globe2 },
                      { title: 'Research a topic', detail: 'Build a research plan', icon: Compass },
                      { title: 'Make smart notes', detail: 'Organize an idea into notes', icon: FileText },
                    ].map(card => <button key={card.title} onClick={() => void send(card.title)} className="rounded-xl border border-slate-800 bg-slate-900/40 p-3 text-left hover:border-violet-400/40"><card.icon size={17} className="mb-2 text-violet-300"/><div className="text-xs font-medium">{card.title}</div><div className="mt-1 text-[11px] text-slate-500">{card.detail}</div></button>)}
                  </div>

                  <div className="mt-4 glass rounded-2xl p-4">
                    <div className="mb-3 flex items-center justify-between gap-2"><div className="text-sm font-semibold">Voice & live screen</div><span className="rounded-full bg-amber-400/10 px-2 py-1 text-[10px] text-amber-200">User-controlled</span></div>
                    <VoiceAndScreen onTranscript={text => setDraft(current => current ? `${current} ${text}` : text)} onAnalyzeScreen={image => void send('Please analyze this screen and guide me. Do not take any action.', image)} latestReply={latestReply}/>
                  </div>
                </div>

                <aside className="space-y-4">
                  <div className="glass rounded-2xl p-4">
                    <div className="mb-3 flex items-center justify-between"><div className="text-sm font-semibold">Agent team</div><button onClick={() => setActive('AI Agents')} className="text-xs text-violet-300">View all</button></div>
                    <div className="mb-3 flex items-center gap-2"><div className="grid h-9 w-9 place-items-center rounded-xl bg-violet-500/15"><Bot size={18} className="text-violet-200"/></div><div><div className="text-xs font-medium">Main NOVA Orchestrator</div><div className="text-[10px] text-slate-500">Prompt-based specialist routing</div></div></div>
                    <div className="space-y-2">{agents.slice(0, 5).map(agent => { const Icon = iconMap[agent.icon] || Bot; return <div key={agent.id} className="flex items-center gap-2 rounded-xl bg-slate-950/50 p-2"><Icon size={15} className="text-slate-400"/><span className="min-w-0 flex-1 truncate text-xs">{agent.name}</span><span className={`text-[9px] ${agent.status === 'ready' ? 'text-emerald-300' : 'text-amber-300'}`}>{statusLabel(agent.status)}</span></div>; })}</div>
                    <div className="mt-3 text-[10px] text-slate-500">{basicAgentCount} agents have basic model-guided capabilities. External tools are not yet connected.</div>
                  </div>
                  <div className="glass rounded-2xl p-4">
                    <div className="mb-3 flex items-center gap-2 text-sm font-semibold"><Activity size={16} className="text-blue-300"/> System status</div>
                    <div className="space-y-3 text-xs">
                      <div className="flex items-center justify-between"><span className="text-slate-400">AI model</span><span className={provider?.providerConfigured ? 'text-emerald-300' : 'text-amber-300'}>{provider?.providerConfigured ? 'Configured' : 'Setup required'}</span></div>
                      <div className="flex items-center justify-between"><span className="text-slate-400">Chat history</span><span className="text-emerald-300">Saved on device</span></div>
                      <div className="flex items-center justify-between"><span className="text-slate-400">Coin / credit wallet</span><span className="text-emerald-300">Not used</span></div>
                      <div className="flex items-center justify-between"><span className="text-slate-400">External connectors</span><span className="text-amber-300">Not connected</span></div>
                    </div>
                    {healthError && <p className="mt-3 text-[10px] text-amber-300">{healthError}</p>}
                    <button onClick={() => setActive('Settings')} className="mt-4 w-full rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300 hover:bg-slate-900">View setup details</button>
                  </div>
                  <div className="rounded-2xl border border-blue-400/15 bg-blue-500/[.06] p-4"><div className="mb-2 flex items-center gap-2 text-xs font-semibold text-blue-200"><ShieldCheck size={15}/> You stay in control</div><p className="text-[11px] leading-5 text-slate-400">Screen capture starts only when you choose it. A single frame is sent only after you press Analyze. No background screen recording or app control is enabled.</p></div>
                </aside>
              </div>
            </div>
          ) : <SubPage active={active} onBack={startNewChat} onClear={clearHistory} messageCount={messages.length} provider={provider}/>}

          <nav className="fixed bottom-0 left-0 right-0 z-30 grid grid-cols-5 border-t border-slate-800 bg-[#0b1120]/95 px-1 pb-[env(safe-area-inset-bottom)] pt-2 backdrop-blur-xl md:hidden">
            {[{ label: 'Chat', icon: Bot, go: 'New chat' }, { label: 'Projects', icon: LayoutDashboard, go: 'Projects' }, { label: 'Agents', icon: Sparkles, go: 'AI Agents' }, { label: 'Connect', icon: Workflow, go: 'Connectors' }, { label: 'Settings', icon: Settings2, go: 'Settings' }].map(item => <button key={item.label} onClick={() => setActive(item.go)} className={`flex flex-col items-center gap-1 py-2 text-[10px] ${active === item.go ? 'text-violet-300' : 'text-slate-500'}`}><item.icon size={18}/>{item.label}</button>)}
          </nav>
        </section>
      </div>
    </main>
  );
}

function SubPage({
  active, onBack, onClear, messageCount, provider,
}: {
  active: string;
  onBack: () => void;
  onClear: () => void;
  messageCount: number;
  provider: { providerConfigured: boolean; model: string | null } | null;
}) {
  const [query, setQuery] = useState('');
  if (active === 'AI Agents') return (
    <div className="mx-auto w-full max-w-5xl p-5 md:p-8">
      <h1 className="text-2xl font-semibold">NOVA AI Agent Team</h1>
      <p className="mb-6 mt-2 text-sm text-slate-400">Agent routing is prompt-based. Agents do not yet have independent credentials or external tools.</p>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{agents.map(agent => { const Icon = iconMap[agent.icon] || Bot; return <div key={agent.id} className="glass rounded-2xl p-4"><div className="mb-3 flex items-center justify-between"><div className="grid h-10 w-10 place-items-center rounded-xl bg-violet-500/10"><Icon size={19} className="text-violet-200"/></div><span className="text-[10px] text-amber-200">{statusLabel(agent.status)}</span></div><div className="font-medium">{agent.name}</div><p className="mt-1 text-xs leading-5 text-slate-500">{agent.description}</p></div>; })}</div>
      <button onClick={onBack} className="mt-6 rounded-lg bg-violet-500 px-4 py-2 text-xs font-semibold">Back to chat</button>
    </div>
  );
  if (active === 'Connectors') return (
    <div className="mx-auto w-full max-w-5xl p-5 md:p-8">
      <h1 className="text-2xl font-semibold">Connectors</h1>
      <p className="mb-6 mt-2 text-sm text-slate-400">Yeh directory roadmap hai. Koi service connected hone ka dawa nahi kiya ja raha.</p>
      <div className="mb-4 flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900 px-3"><Search size={16} className="text-slate-500"/><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search connectors" className="w-full bg-transparent py-3 text-sm outline-none"/></div>
      <div className="grid gap-3 sm:grid-cols-2">{['Web Search / Crawler', 'OpenAI-compatible local model', 'GitHub', 'Google Drive', 'Gmail', 'YouTube', 'Figma', 'Vercel', 'Supabase', 'Android companion', 'Online Libraries'].filter(item => item.toLowerCase().includes(query.toLowerCase())).map(item => <div key={item} className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/50 p-4"><div className="text-sm font-medium">{item}</div><span className="shrink-0 rounded-full bg-amber-400/10 px-2 py-1 text-[10px] text-amber-200">Not connected</span></div>)}</div>
    </div>
  );
  if (active === 'Projects') return (
    <div className="mx-auto w-full max-w-5xl p-5 md:p-8">
      <h1 className="text-2xl font-semibold">My workspace</h1><p className="mt-2 text-sm text-slate-400">Current conversation device ke browser storage mein save hoti hai. Multi-project database abhi connected nahi.</p>
      <div className="glass mt-6 max-w-2xl rounded-2xl p-5"><div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-violet-500/10"><MessageCircle size={19} className="text-violet-200"/></div><div><div className="font-medium">Saved chat on this device</div><div className="mt-1 text-xs text-slate-500">{Math.max(0, messageCount - 1)} messages in current conversation</div></div></div><button onClick={onClear} className="mt-5 flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300"><Trash2 size={14}/> Clear local chat history</button></div>
    </div>
  );
  return (
    <div className="mx-auto w-full max-w-5xl p-5 md:p-8">
      <h1 className="text-2xl font-semibold">Settings</h1><p className="mb-6 mt-2 text-sm text-slate-400">NOVA ko local AI model ke saath chalane ke liye yeh setup karein.</p>
      <div className="glass max-w-3xl rounded-2xl p-5">
        <div className="flex items-center justify-between gap-2"><div className="font-medium">Local model connection</div><span className={`rounded-full px-2 py-1 text-[10px] ${provider?.providerConfigured ? 'bg-emerald-400/10 text-emerald-200' : 'bg-amber-400/10 text-amber-200'}`}>{provider?.providerConfigured ? 'Configured' : 'Setup required'}</span></div>
        <p className="mt-2 text-xs leading-5 text-slate-400">NOVA OpenAI-compatible local model server se connect hota hai. Ollama ya LM Studio jaise runtime use kar sakte hain. Paid API key zaroori nahi agar local server key ke baghair chalta ho.</p>
        <div className="my-5 border-t border-slate-800"/>
        <div className="text-sm font-medium">Setup steps</div>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-xs leading-5 text-slate-400">
          <li>Apne computer/server par Ollama install karein aur model download karein.</li>
          <li>Ollama server start karein; default local address aam tor par <code>http://127.0.0.1:11434</code> hota hai.</li>
          <li>Project folder mein <code>.env.example</code> ko <code>.env.local</code> copy karein.</li>
          <li><code>AI_BASE_URL=http://127.0.0.1:11434/v1</code> aur <code>AI_MODEL</code> mein apne installed model ka exact naam set karein.</li>
          <li><code>npm install</code> aur <code>npm run dev</code> chalayein; phir NOVA chat test karein.</li>
        </ol>
        <div className="my-5 border-t border-slate-800"/>
        <div className="text-sm font-medium">No coins / credits</div><p className="mt-2 text-xs leading-5 text-slate-400">NOVA code mein coin wallet, credits purchase ya artificial in-app usage points nahi hain. Local model ka istemal model server aur aapke hardware ki availability par depend karega; 8 ghante ki uninterrupted service ki guarantee hosting, device power aur server uptime ke baghair nahi di ja sakti.</p>
        <div className="my-5 border-t border-slate-800"/>
        <div className="flex items-center gap-2 text-sm font-medium"><ShieldCheck size={16} className="text-emerald-300"/> Privacy & permissions</div><p className="mt-2 text-xs leading-5 text-slate-400">API keys sirf server environment mein rakhein. Screen share manually start hoti hai aur image tabhi bheji jati hai jab aap Analyze button dabate hain. Public deployment se pehle authentication, HTTPS aur rate limiting add karein.</p>
        <button onClick={onBack} className="mt-5 rounded-lg bg-violet-500 px-4 py-2 text-xs font-semibold">Back to chat</button>
      </div>
    </div>
  );
}
