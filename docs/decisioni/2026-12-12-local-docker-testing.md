# Standard local Docker previews and shared agent guidance (2026-12-12)

- `CLAUDE.md` remains the standalone guide for Claude. `AGENTS.md` carries the repository conventions for other agents. Both point to the same preview runbook.
- Manual previews build the checkout under test using the standard self-hosted Compose setup, with a separate project and a loopback port.
- The operator provisions a test account through self-hosted authentication, verifies the browser flow, and hands over the running preview and temporary credentials. Cleanup preserves the preview data by default.
