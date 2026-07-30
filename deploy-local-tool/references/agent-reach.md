# Agent-Reach — Installation & Usage

## What it is

Python CLI + library that gives AI agents read/search access to 13 internet platforms. GitHub trending #1.

- GitHub: `Panniantong/Agent-Reach` (version 1.5.0)
- License: MIT
- Python 3.10+

## Installation

```bash
git clone https://github.com/Panniantong/Agent-Reach.git
cd Agent-Reach
pip install -e .
```

## Usage

```bash
# Check status of all channels
python3 -m agent_reach.cli doctor

# Auto-configure
python3 -m agent_reach.cli install --env=auto
```

## Supported platforms

| Platform | Ready to use | Needs config |
|----------|-------------|--------------|
| 🌐 Any webpage | ✅ | — |
| 📺 YouTube (subtitles) | ✅ | — |
| 📡 RSS/Atom | ✅ | — |
| 📦 GitHub (public) | ⚙️ | Install `gh` CLI |
| 🐦 Twitter/X | ⚙️ | Cookie config |
| 📺 Bilibili | ⚙️ | Install `bili-cli` |
| 🔍 Web search | ⚙️ | Install `mcporter` |
| 📕 Xiaohongshu | ⚙️ | Cookie config |
| 🎙️ Xiaoyuzhou | ⚙️ | Cookie config |
| 📈 Xueqiu | ⚙️ | Cookie config |
| 💼 LinkedIn | ⚙️ | Cookie config |
| 📺 Reddit | ⚙️ | Cookie config |
| 📺 Dailymotion | ⚙️ | Cookie config |

## Skill file installed

After install, skill is available at: `/root/.agents/skills/agent-reach`

## Pitfalls

1. **yt-dlp needs JS runtime** — Run: `mkdir -p ~/.config/yt-dlp && echo '--js-runtimes node' >> ~/.config/yt-dlp/config`
2. **GitHub needs gh CLI** — Install: `apt install gh` or `brew install gh`
3. **Cookie-based auth** — Use Cookie-Editor browser export method only, no QR scan
4. **XHS login** — Cookie-Editor browser export only (QR will hang)
5. **Web search needs mcporter** — `npm install -g mcporter && mcporter config add exa https://mcp.exa.ai/mcp`
