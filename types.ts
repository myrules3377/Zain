export type AgentStatus = 'ready' | 'setup-required' | 'planned';
export type TaskStatus = 'completed' | 'running' | 'needs-approval' | 'queued';
export type Agent = { id: string; name: string; description: string; icon: string; status: AgentStatus };
export type Task = { id: string; title: string; detail: string; status: TaskStatus; agent: string };
export type ChatMessage = { id: string; role: 'user' | 'assistant'; content: string; time: string; agent?: string };
