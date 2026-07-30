# codebase-memory-mcp — Installation & Usage

## What it is

Open-source MCP server that converts codebases into a knowledge graph. AI coding agents query project structure directly instead of reading files file-by-file. Claims ~10x token reduction (120x in specific scenarios).

- GitHub: `DeusData/codebase-memory-mcp` (18k+ stars)
- License: MIT
- arXiv paper: 2603.27277

## Installation

```bash
# One-line install
curl -fsSL https://raw.githubusercontent.com/DeusData/codebase-memory-mcp/main/install.sh | bash

# With graph visualization UI
curl -fsSL https://raw.githubusercontent.com/DeusData/codebase-memory-mcp/main/install.sh | bash -s -- --ui

# Verify
codebase-memory-mcp --version
```

## Usage

### Index a project

```bash
cd /path/to/project
codebase-memory-mcp cli index_repository '{"repo_path": "/path/to/project"}'
```

### Query architecture

```bash
codebase-memory-mcp cli get_architecture '{"project": "project-name", "aspects": ["all"]}'
```

### Search graph

```bash
codebase-memory-mcp cli search_graph '{"project": "project-name", "name_pattern": ".*Handler.*"}'
```

### List projects

```bash
codebase-memory-mcp cli list_projects
```

## Output format

```json
{
  "project": "root-freellmapi",
  "status": "indexed",
  "nodes": 4191,
  "edges": 8570,
  "excluded": {"dirs": [".git", "node_modules"], "count": 7}
}
```

## Supported agents (auto-detected)

Claude Code, Codex CLI, Gemini CLI, Zed, OpenCode, Antigravity, Aider, KiloCode, VS Code, OpenClaw, Kiro

## Features

- 158 languages via tree-sitter
- Hybrid LSP for Python, TypeScript, PHP, C#, Go, C, C++, Java, Kotlin, Rust
- Cypher-like queries: `MATCH (f:Function)-[:CALLS]->(g) WHERE f.name = 'main' RETURN g.name`
- Dead code detection
- Cross-service HTTP linking
- Git diff impact mapping
- Semantic search with bundled embeddings (no API key needed)

## Pitfalls

1. **Project name format** — Use the project name from `list_projects`, not the directory name. It replaces `/` with `-`.
2. **First call needs project parameter** — `get_architecture` requires `{"project": "name", "aspects": ["all"]}`.
3. **Large repos take time** — Linux kernel (28M LOC) takes ~3 minutes. Normal repos index in seconds.
4. **node_modules excluded by default** — Don't worry about large dependency dirs.
5. **Graph visualization** — Use `--ui=true --port=9749` for visual exploration at localhost:9749.
