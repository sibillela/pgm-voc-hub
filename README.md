# Product Development & Voice of Customer Hub (ProductIQ)

A demo "source of truth" for a product development program with the voice of the customer built in. It shows how a Technical Program Manager connects what customers say to what ships, runs launches to a go/no-go standard, and proves outcomes.

**Live:** https://sibillela.github.io/pgm-voc-hub/ · companion demo: [Security Program Hub](https://sibillela.github.io/sec-pgm-hub/)

**All data is sample data for a hypothetical company (Northwind Cloud).**

## What's inside

| Page | What it answers |
|---|---|
| Product Health Check | Where the launch portfolio stands, what needs leadership this week, what customer value has shipped |
| Product Strategy & Planning | Strategic bets, OKRs, how research and customer asks shaped the plan, partner engagement, reporting cadence |
| Launch Roadmap | Gantt view with milestones, slips, dependencies and program gates |
| Launch Readiness | Go / no-go readiness for every alpha, beta and GA gate against nine launch criteria |
| Pgm Risks & Dependencies | RAID log, heat map, cross-team dependency map, escalation path, program signals |
| Decision Log | Decisions with Driver / Approver / Requester / Consulted roles |
| Voice of Customer | Summary, top asks & themes, NPS & CSAT, customer escalations, "you asked, we shipped" traceability |
| Experimentation Hub | A/B tests with hypothesis, primary and guardrail metrics, result and impact |
| Adoption & Outcomes | Program health plus Cloud360-style panels for each product area |

Statuses always read **Red → Amber → Green → Complete**, and lists are ordered that way. Every page that lists work has one shared filter for **product area, strategic bet and owning team**.

## Project layout

```
index.html   page shell, landing screen, navigation container
hub.css      styles (shared design with the Security hub)
config.js    feedback-sheet link and display settings
data.js      ALL sample content: launches, RAID, decisions, VoC themes, NPS, escalations, experiments, readiness, metrics
session.js   landing screen and sample-data session
app.js       rendering, routing (#hash per page), charts, filters, drawers
```

To change content, edit `data.js`. Launch `status` is `bad` (red), `warn` (amber), `ok` (green) or `done` (complete).

## Run locally

```bash
python3 -m http.server 8000   # then visit http://localhost:8000
```

## Publish with GitHub Pages

Settings → Pages → Deploy from a branch → `main` / `(root)` → Save.
