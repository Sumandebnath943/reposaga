# RepoSaga — Explain It Like My Repo

Turn any Git repository into an illustrated **graphic-novel comic book**, powered by a **cel-shaded Procedural SVG Comic Engine** + optional **Free AI Comic Writer** (OpenRouter `:free`, Cloudflare Workers AI, or local Ollama).

- **Live Web App (GitHub Pages):** https://sumandebnath943.github.io/reposaga/ *(paste any public `owner/repo` right in the browser!)*
- **Local Mode (Private/Local Repos + `.env`):**

```powershell
cd D:\project\reposaga
node bin/reposaga.mjs
```

## Using Your Free OpenRouter API Key (`.env`)
1. Open `D:\project\reposaga\.env` (already gitignored so your key is never pushed).
2. Paste your key:
   ```env
   OPENROUTER_API_KEY=sk-or-v1-your-key-here
   OPENROUTER_MODEL=openrouter/free
   ```
3. Click **✨ AI Writer → ✨ Script Comic with AI** in the app (no server restart needed!).

On GitHub Pages, you can also paste your OpenRouter key directly in the **✨ AI Writer** modal (saved only in your browser's `localStorage`).
