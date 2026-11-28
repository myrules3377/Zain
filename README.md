# NOVA Personal AI — mobile-first starter

NOVA is a self-hostable, mobile-first AI workspace. This version is designed to use a locally hosted model through an OpenAI-compatible chat-completions endpoint. It does not include a coin wallet, token purchase flow, or app-level credit counter.

## What is implemented

- Responsive NOVA chat interface with Roman Urdu/English-friendly prompts.
- Server-side connection to an OpenAI-compatible model endpoint (Ollama, LM Studio, vLLM, or another compatible server).
- Optional API key for compatible servers that require one; local Ollama can run without a paid API key.
- Prompt-based specialist routing for Research, Notes, Coding, Website, Android, Screen, Automation, and Security agents.
- Up to 20 recent chat turns sent as context to the model.
- Chat history saved in the browser on the current device (up to 100 messages).
- Browser speech recognition for voice input and browser speech synthesis for reading the latest answer aloud, where supported.
- User-started screen sharing preview. A single frame is sent for vision analysis only after the user presses **Analyze shared screen**.
- Explicit status labels for integrations that are not connected.

## Quick setup with a local model

1. Install Node.js 20 or newer.
2. Install and start a local model runtime such as Ollama on the same machine as the NOVA server.
3. Download a chat model in that runtime. For example, with Ollama: `ollama pull llama3.2:3b`.
4. Copy `.env.example` to `.env.local`.
5. Set `AI_BASE_URL=http://127.0.0.1:11434/v1` and set `AI_MODEL` to the exact model name you downloaded.
6. Leave `AI_API_KEY` blank for a local runtime that does not require a key.
7. Run `npm install`, then `npm run dev`.
8. Open the local URL shown by Next.js.

For screen-image analysis, configure a **vision-capable** model supported by your runtime. A regular text-only model cannot inspect screenshots.

If NOVA is deployed to a different server, `127.0.0.1` refers to that server, not your phone or personal computer. The model endpoint must be reachable from the NOVA server. Do not expose an unauthenticated model server to the public internet.

## Commands

- `npm run dev` — development server
- `npm run build` — production build
- `npm run start` — production server
- `npm run typecheck` — TypeScript type checking

## Important limitations still remaining

This is a working starter, not a finished autonomous super-app. The following are **not** implemented: live internet crawler/search index, independent agent runtimes and tool execution, OAuth connectors, user accounts, cloud database, multi-device synchronization, project database, Android MediaProjection companion, accessibility-based control, APK packaging, continuous real-time voice conversations, deployment automation, and long-term background task workers.

The agent selector currently chooses a specialist prompt for one model request; it does not run independent agents in parallel or grant agents access to external services. Screen sharing is browser-dependent and may not be supported by Android mobile browsers. The frame-analysis action is a one-time, user-triggered snapshot, not continuous monitoring or remote control.

## Security before public deployment

- Keep model keys and provider credentials in server-only environment variables.
- Add authentication and per-user data isolation before exposing this server publicly.
- Use HTTPS, a restrictive CORS policy, rate limiting, request logging, and abuse controls.
- Keep screen capture user-initiated, visibly active, and immediately stoppable.
- Do not implement unattended actions for payments, deletion, publishing, or account/security changes; require explicit confirmation.
- The local chat history is stored in browser localStorage and is not encrypted or synchronized.

## Usage and availability

NOVA itself has no coin or credit system and does not enforce an eight-hour session limit. Continuous availability depends on the phone/browser, the machine running the app, the model server, network connection, and hosting uptime. Local inference avoids paid model API credits but uses the host machine's CPU/GPU/RAM and electricity.
