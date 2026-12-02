<p><img src="docs/logo.svg" width="64" height="64" alt=""></p>

# Headroom

See each Scrum team's real capacity for the sprint, who is overloaded, who has time to spare, and how every team's sprint is going. Headroom is one HTML file. Open it in Chrome, Edge, Firefox or Safari and it works, offline, with nothing to install.

Your data stays in your browser on your computer. Headroom makes no network calls and has no tracking, no account and no server. Teams can still share it through a file in a synced folder (see below).

![Headroom leadership view with three sample teams](docs/dashboard.png)

## Why Headroom, when your tool already has reports

ServiceNow, Jira and Azure DevOps all ship sprint reports: burndown, velocity, committed against completed. Those reports know what happened to the stories. What they mostly don't know is who was actually there to do the work, and that is where sprint plans go wrong.

Headroom sits on top of the tool you already use. You paste its export, and Headroom adds the parts the reports leave to a spreadsheet or to memory.

**Capacity from real attendance.** Each person's capacity comes from the days they are actually in: planned leave, sick days marked on the day, half days, public holidays, part-time percentages, team events and Scrum meetings. It is worked out per person and per day, and it moves as the sprint does: when someone calls in sick, the dashboard shows who is now overloaded and who has room.

**How each tool handles capacity out of the box (from their documentation, December 2026):**

| | Capacity unit | Individual leave | Updated during the sprint |
|---|---|---|---|
| ServiceNow Agile 2.0 | One group figure in story points per sprint | Adjusted by hand before the sprint starts | No: capacity is fixed once the sprint begins |
| Jira | Velocity from past sprints; a team capacity figure in Plans (premium) | Not in the velocity chart; Plans capacity is adjusted by hand | By hand |
| Azure DevOps | Hours per person per day | Planned days off per person | Yes, by a project or team administrator |
| **Headroom** | Hours per person, converted to points | Planned leave, sick days, half days, holidays, part-time | Yes, by anyone on the team; each person can also confirm their own leave |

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

## What it does

### Set up for your team in three steps

The first time you open Headroom, a short guide asks for your team name, sprint length, focus hours and how you size stories, then which features you need, with a tip for each. Capacity, leave, stories, burndown, scope changes, blockers and trends are always on. The rest can be switched on or off at any time under Settings → Features:

- Daily stand-up
- Separate developers and testers
- Suggested retro actions
- Unplanned work
- Several teams and a leadership view
- Dependencies between teams
- People from several companies
- Epics across teams

Switching something off only hides it. Its data stays and comes back when you switch it on again.

### Daily stand-up

Dashboard → Stand-up keeps the meeting to 15 minutes. A clock shows the time used and each person's fair share; it turns red when time runs over. Whoever runs the meeting picks a person (or walks the board, starting with the stories closest to done) and records each story in a tap or two: done since last time, next, and any blocker. Quick buttons cover the common answers: same as yesterday, moving to test, done, needs help. A blocker raised at the stand-up becomes a real blocker straight away, so it shows on the Dashboard and the Leadership tab.

Each stand-up is kept with the sprint. Stories reported "same as yesterday" three times, or stand-ups that keep running over, show up as suggested retro actions. Notes stay with the team; leadership sees blockers, not what people said.

### A daily rhythm instead of a spreadsheet

Headroom replaces the capacity sheet. On day 1 everyone opens **My sprint**, marks their leave and confirms it. Every sprint day someone pastes the stories export once; Headroom keeps a record per day (Day 1, Day 2 …) and shows any missed day. Every morning the Scrum Master opens **Dashboard → Today**, a checklist of what needs them: today's paste, who hasn't confirmed leave, who is out, additions to approve, requests from other teams, overdue blockers, overload and the test queue.

### For each team member

**My sprint** shows a person their own stories, load against capacity, leave for this sprint and the next, and what they own to follow up. Testers also see what's waiting for test. Developers and QA get separate capacity on the Dashboard, with the test queue by day, so the end-of-sprint pile-up shows early.

