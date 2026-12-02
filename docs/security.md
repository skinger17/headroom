# Headroom security fact sheet

For IT and security teams reviewing Headroom before people use it at work. Every claim on this page can be checked against the source file in this repository.

## In one paragraph

Headroom is a single HTML file that runs offline in the browser. It has no server, no account and no telemetry. Its Content Security Policy blocks every network connection, and the code contains no calls that send data anywhere. Data stays in the browser on the user's computer, plus an optional JSON file the user picks. Each release is published with a SHA-256 checksum.

## Network

- **The policy blocks network access.** The page's Content Security Policy sets `default-src 'none'` and `connect-src 'none'`, and also blocks fonts, objects, forms and base URLs. With that policy the browser refuses any request from the page's code.
- **The code makes no requests.** There are no `fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource` or `sendBeacon` calls in Headroom.html. You can confirm this by searching the file.
- **Two links leave the page, and only when clicked:** "Send feedback" (opens a GitHub issue form) and "Get the latest version" (opens the GitHub releases page). Nothing is sent unless the user clicks one and submits something on GitHub themselves.
- **No external code.** There are no third-party libraries, CDNs or web fonts. The one inline script runs only because its SHA-256 hash is in the policy, and the policy doesn't allow `eval`.

## Where data is stored

- **In the browser**, under the origin the file is opened from: IndexedDB (the main store) and localStorage (a copy, while it fits).
- **Optionally, in a JSON file the user chooses**, to share with their team or keep a copy, for example in a OneDrive folder. The browser asks the user for permission to read and write that file. Headroom can't touch any other file.
- **Nowhere else.** There is no cloud copy.

## What data it holds

- **Team members:** name, role, company, share of time on the team, and other spellings of the name used in exports.
- **Availability per day:** available, half day or not available. The reason for an absence is never recorded.
- **Stories from the user's own export:** ID, title, assignee, points, state and dates.
- **Stand-up updates and notes, blockers, retrospective actions, and a change history** that records who changed what.

It doesn't hold passwords, contact details, health information or analytics.

## Who can see it

- Anyone who can use the browser profile on that computer, or open the shared file.
- Headroom has no logins of its own. Access control comes from the operating system account and from the folder permissions on the shared file.
- The Leadership view hides people's names by default (Settings → Privacy).

## Keeping and deleting

- **Settings → Keeping data:** day-by-day availability is reduced to totals after 6, 12 or 24 months.
- **Deleting a person** removes their data everywhere in Headroom, including their name in the change history.
- **Erase everything** clears what Headroom keeps in that browser. A shared file is left untouched, so it can be deleted separately.

## Integrity

- **Checksums:** every release lists the SHA-256 of Headroom.html in `SHA256SUMS.txt`. To check a download:
  - On Windows: `certutil -hashfile Headroom.html SHA256`
  - On Mac or Linux: `shasum -a 256 Headroom.html`
- **Tests:** an automated suite of more than 160 browser tests runs before each release. It includes checks that injected markup in names and settings is not executed.
- **Code review:** each medium or large change gets an independent review. The findings are recorded in [code-review.md](code-review.md).

## Limits to know

- **Encryption:** browser storage and the shared file are not encrypted by Headroom. Rely on the computer's disk encryption, and keep the shared file in a folder only the team can open.
- **Shared file:** it is plain JSON, so anyone with access to it can read it.
- **Browsers:** Headroom is built and tested for current Chrome and Edge. File sharing needs one of them. Other browsers aren't tested yet.

## Questions

Open an issue at https://github.com/skinger17/headroom/issues.
