<p><img src="docs/logo.svg" width="64" height="64" alt=""></p>

# Headroom

Created by [Sameer Kinger](https://github.com/skinger17).

See each Scrum team's real capacity for the sprint, who is overloaded, who has time to spare, and how every team's sprint is going. Headroom is one HTML file. Open it in Chrome or Edge and it works, offline, with nothing to install.

Your data stays in your browser on your computer. Headroom makes no network calls and has no tracking, no account and no server. Teams can still share it through a file in a synced folder (see the [guide](docs/guide.md#sharing-with-your-team)).

![Headroom leadership view with three sample teams](docs/dashboard.png)

## Try it

- **In your browser, with sample data:** [skinger17.github.io/headroom](https://skinger17.github.io/headroom/Headroom.html), then choose "Look around first". Nothing you enter leaves your browser.
- **Download:** `Headroom.html` from the [latest release](https://github.com/skinger17/headroom/releases/latest). One file, no install.

## See it

**What needs you today.** The Dashboard groups its views by when you need them, and lists what needs action before the checks that came back fine.

![The Dashboard's Today view and its grouped tabs](docs/media/today.gif)

**Blocked stories from earlier sprints.** A story still blocked when its sprint ended stays on a list, even after it leaves the next sprint, until a later export shows it moving.

![The list of stories blocked at the end of earlier sprints](docs/media/blocked.gif)

**Stakeholder email.** A start and an end card to screenshot or paste into an email. Story titles never appear, and team members' names are replaced.

![The sprint start and sprint end email cards](docs/media/email.gif)

## Quick start

1. Open `Headroom.html` in Chrome or Edge and choose where your data lives: just this computer, or a shared file in OneDrive or SharePoint.
2. The setup guide asks for your team name, sprint length and sizing, then which features you need.
3. Create the sprint.
4. Paste your stories export from ServiceNow, Jira or Azure DevOps. The first paste offers everyone in Assigned to as your team.
5. Check roles under Team and leave, and mark who is off.
6. Each morning: paste the export, run the stand-up, clear Dashboard → Today.

The [guide](docs/guide.md) covers every screen, the formulas, sharing and updating.

## Why Headroom, when your tool already has reports

ServiceNow, Jira and Azure DevOps all ship sprint reports: burndown, velocity, committed against completed. Those reports know what happened to the stories. What they mostly don't know is who was actually there to do the work, and that is where sprint plans go wrong.

Headroom sits on top of the tool you already use. You paste its export, and Headroom adds the parts the reports leave to a spreadsheet or to memory.

**Capacity from real attendance.** Each person's capacity comes from the days they are actually in: days off (planned or on the day), half days, public holidays, part-time percentages, team events and Scrum meetings. It is worked out per person and per day, and it moves as the sprint does: when someone is unexpectedly off, the dashboard shows who is now overloaded and who has room.

**How each tool handles capacity out of the box (from their documentation, December 2026):**

| | Capacity unit | Individual leave | Updated during the sprint |
|---|---|---|---|
| ServiceNow Agile 2.0 | One group figure in story points per sprint | Adjusted by hand before the sprint starts | No: capacity is fixed once the sprint begins |
| Jira | Velocity from past sprints; a team capacity figure in Plans (premium) | Not in the velocity chart; Plans capacity is adjusted by hand | By hand |
| Azure DevOps | Hours per person per day | Planned days off per person | Yes, by a project or team administrator |
| **Headroom** | Hours per person, converted to points | Days off (planned or on the day), half days, holidays, part-time | Yes, by anyone on the team; each person can also confirm their own leave |

**No admin rights, licence or configuration.** Changing reports or capacity settings in these tools usually needs an administrator, and some dashboards need extra licences or content packs. Headroom needs a browser and an export, so a Scrum Master can start the same day.

**What you get that the standard reports don't show**

- Who added work mid-sprint, whether it was approved, and how much of the commitment it ate.
- Sprint health judged on the open work against the time people have left. A team that usually finishes late in the sprint isn't flagged on day three.
- Say/do and spillover over several sprints, with the stories that keep coming back.
- A 15-minute stand-up timer with one-tap updates per story, and blockers raised there land on the dashboard straight away.
- Retro suggestions built from the sprint's own data, each with its evidence, and a check later on whether the action made a difference.
- Dependencies between teams, accepted or declined with a promised date, for the Scrum of Scrums.
- One leadership view across several teams, even when they use different tools, plus a comparison by company when several vendors staff one program.

**What Headroom is not.** It doesn't replace your tool, which stays the system of record for stories. It reads an export rather than connecting live, so someone pastes it once a day; the Today checklist reminds them. Use its numbers to start a conversation in the team. They aren't built to rank people.

## What's inside

- **Capacity from availability:** working, half day or off, per person and per day, with holidays, part-time and team events. Headroom never records why someone is off.
- **Daily stand-up:** a 15-minute timer, one tap per story, blockers raised on the spot.
- **Dashboard:** today's checklist, capacity against allocation, scope changes and approvals, burndown, blockers, retro with suggested actions, and planning.
- **Product Owner view:** goal health, decisions waiting, progress by epic, stories at risk.
- **Sprint guardrails:** a story added mid-sprint needs a Product Owner decision and a trade-off, a story taken out needs a reason, and blocked stories are tracked from sprint to sprint.
- **Stakeholder email:** a short card for the start and the end of each sprint, ready to paste into an email.
- **My sprint:** each person's stories, load and availability.
- **Leadership:** every team on one page, trends, dependencies, epics, companies and a report to email.
- **Features you switch on:** testers, unplanned work, several teams, dependencies, companies and epics.

## Privacy and security

Headroom makes no network requests: its security policy blocks them, and the page only runs its own script. Data stays in your browser, or in a shared file you choose. In Chrome and Edge, other pages you open from files on the same computer can read that browser storage, so for real team data host Headroom on an internal web address, or turn on the optional passphrase lock in Settings → Your data. Use the online demo with sample data only. Leadership sees totals, not names, unless you turn names on, and Settings → Keeping data can trim day-by-day availability after 6, 12 or 24 months. Details are in the [guide](docs/guide.md#security) and the [code review](docs/code-review.md). For IT and security teams there is a one-page [security fact sheet](docs/security.md).

## Download and check

Every version is published as a release on this repository, with `Headroom.html` and a `SHA256SUMS.txt` file. The release is the only official copy, so take the file from there rather than from someone else.

To check that your copy is exactly the released one, compare its checksum with the one in `SHA256SUMS.txt`:

- Windows (PowerShell): `Get-FileHash .\Headroom.html -Algorithm SHA256`
- macOS or Linux: `shasum -a 256 Headroom.html`

The two values should match letter for letter. If they don't, download the file again from the release.

## Feedback

Settings → About has a Send feedback link. It opens a new issue on this repository with the version filled in, and nothing from your data. Please describe what you were doing and what happened, without real names, leave or exports.

## Contributing

Issues and pull requests are welcome. [CONTRIBUTING.md](CONTRIBUTING.md) explains how the repository is laid out, how to build `Headroom.html` from `src/`, and how to run the tests. Please don't include real team data in issues or screenshots. Report security problems privately; see [SECURITY.md](SECURITY.md). What changed in each release is in [CHANGELOG.md](CHANGELOG.md).

## Licence

MIT. See [LICENSE](LICENSE). You're free to use, change and build on Headroom, including commercially. The licence asks you to keep the copyright notice with Sameer Kinger's name in any copy or derivative work. If Headroom helps you, a link back to this repository is appreciated.