### Several teams, one leadership view

Add as many Scrum teams as you run (Payments, Mobile, Platform and so on). Each has its own people, sprints and leave. The Leadership tab shows every team's current sprint side by side: a health status with the reasons behind it, progress against the sprint calendar, load against capacity, work added mid-sprint and how much of it lacked approval, and recent say/do and spillover. Compare puts the teams in one table and two charts, using percentages because story points mean different things in different teams. Risks lists unapproved additions, overloaded people and carried-over stories across all teams.

A team is off track when more than 25% of its commitment is behind the ideal burndown or three or more people are over capacity. It is at risk when it is 10% behind, anyone is over capacity, work was added without approval, the plan is above capacity, or recent say/do is under 70%.

### Capacity from real attendance

Add your team on the page, then mark leave on a 10-day grid: office, work from home, remote, half day, planned leave or sick. A sick day is one tap ("Sick today"). The same calendar sits at the top of the Dashboard, with an Available row showing how many people are in each day. Public holidays come off automatically, and you can set a person's share of time on the team (80% if they split time with another team) or add a town hall that takes two hours from everyone.

### Capacity against allocation

Paste the stories export from your Scrum tool and Headroom compares each person's assigned points with their capacity. Mid-sprint it also compares open work with the time each person has left, and it suggests stories to move from people who are behind to people with spare time.

### A safe commit line

After your first finished sprint, Headroom multiplies capacity by your recent say/do ratio (committed points actually done) and warns you when the plan goes above it.

### Things that need attention

Stories with no points, stories bigger than half a person's sprint, stories with no update for a few working days, stories carried over from earlier sprints, work added after the sprint started, and stories with no owner.

### Scope changes and approvals

Stories added after the sprint started are listed with the date they appeared and who opened them. Mark each one Approved or Not approved and add a note, since exports carry no approval field. Headroom also compares each paste with the one before, so stories removed mid-sprint and points re-estimated mid-sprint show up too.

### KPIs

Velocity with a forecast range for the next sprint, say/do ratio, spillover rate, scope added as a share of the commitment, unapproved additions, focus factor and hours lost to sick leave. The Trends page also shows where mid-sprint work comes from (grouped by "Opened by"), say/do and spillover per person, and stories that spill over again and again. Every formula is written out on the page under "How each KPI is calculated".

### For Scrum of Scrums

Each team raises blockers under Dashboard → Blockers: impediments inside the team, waits on another team, or waits on someone outside, each with an owner and a needed-by date. The team being waited on accepts with a promised date or declines with a reason, can change its answer later, and the waiting team sees it. A dependency past its promised date turns red. Leadership → Dependencies puts every team's open dependencies and impediments on one board in agenda order (unanswered requests, then overdue, then the rest), with a notes field for decisions made in the meeting. Leadership → Epics groups delivery by epic or feature across teams, when exports include an Epic, Epic Link or Parent column.

### Run-the-business teams

Teams that also run support lose time to incidents and support work that never becomes a story. Set an unplanned work reserve per team (for example 20%) and it comes off capacity before planning. Log what actually came in under Dashboard → Unplanned work; Headroom compares it with the reserve and suggests a better figure after a few sprints.

### Trustworthy numbers

The Dashboard and each team card on the Leadership tab show how old the story data is, and warn once it's 2 working days old. Team health asks whether the people-time left can cover the open work at the team's usual delivery rate, rather than comparing against a straight-line burndown, and it doesn't judge the first 30% of a sprint. Every change is recorded with the name of whoever made it (Settings → You), including who approved each mid-sprint addition.

### Privacy for leadership

By default the Leadership tab and the downloaded report show absence hours rather than sick leave, and counts rather than names of people over capacity. Per-person say/do stays on the team's own Trends page. Settings → What leadership sees changes this; check with HR first, since sick leave is health-related personal data.

