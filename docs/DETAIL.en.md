![Compact memory tool cards in the conversation trajectory alongside live recalls and session/project memories in the right sidebar](preview.en.svg)

### Three-tier isolation without cross-project bleed

Memories are organized into **Personal, Project, and Session** tiers bound directly to DSH workspaces and sessions. Long-term preferences live in Personal, repository conventions stay isolated per project, and in-flight context plus L3 session summaries stay with the session. Subagents inherit their lead session’s memory without polluting sibling sessions, and any sensitive repository can be opted out with **Don’t remember this project** right from Settings or the sidebar.

### Transparent recall and token accounting

Before each turn, relevant memories are recalled via semantic search with cached lexical fallback and logged for inspection:

- **Right-sidebar Memory pane**: shows the **Latest recall** live during chat—matched items, raw injected block, heuristic `Referenced` indicators, L3 session summaries, and segmented Session / Project views with inline filtering.
- **Custom trajectory tool cards**: calls to all 7 memory tools (`memory_search`, `memory_add`, `memory_list`, `memory_update`, `memory_delete`, `memory_stats`, `memory_forget`) render as compact expandable summaries instead of raw JSON.
- **Settings > Memory**: inspect your distilled profile and three-tier records, check **Why recalled** on injected items, and track 7-day recall and SDK-measured write tokens with clickable daily bar charts.

### Decoupled engine, flexible embeddings, and reversible control

Memory extraction is decoupled from your primary chat model: pin a fast or low-cost model under **Memory engine**, disable thinking mode, and switch `max_tokens` / `max_completion_tokens` when needed. Embeddings run locally on built-in 384-dim ONNX by default (zero config, offline), or connect to any OpenAI-compatible remote Embedding endpoint with dimension-isolated storage.

Single-item deletion offers a 5-second undo bar; **Forget permanently** records a text hash so background promotion will not bring removed facts back. Under **Data & sync**, lossless snapshots export and restore IDs, layers, and original vectors without re-embedding.

### Standalone out of the box, or MemHub bridge when paired

In standalone mode everything stays local under `~/.dsh/integrations/hy-memory/` with no external app required; the first launch prepares an isolated Python environment and local embedding model (removable in one click under **Data & sync**). When a paired MemHub runtime is detected, the plugin automatically switches to a lightweight recall-only bridge to avoid duplicate writes, and you can explicitly pin either mode at any time.
