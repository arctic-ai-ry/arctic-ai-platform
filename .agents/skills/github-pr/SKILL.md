---
name: github-pr
description: >-
  Create and update GitHub Pull Requests reliably across macOS, Linux, and
  Windows using the GitHub CLI (gh). Use whenever creating or editing a PR
  title/body or updating a PR summary after follow-up commits in arctic-ai-ry
  repositories.
---

# GitHub Pull Request Updates

Keep PR descriptions accurate and avoid shell or CLI-wrapper quoting/newline
issues across macOS, Linux, and Windows.

## Rules

1. **Always use `--body-file` for multi-line PR descriptions:**
   Write the Markdown body to a temporary file (e.g., `/tmp/pr-body.md` or a
   scratch file) and pass `--body-file` instead of an inline multi-line
   `--body` string. This works identically on macOS, Linux, and Windows (and
   avoids quoting/newline truncation in batch wrappers such as `gh.cmd`):

   ```bash
   gh pr create -R <owner>/<repo> --base main --head <branch> --title "<title>" --body-file "<path-to-body.md>"
   gh pr edit <number> -R <owner>/<repo> --body-file "<path-to-body.md>"
   ```

2. **Always verify the live PR body after creating or editing:**

   ```bash
   gh pr view <number> -R <owner>/<repo> --json title,body --jq '.body'
   ```

3. **Keep the PR summary in sync** when follow-up commits add features,
   refactors, or test count changes before squash-merging.