### Sizing your way

Teams that tie points to hours set hours per point. Teams that size stories relatively choose relative points, and Headroom learns points per focus hour from their finished sprints.

### Sprint goals, retro and planning

At the sprint review, record whether the sprint met its goal: met, partly or not met. Leadership sees goals met per team, which says more than points do. The Retro tab opens with the sprint's facts (points done, time lost to leave and sickness, scope added, flags) and keeps a list of retro actions with owners. Actions belong to the team rather than a sprint, so they stay open until someone closes them, and anything open for two sprints or more shows in red on the Leadership tab.

Plan next sprint shows the next sprint's capacity from leave already marked, a recommended commit (capacity times your recent say/do, capped at the velocity forecast), the stories likely to carry over, and the open retro actions to plan in.

### Help built in

The Help tab has a getting-started guide, a searchable glossary of every term, each calculation written out with examples that use your own settings, how sharing and updates work, and answers to common questions.

### Suggested retro actions

Before the retro, the Retro tab reads the sprint's data and suggests up to five actions, each with the evidence behind it: too much left open, over-planning, work added without approval, stories too big or carried over, work finishing late in the sprint, slow impediments, missed dependencies, unplanned work above the reserve, uneven load, missed goals, falling say/do, heavy absence and old retro actions. Suggestions describe patterns and never name a team member; the only names they show are requesters from outside the team and outside parties you typed yourself, such as "Network team". The team adds the ones it agrees with as retro actions, and Headroom shows whether the number behind each one improved, comparing the sprint it came from with the most recent finished sprint since.

### Charts

Burndown and burnup for the current sprint (the burnup shows scope added mid-sprint). Across sprints: velocity against commitment and capacity, predictability, scope change and spillover.

## Get started

