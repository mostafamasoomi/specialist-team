# Batch Skill Installation from GitHub Repos

Reusable workflow for installing skills from multiple GitHub repos onto Hermes bots.

## When to use
User provides a list of GitHub repos containing skills (SKILL.md files) to install across one or more Hermes instances.

## Workflow

### 1. Clone repos (shallow)
```bash
mkdir -p /root/hermes-skills-batch/repos && cd /root/hermes-skills-batch/repos
# For each repo:
git clone --depth 1 "https://github.com/OWNER/REPO.git" "REPO"
```

### 2. Extract SKILL.md with fallback chain
Many repos don't have a root `SKILL.md`. Use this priority:
1. `SKILL.md` (root)
2. `skills/SKILL.md`
3. `.claude/skills/SKILL.md`
4. `.agents/skills/SKILL.md`
5. First `SKILL.md` found via `find`
6. Fallback files (in order): `AGENTS.md` → `CLAUDE.md` → `AGENT.md` → `README.md`

Python script pattern:
```python
def find_main_skill(repo_dir):
    candidates = [
        repo_dir / "SKILL.md",
        repo_dir / "skills" / "SKILL.md",
        repo_dir / ".claude" / "skills" / "SKILL.md",
        repo_dir / ".agents" / "skills" / "SKILL.md",
    ]
    for c in candidates:
        if c.exists(): return c
    for f in repo_dir.rglob("SKILL.md"):
        return f
    # Fallback to other agent files
    for name in ["AGENTS.md", "CLAUDE.md", "AGENT.md", "README.md"]:
        f = repo_dir / name
        if f.exists(): return f
    return None
```

### 3. Install to Hermes skills directory
Target structure: `~/.hermes/skills/{category}/{skill-name}/SKILL.md`

Also copy `references/` directory if it exists alongside the SKILL.md.

### 4. Sync to remote bots
```bash
# rsync not always available — use tar+scp
cd /root/.hermes && tar czf /tmp/skills-batch.tar.gz skills/
scp -P PORT /tmp/skills-batch.tar.gz root@REMOTE:/tmp/
ssh -p PORT root@REMOTE "cd /root/.hermes && tar xzf /tmp/skills-batch.tar.gz"
```

### 5. Verify
```bash
find ~/.hermes/skills -name "SKILL.md" -type f | wc -l
ls -d ~/.hermes/skills/*/
```

## Pitfalls
- **Curated collections** (repos with 100s/1000s of SKILL.md files like `agentic-awesome-skills`): install only the main/root SKILL.md, not every sub-skill.
- **Frameworks** (autogen, crewAI, langgraph, etc.): usually have no SKILL.md — use README.md/AGENTS.md as the skill file.
- **Duplicate repo names**: if two repos map to different skills (e.g. `agent-skills` for both addyosmani and WordPress), use distinct target skill names.
- **config.yaml guardrail**: raw `patch`/`write_file` on `~/.hermes/config.yaml` is refused. Use `hermes config set` for config changes, not the skills directory.
