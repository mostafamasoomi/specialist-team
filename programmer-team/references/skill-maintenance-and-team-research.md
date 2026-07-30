# Programmer-team skill maintenance note

## Proven repair pattern

A broad partial patch accidentally inserted patch markers and frontmatter into `SKILL.md` files. Repair sequence:

1. Read each affected file fully.
2. Replace complete file content with one clean frontmatter block and body.
3. Remove obsolete flat persona directory only after independent skill directories exist.
4. Validate every `SKILL.md`: byte-zero `---`, closing frontmatter delimiter, required `name` and `description`, size limit.
5. Run `hermes skills list --source local --enabled-only` and inspect every target skill.

## Reusable research pattern

For agent-team design, compare at least one production-grade skill pack and one multi-agent template. Useful durable findings:

- Personas should own one perspective and one output format.
- User or command layer orchestrates; personas should not act as router personas.
- Parallel fan-out fits independent reports; dependency-bound implementation needs sequential handoff.
- Verification must be independent; green build alone is not acceptance.

References consulted during session:
- `https://github.com/addyosmani/agent-skills`
- `https://github.com/alirezarezvani/claude-skills`
- `https://github.com/syahiidkamil/Software-Engineer-AI-Agent-Atlas`
