import type { Agent } from './types';

// Status describes what this starter can currently do, not future integrations.
export const agents: Agent[] = [
  { id: 'research', name: 'Research Agent', description: 'Research planning and source evaluation; live web search needs a connector.', icon: 'search', status: 'setup-required' },
  { id: 'notes', name: 'Notes Agent', description: 'Create structured notes, summaries and documents with the connected model.', icon: 'notebook', status: 'ready' },
  { id: 'coding', name: 'Coding Agent', description: 'Generate and explain code; direct repository editing and execution are not connected.', icon: 'code', status: 'ready' },
  { id: 'website', name: 'Website Agent', description: 'Plan and write web projects; hosting and deployment are not connected.', icon: 'globe', status: 'ready' },
  { id: 'android', name: 'Android App Agent', description: 'Android architecture and code guidance; APK builds need Android tooling.', icon: 'smartphone', status: 'ready' },
  { id: 'screen', name: 'Screen Assistant', description: 'Analyze a user-submitted screen frame; requires a vision-capable model.', icon: 'monitor', status: 'setup-required' },
  { id: 'automation', name: 'Automation Agent', description: 'Plan workflows; external actions and connectors are not enabled.', icon: 'workflow', status: 'setup-required' },
  { id: 'security', name: 'Security Agent', description: 'Privacy, permissions and secure implementation guidance.', icon: 'shield-check', status: 'ready' },
];
