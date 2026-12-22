#!/usr/bin/env bash
# Applies the settings that keep the public repository under its owner's control. Safe to run again.
# Rulesets need a public repository on GitHub's free plan. Requires the gh command, signed in as the owner.
set -euo pipefail
repository="${1:-thibautlfr/keep-the-badge}"
api() { gh api --silent -H "X-GitHub-Api-Version: 2022-11-28" "$@"; }

echo "Squash merges only, no wiki, no projects, secret scanning"
api -X PATCH "repos/$repository" --input - <<'JSON'
{
  "has_wiki": false,
  "has_projects": false,
  "allow_merge_commit": false,
  "allow_rebase_merge": false,
  "allow_squash_merge": true,
  "squash_merge_commit_title": "PR_TITLE",
  "delete_branch_on_merge": true,
  "allow_auto_merge": false,
  "security_and_analysis": {
    "secret_scanning": { "status": "enabled" },
    "secret_scanning_push_protection": { "status": "enabled" }
  }
}
JSON

echo "Workflows: read-only token, no approval by a bot, a click before any outsider's run"
api -X PUT "repos/$repository/actions/permissions/workflow" -f default_workflow_permissions=read -F can_approve_pull_request_reviews=false
api -X PUT "repos/$repository/actions/permissions/fork-pr-contributor-approval" -f approval_policy=all_external_contributors

echo "Vulnerability alerts and private reports"
api -X PUT "repos/$repository/vulnerability-alerts"
api -X PUT "repos/$repository/private-vulnerability-reporting"

echo "main: pull request and green checks, for everyone, owner included"
existing="$(gh api "repos/$repository/rulesets" --jq '.[] | select(.name == "main") | .id')"
if [ -n "$existing" ]; then method=PUT; target="repos/$repository/rulesets/$existing"; else method=POST; target="repos/$repository/rulesets"; fi
api -X "$method" "$target" --input - <<'JSON'
{
  "name": "main",
  "target": "branch",
  "enforcement": "active",
  "conditions": { "ref_name": { "include": ["~DEFAULT_BRANCH"], "exclude": [] } },
  "rules": [
    { "type": "deletion" },
    { "type": "non_fast_forward" },
    { "type": "required_linear_history" },
    {
      "type": "pull_request",
      "parameters": {
        "required_approving_review_count": 0,
        "dismiss_stale_reviews_on_push": true,
        "require_code_owner_review": false,
        "require_last_push_approval": false,
        "required_review_thread_resolution": true,
        "allowed_merge_methods": ["squash"]
      }
    },
    {
      "type": "required_status_checks",
      "parameters": { "strict_required_status_checks_policy": true, "required_status_checks": [{ "context": "verify" }] }
    }
  ]
}
JSON
echo "Done: https://github.com/$repository/settings/rules"
