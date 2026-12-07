# Development Process

How this project is built: an agent-driven workflow using Claude Code, with
a human setting direction, approving changes, and verifying results.

---

## Workflow at a glance

Every feature follows the same loop:

1. **Spec.** Product and design decisions are worked out first, in a separate
   planning conversation, and written up as a phase spec
   (e.g. `phase2-1-spec.md`).
2. **Handoff.** The spec is turned into a handoff document for the build
   session (e.g. `phase2-1a-handoff.md`): scope, constraints, files to touch,
   and explicit acceptance checks.
3. **Build.** Claude Code proposes a plan, the plan is reviewed, and only then
   does it write code. Each step (reads, edits, commands, commits) is
   approved as it runs.
4. **Verify.** Every change is checked by hand against the handoff's
   acceptance criteria before it is considered done. Bugs that are not worth
   fixing now go to `phase2-backlog.md` instead of being half-fixed.
5. **Document.** `CLAUDE.md` is kept current so any new session starts with
   accurate project context.

### Agent roles

The project uses separate Claude sessions for separate jobs:

- **Builder:** Claude Code in the repo, writing and committing code.
- **Researcher:** a planning session studying how slide decks are designed
  and used, feeding product decisions.
- **Skeptic:** a review session that challenges design and architecture
  decisions before they are committed to.

Adversarial QA tests are written to break things on purpose: unusual widget
layouts, edge-case content, and checks that edits and state persist across
reloads instead of silently disappearing.

---

## Working with Claude Code

### Starting a session

1. Open a terminal in the repo root and run `claude`. It reads `CLAUDE.md`
   automatically.
2. For phase work, point it at the relevant spec and handoff documents.
3. For anything non-trivial, ask for a plan before any code is written.
   Review the plan, then authorize execution.
4. Watch commit messages and intervene if they are vague.
5. End the session cleanly with `/exit`.

Re-running `/init` occasionally regenerates `CLAUDE.md` from the current
codebase. Diff it against the existing file and keep what is still accurate.

### Permissions

The default is approve-each-step: every read, edit, and command is shown
before it runs.

- For routine sessions, file edits can be auto-approved for the session.
  Commands and pushes still require approval.
- Never auto-approve `git push`, `git reset --hard`, `rm`, or anything that
  rewrites history.
- If the agent does something unexpected, stop it (`Ctrl+C` or `/exit`) and
  restart. Permissions reset per session.

---

## Git conventions

- **Branching:** solo project, so work happens on `main`. Feature branches
  will be introduced if collaborators join.
- **Commits:** one logical change per commit, with a descriptive message
  tied to the phase it belongs to (e.g. "Phase 2.1a: pass slide context
  into widget generation prompt").

### Recovering from mistakes

| Situation | Command |
| --- | --- |
| Undo last commit, keep changes (not pushed) | `git reset --soft HEAD~1` |
| Undo a pushed commit safely | `git revert <hash>` then `git push` |
| Set aside uncommitted work | `git stash` / `git stash pop` |

Prefer `git revert` over force-pushing. If history must be rewritten, use
`git push --force-with-lease`, never `--force`.

---

## Secrets

`.env`, `.env.local`, and `.env.*.local` are gitignored and hold the
Anthropic API key when the API provider is enabled. Add any new
secret-bearing file to `.gitignore` before staging anything. A committed
secret is treated as leaked: revoke and rotate it, don't just delete the file.

---

## Deliberately not set up (yet)

- **CI/CD and deployment:** deliverables are exported as standalone HTML,
  not deployed.
- **Automated tests and linting:** verification is manual against each
  handoff's acceptance checks.
- **Pull requests and branch protection:** solo project.

Each of these gets added when there is a concrete reason, not because
"real projects have them."
