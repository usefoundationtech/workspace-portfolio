# The Space

The Space is a workforce operations app I built under Foundation Tech. It brings weekly schedules, daily rosters, staff communication, and end-of-day reporting into one workspace for multi-location teams.

[Open the interactive demo](https://usefoundationtech.github.io/workspace-portfolio/)

## The problem

Schedules can change several times between publication and the end of a shift. Staff need to see what changed, while managers need a reliable record of coverage and the work that still needs attention.

## What I built

| Workflow | How it works |
| --- | --- |
| Scheduling | Plan coverage by location, review changes, and publish a schedule staff can read. |
| Daily operations | Carry published assignments into a daily roster for handoffs and end-of-day reporting. |
| Staff documents | Apply role-based visibility to records and keep drafts separate from submitted documents. |
| In-app assistance | Guide staff through app workflows and prepare eligible drafts for people to review and submit. |

## Engineering decisions

- **Enforce access on the server.** The browser uses permissions to show the right controls. The server checks the signed-in account’s access when reading or writing a record.
- **Make writes safe to retry.** A stable operation ID lets a retry check the original result when a connection drops during a save.
- **Design for a busy shift.** Keep schedules easy to scan, use clear status labels, and put daily changes beside the work they affect.

## Try the demo

Open `docs/index.html` in a browser. Change the location or week, open a shift, and switch to the daily roster to see the same assignments from a different view. The demo runs locally with plain HTML, CSS, and JavaScript.

The public demo is a separate implementation with fictional staff, locations, and shifts. The production app is maintained separately.
