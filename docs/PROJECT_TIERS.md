# Project Tiers & Lifecycle (`project.yaml`)

Project momentum dies when every course prototype or hackathon build faces enterprise review gates. At the same time, public demos and live deployments need clear ownership and cost caps. Arctic AI Association uses **two lightweight tiers**.

## Tier Comparison

| Control                        | `sandbox` (Pilot / Prototype)                   | `published` (Live / Maintained)                            |
| ------------------------------ | ----------------------------------------------- | ---------------------------------------------------------- |
| **Goal**                       | Fast exploration, hackathons, proofs of concept | Public demos, partner pilots, ongoing tools                |
| **Automated CI & secret scan** | Required                                        | Required                                                   |
| **PR review requirement**      | Self-merge allowed once CI passes               | At least 1 approving review (`CODEOWNERS`)                 |
| **Protected `main` branch**    | Recommended                                     | Required                                                   |
| **Named maintainer**           | 1 owner                                         | 1 primary owner + 1 backup                                 |
| **Data rule**                  | Synthetic/anonymized only                       | Synthetic or approved privacy review; train-on-data OFF    |
| **API keys & FinOps**          | Local BYOK only (no hosted secrets)             | Dedicated project key, hard monthly cap, usage logs        |
| **Live LLM evals**             | Local BYOK only                                 | Optional `workflow_dispatch` / `main`-only with capped key |
| **Review cadence**             | Every 6 months                                  | Every 6 months                                             |

## `project.yaml` Schema

Place a `project.yaml` file at the root of every project repository:

```yaml
name: example-project
owner: '@your-github-handle'
backup_owner: '' # Required when tier is "published"
tier: sandbox # sandbox | published
status: active # active | paused | archived
review_date: '2027-06-27' # Next 6-month check-in date (YYYY-MM-DD)
spec: SPEC.md
tags:
  - prototype
```

### Field Definitions

- `name`: Repository / project slug.
- `owner`: Primary GitHub handle responsible for issues and Dependabot PRs.
- `backup_owner`: Second maintainer required before promoting to `published`.
- `tier`: `sandbox` or `published`.
- `status`: `active`, `paused`, or `archived`.
- `review_date`: Next check-in date (default: 6 months from creation or last review).
- `spec`: Path to the project's spec file (typically `SPEC.md`).
- `tags`: Optional lowercase labels for discovery and future dashboard filtering.

## Archiving Policy (Every 6 Months)

To prevent stale repos from generating endless Dependabot and security alert noise:

1. Check `review_date` twice a year (e.g., June and December).
2. If a `sandbox` project has no active owner or commits for 6 months, set `status: archived` and archive the repository on GitHub (read-only).
3. Before archiving a `published` project, revoke its project-specific API keys and disable hosted deployments.
4. Archived repos remain visible as historical references and can be unarchived at any time if a new maintainer picks them up.
