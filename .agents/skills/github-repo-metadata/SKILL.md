---
name: github-repo-metadata
description: >-
  Inspect and update a GitHub repository's About metadata (description,
  homepage URL, and topics) from README.md, package.json, and project.yaml
  using the GitHub CLI (gh). Use when a repository has an empty or outdated
  GitHub description, before making a repo public, or when onboarding a new
  arctic-ai-ry project repo.
---

# GitHub Repository Metadata

Keep every `arctic-ai-ry` repository's GitHub **About** panel accurate so
volunteers, reviewers (e.g., GitHub for Nonprofits), and partners immediately
understand what the repo does.

## Steps

1. **Inspect current GitHub metadata:**

   ```bash
   gh repo view <owner>/<repo> --json name,description,homepageUrl,repositoryTopics
   ```

2. **Draft metadata from local repo sources:**
   Read `README.md`, `package.json` (if present), and `project.yaml` (if
   present) to propose:
   - **Description:** 1 clear sentence, plain English, ideally under 120
     characters (max 350). No secrets, no internal-only jargon.
   - **Homepage URL:** Optional public URL (e.g., `https://arcai.fi` or GitHub
     Pages URL if deployed).
   - **Topics:** 3–8 lowercase hyphenated tags (e.g., `arctic-ai`, `nonprofit`,
     `design-tokens`, `starter-template`, `typescript`). Include `project.yaml`
     `tags` when relevant.

3. **Confirm before writing (Human-in-the-Loop):**
   Show the exact proposed `description`, `homepage`, and `topics` to the user
   and get confirmation before running `gh repo edit`.

4. **Apply via `gh repo edit`:**

   ```bash
   gh repo edit <owner>/<repo> \
     --description "<description>" \
     --homepage "<url-if-applicable>" \
     --add-topic topic-one \
     --add-topic topic-two
   ```

   _(Omit `--homepage` if no public URL applies. Use `--remove-topic <name>` to
   clean up stale topics. On Windows with `gh.cmd`, keep `--description` strictly
   single-line because `cmd.exe` batch wrappers truncate multi-line arguments at
   the first newline.)_

5. **Verify the update:**

   ```bash
   gh repo view <owner>/<repo> --json name,description,homepageUrl,repositoryTopics
   ```
