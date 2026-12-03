# The Space

**[Open the interactive workspace demo](https://usefoundationtech.github.io/workspace-portfolio/)**

I built The Space under Foundation Tech to bring scheduling, store operations, staff communications, employee documents, and end-of-day reporting into one workspace. Managers and staff work from the same operational records, with controls and visibility matched to their roles.

## A walkthrough for reviewers

| Area | Try this in the demo |
| --- | --- |
| Schedule and Daily Roster | Edit a shift in a private draft, review the change, publish it, and check the updated roster. Record a break or receive a delivery. |
| Time Off and Daily Checklist | Submit a request, review pending requests as a Manager, and see how a store checklist follows the day’s work. |
| Document Center and Employees | Toggle the Privacy Filter, inspect role-scoped records, and take a sample document through its own draft, review, and sign-off. |
| EOD Reports and Staff Inbox | Submit a sample report and open the corresponding Inbox group. Compare sales against the goal and prior year, then flag a projection to track actuals. |
| Roles and workspace navigation | Switch between Manager, Keyholder, and Staff. Explore Retail and Washers, search for a page, or ask Baxter for guidance. |
| Forms, SOPs, and training | Fill a sample form, acknowledge a procedure, and mark a lesson complete. |

## Engineering decisions

- **Published operations share one source of truth.** Schedule edits stay in a draft until reviewed and published. The roster reads published assignments, so an unfinished edit cannot quietly change the floor plan.
- **Track writes across unreliable connections.** The production app uses stable operation IDs and checks the original outcome on retry. Draft state and submitted records have separate lifecycles.
- **Enforce access beyond the menu.** In production, server-side access checks protect reads and writes. Role, workspace, and document visibility affect the records and actions people can use.
- **Build for frequent use.** Compact tables, explicit status labels, search, keyboard-accessible controls, and responsive layouts keep routine work close at hand. Shared workspace headers and accessibility settings apply across the app.

The portfolio demo is a standalone implementation with fictional staff, locations, documents, and sales figures. It runs in the browser and saves changes locally. Use **Settings → Reset demo** to start over. The production workspace is maintained separately.
