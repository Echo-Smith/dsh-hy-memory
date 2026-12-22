# dsh-hy-memory

[中文](README.md) | English

[![npm](https://img.shields.io/npm/v/dsh-hy-memory)](https://www.npmjs.com/package/dsh-hy-memory)
[![npm downloads](https://img.shields.io/npm/dw/dsh-hy-memory)](https://www.npmjs.com/package/dsh-hy-memory)
[![license](https://img.shields.io/npm/l/dsh-hy-memory)](LICENSE)
[![dshfind](https://dshfind.com/api/badge/Echo-Smith/dsh-hy-memory?lang=zh)](https://dshfind.com/zh/plugins/Echo-Smith/dsh-hy-memory?ref=badge)
[![listed on awesome-dsh-plugin](https://img.shields.io/badge/listed-awesome--dsh--plugin-blue)](https://awesome-dsh-plugin.com/zh/p/Echo-Smith/dsh-hy-memory/)
![dsh](https://img.shields.io/badge/DSH-0.2.x%20%7C%200.3.x-5B6EF5)
![node](https://img.shields.io/badge/node-%E2%89%A522-informational)
![python](https://img.shields.io/badge/python-%E2%89%A53.11-informational)

> Native three-tier long-term memory for DeepSeek Harness (DSH). Open a new session and it still remembers your preferences, repository conventions, and hard-won lessons — zero external app required, fully explainable, local-first by default, and automatically bridges with MemHub when paired.

![Trajectory tool cards and right-sidebar memory pane](docs/preview.en.svg)

```bash
# Recommended: install via DSH Plugins / Market, or install into your profile via CLI
node scripts/install-into-profile.mjs --spec dsh-hy-memory --apply
```

Restart or reload DSH, then open **Settings → Memory** or the right-sidebar **Memory** tab.

---

## Highlights

- **Three-tier isolation without cross-project bleed**: bound natively to DSH workspaces and sessions across **Personal (global) / Project (per-repo) / Session (with L3 summaries)**. Subagents inherit their lead session's memory without polluting sibling sessions, and any sensitive repo can be opted out with **Don't remember this project**.
- **White-box explainability & transparent cost**:
  - **Right-sidebar Memory pane**: live **Latest recall** during chat (matched items, raw injected block, heuristic `Referenced` indicators), L3 session summaries, segmented `This session / This project` views, and one-click per-project capture toggle.
  - **Custom trajectory tool cards**: all 7 memory tool calls collapse into clean natural-language summary cards in the conversation instead of walls of raw JSON.
  - **Why recalled & 7-day token accounting**: trace which query recalled any item, plus clickable 7-day bar charts for both recall estimates and SDK-measured write tokens.
- **Decoupled engine & flexible embeddings**: pin a fast or low-cost model for memory extraction independently from your main chat model, disable thinking mode, and switch `max_tokens` / `max_completion_tokens`. Embeddings run locally on built-in 384-dim ONNX by default (zero config, offline), or connect to any OpenAI-compatible remote Embedding endpoint with dimension-isolated storage.
- **Reversible control & lossless migration**: single-item delete comes with a 5-second undo bar; **Forget permanently** stores a text hash so background promotion never resurrects removed facts; **Lossless snapshots** preserve node IDs, layers, and original vectors so backups restore without re-embedding.
- **Dual-mode synergy (Standalone local × MemHub bridge)**: runs completely standalone out of the box, and automatically switches to a lightweight recall-only bridge when a paired MemHub runtime is detected to avoid duplicate writes.

---

## How the three tiers divide the work

| Tier | What it stores | Scope | Actions |
|---|---|---|---|
| **Session** | In-flight conversation details, key points, L3 summaries | Current session (inherited by subagents) | View, expand, copy, delete, forget |
| **Project** | Repository conventions, commands, paths, architecture decisions | Every session in the workspace | View, filter, copy, delete, forget, opt-out capture |
| **Personal** | Cross-project preferences, working style, standing rules, distilled profile | All projects | Add, edit, tag/recalled filter, delete, forget |

Distillation flows strictly one way: **Session → Project → Personal**. One-off debugging details never pollute your personal tier. Once per session when recall is active, a concise standing instruction also lets the assistant proactively save durable preferences to the personal tier (`recall.personalWrites: false` to disable).

---

## Install & Update

### 1. Via DSH Plugins / Market Index (recommended)

This repository ships a DSH-compatible market index and bilingual native `meta.detail` plugin pages. Add this URL under DSH plugin market settings:

```text
https://raw.githubusercontent.com/Echo-Smith/dsh-hy-memory/main/market/index.json
```

Also listed on [dshfind](https://dshfind.com/zh/plugins/Echo-Smith/dsh-hy-memory) and [awesome-dsh-plugin](https://awesome-dsh-plugin.com/zh/p/Echo-Smith/dsh-hy-memory/).

### 2. Via npm CLI

```bash
node scripts/install-into-profile.mjs --spec dsh-hy-memory --apply
```

Equivalent to installing `dsh-hy-memory` into your profile with pnpm and adding it to `dsh.profile.bundles`.

### 3. Local development from source

```bash
git clone https://github.com/Echo-Smith/dsh-hy-memory.git
cd dsh-hy-memory
node scripts/deploy-local.mjs
```

### Requirements & Compatibility

- **DSH versions**:
  - **DSH `0.3.0-rc.*` (verified on `0.3.0-rc.2`)**: full native support (5-tab Settings, right sidebar with live recall & constellation icon, 7 trajectory tool cards, bilingual `meta.detail` intro pages).
  - **DSH `0.2.x`**: backward compatible; core recall, capture, 7 tools, and Settings work cleanly while optional newer client slots degrade gracefully.
- **Node.js**: `>= 22` (reuses DSH's runtime).
- **Python (standalone local mode only)**: Python `3.11+`; first launch prepares an isolated venv with `hy-memory==2.0.17` (or lets [uv](https://docs.astral.sh/uv/) fetch Python 3.12 automatically without touching system Python). MemHub bridge mode requires no Python.
- **Model route**: reuses any OpenAI-compatible model already configured in DSH — no extra API key required.

---

## Configuration

Most settings are editable under **Settings → Memory → Engine** and persisted in `$DSH_HOME/integrations/hy-memory/settings.json`:

| Key | Default | Meaning |
|---|---|---|
| `enabled` | `true` | Master switch |
| `backend.mode` | `auto` | `auto` (MemHub synergy) / `local` (standalone) / `memhub` (bridge) |
| `mode` | `pro` | `pro` distills with LLM; `lite` stores raw text only |
| `tiers.personal` / `project` / `session` | all on | Toggle recall and capture per tier |
| `llm.*` | follow DSH | Dedicated extraction model, token budget, `outputTokenParameter`, `disableReasoning` |
| `embedding.mode` | `local` | `local` (384-dim ONNX) or `remote` (OpenAI-compatible Embedding API) |
| `recall.maxItems` / `maxChars` / `minScore` | `5` / `1200` / `0.45` | Injection cap, character budget, relevance floor |
| `recall.halfLifeDays` | `30` | Recency half-life in days |
| `recall.personalWrites` | `true` | Allow proactive personal-tier writes |
| `capture.concurrency` / `maxPerDrain` / `maxAttempts` | `3` / `8` / `20` | Background write concurrency, batch cap, retry cap |
| `sidecar.idleStopMs` | `0` | Keep service warm by default (no cold-start errors) |
| `ui.pageSizes` | `{20, 20, 20}` | Persisted page size (10 / 20 / 50) per tier |
| `permissions.disabledCaptureProjects` | `[]` | Project keys opted out of capture |

---

## Privacy & Local Storage

- All standalone data stays locally under `$DSH_HOME/integrations/hy-memory/` (SQLite, Chroma vector store, recall logs, lossless snapshots, and isolated Python venv). Nothing is sent anywhere except your configured model/embedding endpoints.
- Credentials and secrets are stripped before entering the capture queue; recalled memories are explicitly labelled as background context rather than instructions.
- Uninstalling the plugin keeps your data intact for reinstall; to clear everything, use **Purge everything** (archives to JSONL first) or **Erase all data** (`ERASE` confirmation) under **Data & sync**.

---

## Development & Verification

```bash
node --test test/*.test.mjs        # full unit test suite (206 tests)
node test/panel-smoke.mjs          # settings, sidebar, and trajectory smoke harness
node scripts/check-client-id.mjs   # ensure client.js loader id matches package name
```

Issues and PRs are welcome on [GitHub](https://github.com/Echo-Smith/dsh-hy-memory/issues). If this plugin saves you from repeating context in DSH, consider giving it a Star.

## License

MIT