1. Download `Headroom.html` from the [latest release](https://github.com/skinger17/headroom/releases/latest) and open it in Chrome or Edge. Firefox and Safari work too, without shared files.
2. Headroom asks where your team's data should live:
   - **Just me, on this computer:** data stays in this browser.
   - **Start a shared file for my team:** Headroom creates `headroom-team.json` in a folder you pick. Use a OneDrive folder, or a SharePoint library synced to your computer (open the library, click Sync or Add shortcut to My files).
   - **Join my team's shared file:** pick the file a colleague created.
   - **Look around first:** three made-up teams to explore.
3. Create a sprint (start date and length in working days).
4. Export your stories and paste them under Stories. On the first paste, everyone in Assigned to is offered as your team, ticked. Untick anyone who isn't on it and import.
5. Under Team and leave, fill in each person's role and % on the team (people without a role are flagged), add anyone the export didn't name, and mark known leave.

### Exporting stories

Headroom reads CSV, or rows copied straight out of Excel. It recognises the column names from these tools and lets you match any other columns by hand.

| Tool | Columns to include |
|---|---|
| ServiceNow (Agile) | Number, Short description, Assigned to, Points, State, Sprint, Closed, Updated, Created, Opened by |
| Jira | Issue key, Summary, Assignee, Story Points, Status, Sprint, Resolved, Updated, Created, Reporter |
| Azure DevOps | ID, Title, Assigned To, Story Points, State, Iteration Path, Closed Date, Changed Date, Created Date, Created By |

Include the closed date and "Opened by" if you can. With it, one paste rebuilds the whole burndown. Without it, Headroom builds the burndown from each paste. Either way, pasting daily is what catches removed and re-estimated stories.

If an export spells a name differently from your team list ("Rao, Ananya" or a user ID), add that spelling under "Other names in exports" on the Team page.

## Colours

Settings → Colours sets five colours: primary, soft, alert, good and secondary. The default palette is #6367FF, #FFDBFD, #810B38, #005461 and #5A9CB5, and two other presets are included. Enter your brand's hex codes and the whole app follows, charts included. Where a brand colour is too light or too dark to read as text, Headroom shifts its shade just enough to keep WCAG AA contrast (4.5:1 for text, 3:1 for bars and lines), in light and dark mode.

## How capacity is counted

```
capacity hours = working days in the sprint (minus holidays)
               × day value (1 for working, 0.5 for half day, 0 for leave or sick)
               × focus hours per day
               × % on this team
               − team event hours − Scrum event hours (if set)
capacity points = capacity hours ÷ hours per point
```

The defaults are 6 focus hours a day and 4 hours per point, so a full 10-day sprint is 15 points per person. Change both under Settings.

## Several companies on one program

When people from different companies (vendors or partners) work on the same program, add each person's company under Team and leave. Leadership → Companies then shows, per company and across all teams: promised hours against hours available after leave, spare capacity now, say/do and spillover over the last three ended sprints, the share of finished work closed in the last 20% of the sprint, and open blockers. It shows company totals only (companies with fewer than 3 people are grouped so no row describes individuals), and it doesn't compare velocity: ratios are worked out inside each team in its own points, then averaged, and spare capacity is in hours. Treat the numbers as prompts for a conversation, not a scorecard.

## People and teams who leave

Archive is the everyday choice: an archived person drops out of new sprints but their past leave, stories and numbers stay, and an archived team leaves the header, the Leadership tab, dependencies and the report while its sprints, KPIs and retro history stay. Open an archived team from Team and leave → Scrum teams to look back or restore it.

When something has to go for good, you can delete it. Deleting a person or a team asks you to type the name first, then removes them everywhere in this browser's data, including their name in the change history and the pre-update copy. Stories from the export stay, unassigned. Blockers, retro actions, unplanned work entries, team events, sprints, the change history and the pre-update copy can each be deleted too, and Settings → Erase everything removes every trace Headroom keeps in the browser. Backups you downloaded earlier aren't touched, so delete those yourself if needed.

## Holidays

Settings ships with India's 2027 central government gazetted holidays (DoPT list) and Christmas 2026. Office and state holidays differ, so edit the list to match yours. Each line is a date and a name, such as `2027-01-26 Republic Day`. Teams in other countries can replace the list with their own.

## One file per team, and a view across teams

Each team keeps its own file in a folder only that team can open, so a team's leave records stay with that team. Leaders, Scrum of Scrums and teams that depend on each other add other teams' files read-only (Settings → Other teams' files, or "I lead several teams" on the first screen). Those teams then appear on the Leadership tab, in Dependencies, Epics and Risks, and in the downloaded report. Headroom never writes to a watched file.

Dependencies work across files. A team raises a wait on a team it watches; that team sees the request if it watches the first team's file, and answers it in its own file. Leadership shows people's names only if both the viewer's copy and the team's own file allow it.

One shared file for several teams still works and is simpler, but then everyone with the file sees every team's data.

## Sharing with your team

Headroom has no server, so a team shares it through one data file in a folder everyone can reach: OneDrive, SharePoint, Google Drive for desktop, Dropbox or a network share.

1. One person opens Settings → Share with your team → Create shared file, and saves `headroom-team.json` in the team's synced folder.
2. Everyone else opens their own copy of Headroom and chooses Open shared file, then picks that file. The browser asks once for permission to edit it.
3. After a browser restart, click Reconnect in the header.

From then on each copy checks the file every 15 seconds and when the window gets focus. A sick day, an approval or a new paste from one person reaches everyone else once the folder has synced, usually within a minute. Each person keeps their own selected team and sprint.

Changes merge field by field, so two people editing different things never overwrite each other. If two people change the same value before either has synced, the later save wins. Sharing needs Chrome or Edge on a computer; other browsers can still use Headroom on their own. Anyone with access to the folder can read the file, so set the folder's permissions to match who should see the team's leave records.

### One owner for the whole team

Many teams don't want everyone editing. In that case the Scrum Master owns the data and the rest of the team only looks.

1. The owner creates the shared file as above. Give the owner and one deputy edit rights on the folder, so leave still gets recorded when the owner is out.
2. Give everyone else read access only.
3. Team members open Headroom, choose View teams (read-only) and pick the file. They land on the team's Dashboard and can open the calendar, Stories, Trends and My sprint, where they see their own stories, load and leave. Every edit control is hidden, and the page says who to message to change something. The name comes from whoever updates the file most.

Viewing never writes to the file and keeps no team data in the viewer's browser. If the team later moves to everyone entering their own leave, change the folder permissions and have people choose Join my team's shared file instead. The data stays as it is.

## Leadership report

The Leadership tab has a Download report button. It saves a single HTML file with the team cards, the comparison table and charts, and the cross-team risks, as of that moment. The file has no scripts and no data beyond what is on screen, so it can go out by email or onto a SharePoint page, and opens in any browser.

## Your data

Headroom stores everything in your browser's local storage. Clearing browser data, or opening the file in a different browser or on another computer, starts empty. Use Settings → Download backup to keep a copy, and Restore from backup to load it anywhere.

Leave records, sick days included, are personal data. In India the Digital Personal Data Protection Act applies, and many employers have rules about who may record health-related leave. Agree with your HR team what you record, and remember that anyone who can open your browser profile or the shared folder can read the data.

Exports from work tools can contain names and internal details. Check your organisation's policy before keeping them on a personal device, and don't commit real exports to a public repository.

## Security

Headroom makes no network requests, and its Content-Security-Policy blocks them: the page can only run its own script, identified by a hash, and can't load or send anything. Everything loaded from the browser, a backup or another team's file is validated and size-limited, and every value shown is escaped, so a tampered file can't run code. The downloaded leadership report contains no script at all.

## Download and check

Every version is published as a release on this repository, with `Headroom.html` and a `SHA256SUMS.txt` file. The release is the only official copy, so take the file from there rather than from someone else.

To check that your copy is exactly the released one, compare its checksum with the one in `SHA256SUMS.txt`:

- Windows (PowerShell): `Get-FileHash .\Headroom.html -Algorithm SHA256`
- macOS or Linux: `shasum -a 256 Headroom.html`

The two values should match letter for letter. If they don't, download the file again from the release.

## Feedback

Settings → About has a Send feedback link. It opens a new issue on this repository with the version filled in, and nothing from your data. Please describe what you were doing and what happened, without real names, leave or exports.

## Updating to a new version

Your data is never stored inside `Headroom.html`. It lives in your browser's storage, or in the shared file if your team uses one. To update:

1. Download the new `Headroom.html` from the latest release (Settings → About has a link). Versions before 2.1.1 were called `index.html`; you can delete the old file once the new one opens with your data.
2. Put it where the old one was, replacing it, and open it in the same browser. If you use the GitHub Pages copy, just reload the page.

Headroom notices the new version, shows what changed, and keeps a copy of your data from before the update under Settings → About, where you can download it. Older data formats are converted on first open.

Two cautions. In Chrome and Edge, every copy you open from your own computer shares the same storage, so the new file finds your data wherever you save it. A different browser, or the hosted copy instead of a downloaded file, starts empty; use Settings → Download backup and Restore from backup to move data. And if your team shares a file, everyone should update within a day or so. A copy older than the data it opens switches to read-only and asks for the update, so it can't damage data written by a newer version.

For contributors: new features should only add fields. If the saved data must change shape, raise `DATA_VERSION` and add a migration step in `wrap()`, so older data upgrades on first open.

## Contributing

Issues and pull requests are welcome. Run the tests in `tests/` before sending one; see `tests/README.md`. After editing the script, run `python3 tools/csp.py` to update the hash in the security policy, or the page won't run; the tests check this. The app is plain HTML, CSS and JavaScript in one file with no build step and no dependencies, and it should stay that way so anyone can download and run it. Please don't include real team data in issues or screenshots.

## Licence

MIT. See [LICENSE](LICENSE).
