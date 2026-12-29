---
name: github-pr
description: >-
  Create and update GitHub Pull Requests safely across Windows and POSIX using
  the GitHub CLI (gh). Use whenever creating or editing a PR title/body or
  updating a PR summary after follow-up commits in arctic-ai-ry repositories.
---

# GitHub Pull Request Updates

Keep PR descriptions accurate and avoid Windows `gh.cmd` multi-line argument
truncation.

## Rules

1. **Always use `--body-file` for multi-line PR descriptions:**
   On Windows, passing a multi-line string to `--body "..."` through `gh.cmd`
   truncates the body at the first newline. Write the Markdown body to a
   temporary file (e.g., scratch dir or `$env:TEMP\pr-body.md`) and pass
   `--body-file`:

   ```powershell
   gh pr create -R <owner>/<repo> --base main --head <branch> --title "<title>" --body-file "<path-to-body.md>"
   gh pr edit <number> -R <owner>/<repo> --body-file "<path-to-body.md>"
   ```

2. **Always verify the live PR body after creating or editing:**

   ```bash
   gh pr view <number> -R <owner>/<repo> --json title,body --jq '.body'
   ```

3. **Keep the PR summary in sync** when follow-up commits add features,
   refactors, or test count changes before squash-merging.
