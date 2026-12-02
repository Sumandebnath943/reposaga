# RepoSaga — Explain It Like My Repo

Turn any local Git repository into an interactive **indie comic book & timeline**, powered by a **100% free, offline Procedural SVG Comic Art Engine** (zero API keys, zero npm dependencies).

## Quick Start

```powershell
# Launch the interactive web app (starts with a rich sample chronicle, and lets you load any local repo)
node bin/reposaga.mjs

# Preload a specific local Git repository
node bin/reposaga.mjs C:\path\to\your-repo

# Export a single self-contained offline HTML comic book
node bin/reposaga.mjs C:\path\to\your-repo --export my-repo-saga.html
```

## What It Generates (100% Locally)
- **Chapters / Acts**: Automatically segments commit history by release tags, quiet gaps, and activity bursts.
- **Procedural Comic Scenes**: 8 data-driven SVG comic scenes (*Genesis*, *Refactor Storm*, *Bug Boss Fight*, *Mass Deletion Thanos-Snap*, *Midnight Oil*, *Revert Plot Twist*, *Milestone Release*, *Momentum Beat*).
- **File Characters & Arcs**: Every top file becomes a deterministic illustrated mascot with dynamic traits (Protagonist Crown, Battle-Scarred Band-Aids, Night Owl Coffee Mug, Fallen Hero Ghost Halo).
- **Inseparable Duos**: Co-change coupling bonds showing which files always change together.
- **3 Visual Themes**: *Indie Zine*, *Manga Noir*, and *Cyber Verse*.
- **One-Click Standalone HTML Export**: Share your repo's comic book as a single offline `.html` file.
