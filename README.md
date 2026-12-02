# RepoSaga — Explain It Like My Repo

Turn any local Git repository into a printed-style **interactive comic book & timeline**, powered by a **cel-shaded Procedural SVG Comic Art Engine** + optional **Free AI Comic Writer** (OpenRouter `:free`, Cloudflare Workers AI, or 100% local Ollama).

## Quick Start

```powershell
cd D:\project\reposaga

# Launch the interactive comic app (http://127.0.0.1:4173)
node bin/reposaga.mjs

# Preload a specific local Git repository
node bin/reposaga.mjs D:\path\to\your-repo

# Export a single self-contained offline HTML comic book
node bin/reposaga.mjs D:\path\to\your-repo --export my-repo-saga.html
```

## Optional Free AI Comic Writer
Click **✨ AI Writer** in the top toolbar to connect a free AI scriptwriter that reads your actual commit history and writes custom comic titles, narrator boxes, two-character banter, SFX, and character bios:
- **OpenRouter (`:free`)**: 50 free requests/day, no credit card needed (`openrouter/free`, `meta-llama/llama-3.3-70b-instruct:free`, `qwen/qwen3-coder:free`).
- **Cloudflare Workers AI**: 10,000 free Neurons/day (`@cf/meta/llama-3.3-70b-instruct-fp8-fast`).
- **Ollama (Local & Unlimited)**: Runs locally on `http://127.0.0.1:11434/v1` with zero API keys.
- **Custom OpenAI-Compatible Endpoint**: Works with LM Studio, vLLM, or any OpenAI-format API.
