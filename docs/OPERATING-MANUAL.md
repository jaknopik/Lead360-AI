# Lead360 AI Operating Manual

**Audience** — Sales representatives, sales managers, workspace operators and technical administrators  
**Applies to** — Lead360 AI Revenue Workspace, repository revision 64acc619  
**Version** — 1.0 · December 2026

## Contents

1. [Product overview](#1-product-overview)
2. [Access and storage modes](#2-access-and-storage-modes)
3. [Navigation and dashboard](#3-navigation-and-dashboard)
4. [Companies and contacts](#4-companies-and-contacts)
5. [Search and lead lists](#5-search-and-lead-lists)
6. [Import and export](#6-import-and-export)
7. [CRM and sales pipeline](#7-crm-and-sales-pipeline)
8. [Tasks, meetings and messages](#8-tasks-meetings-and-messages)
9. [Sequences and automations](#9-sequences-and-automations)
10. [Reports and audit history](#10-reports-and-audit-history)
11. [Settings and branding](#11-settings-and-branding)
12. [Daily and weekly workflows](#12-daily-and-weekly-workflows)
13. [Shared server setup](#13-shared-server-setup)
14. [Administration and data protection](#14-administration-and-data-protection)
15. [Troubleshooting](#15-troubleshooting)
16. [Feature boundaries and launch readiness](#16-feature-boundaries-and-launch-readiness)
17. [Quick reference](#17-quick-reference)

## 1. Product overview

Lead360 AI provides a sales workspace for maintaining business contacts and companies, tracking opportunities, recording activities and reviewing workspace totals. It starts with an empty workspace. Dashboard figures are calculated from records you enter or import.

The published GitHub Pages version stores records in the browser on the current device. An optional Python server provides account sign-in and workspace-scoped SQLite persistence. The two modes maintain separate data. Switching modes does not transfer records.

The current application includes useful record-management tools. Live contact discovery, outbound delivery, paid subscriptions and model-powered AI require additional services. See the feature boundaries section before planning a commercial rollout.

## 2. Access and storage modes

### Browser workspace

1. Open [Lead360 AI](https://jaknopik.github.io/Lead360-AI/) in your browser.
2. The dashboard opens as Local workspace. The sidebar indicates Saved on this device.
3. Add a company or contact to begin. Records are saved in the browser's IndexedDB storage.
4. Use the same browser profile and site address to return to those records.
5. Use Storage settings in the header to switch storage mode or configure a server.

Browser storage is tied to the browser profile and site origin. A different browser, private browsing session, device or site address can show an empty workspace. Clearing site data can permanently remove records. Other people using the same browser profile may see them. There is no browser-mode sign-in or access control. Export important records regularly and protect the device with an OS account and screen lock.

### Server workspace

1. Start or obtain the HTTPS address of an authorized Lead360 server.
2. Open Storage settings or Server connection settings.
3. Select Lead360 server and enter the server address. For a page served by the same server, leave the address blank.
4. Save the connection. Create an account with your name, workspace name, email and a password of at least 12 characters, or sign in to an existing account.
5. Confirm the workspace name in the sidebar before entering data.
6. Use Sign out when finished on a shared device.

Server accounts create their own workspace. Team invitations, account recovery and role administration are not implemented in this version. Browser records are not automatically uploaded when you connect a server. Cross-site cookie restrictions can prevent sign-in when the frontend and server are on different sites. Serving both from the same HTTPS origin is recommended.

## 3. Navigation and dashboard

The left sidebar groups tools into Workspace, Prospecting, Sales Engagement, Sales Management and Administration. On a narrow screen, select Menu to reveal the sidebar. Selecting a navigation item opens its workspace view.

### Dashboard

The Revenue dashboard displays:

| Metric | Calculation |
| --- | --- |
| Contacts | Number of saved contact records |
| Companies | Number of saved company records |
| Open pipeline | Sum of deal amounts excluding Closed won and Closed lost |
| Open tasks | Tasks whose status is not exactly Done |
| Meetings | Number of saved meeting records |
| Won deals | Deals whose stage is exactly Closed won |

Pipeline by stage counts deals in each named stage. Recent contacts shows up to eight records in the current storage order. Use Add contact to create a record. After saving, the dashboard recalculates its totals when rendered.

Reports & Analytics currently presents the same workspace totals and stage breakdown. It does not calculate campaign ROI, conversion over time or territory forecasts.

### Common controls

- **Add** opens a form for a new record. Name is required.
- **Edit** opens an existing record. Save commits the changes.
- **Delete** opens a confirmation dialog. Confirming removes the record. There is no undo control.
- **Search records** filters the loaded records by matching text across stored fields.
- **Export CSV** downloads the records loaded for that view. The export includes the full loaded list, even when the on-screen search filter is active.
- **Cancel** closes a form without saving.
- A short notification reports a successful save or an error. If a notification disappears before you read it, retry the action carefully and check the record list.

## 4. Companies and contacts

### Create a company

1. Open Company Search and select Add company.
2. Enter the company name. Add its website, industry, location, employee count, revenue, source and notes where known.
3. Record the source of the information and the date checked in Notes when relevant.
4. Save and find the company with Search records.

Company records can be linked to contacts and deals. Creating the company first makes it available in the Company selector. Check for an existing company before adding another. Company names are not automatically deduplicated.

### Create a contact

1. Open People Search or use Add contact on the dashboard.
2. Enter the person's name and optionally their business email and phone.
3. Add title, department, seniority and location.
4. Select an existing Company when applicable.
5. Enter a score from 0 to 100 and a status. Record the source and relevant notes.
6. Set Do not contact to Yes when outreach is prohibited or the person has opted out.
7. Save. A duplicate nonempty email address is rejected within the workspace.

The contact score is entered manually. The app does not verify mailbox deliverability or independently calculate buying intent. A valid email format does not establish consent or deliverability.

### Manage contacts

Use Search records to locate a person. The contact status selector supports New lead, Contacted, Qualified, In sequence and Suppressed. The status field in the edit form can be entered as text, so use these exact labels if you want the status filter to match. The Do not contact flag is separate from status. Keep both consistent when handling opt-outs.

CRM opens the contact management view. Edit a record to update details or link a different company. Delete only after reviewing the confirmation and any associated work. Related records may retain references to a deleted record and display an empty association. Review affected deals, lists and activities afterward.

### Data quality

Use business contact details obtained from authorized sources. Keep source attribution and correction notes. Avoid entering sensitive personal information. Review duplicates, stale employers and suppression flags before using a list for outreach. The platform does not automatically check external sources or enforce suppression in an outbound delivery service.

## 5. Search and lead lists

### People Search and Company Search

Open the corresponding view and enter text in Search records. The view matches the search against serialized record fields. For example, search a location, title or industry that is present in the record. Use the contact status filter to narrow People Search. Clear the input to see all records again.

The AI Assistant navigation item opens Prospect search. Enter terms such as `manufacturing Minnesota` and select Find prospects. The search checks that every whitespace-separated term appears in the saved contact or linked company information. Results are limited to records already in the workspace. The current search does not query a language model, perform external research or interpret complex Boolean expressions.

### Save a search definition

1. Open Saved Searches.
2. Select the Add button and enter a name, query and optional notes.
3. Save the record.
4. To reuse it, open the saved record, copy its query and enter it in Prospect search or the relevant record filter.

Saved searches are stored definitions. Automatic alerts and one-click execution are not implemented.

### Build a lead list

1. Create or import the contacts first.
2. Open Lead Lists and add a list.
3. Enter a name and select the desired contacts in the multiple-selection field.
4. Add notes explaining the audience or qualification criteria.
5. Save and use Edit to revise membership.

Review suppression flags before using list members in any external outreach system. List membership does not enroll a person in an active campaign.

## 6. Import and export

### Prepare a CSV

The contact importer expects a header row with `name` and `email`. Optional supported fields include `phone`, `title`, `department`, `seniority`, `location`, `score`, `status`, `suppressed`, `source` and `notes`. Use lowercase headers for consistency. Example fictional data:

```csv
name,email,title,department,location,score,status,source
Morgan Example,morgan@example.com,Operations Manager,Operations,Minnesota,75,New lead,Customer-authorized list
Taylor Sample,taylor@example.com,Purchasing Manager,Procurement,Minnesota,82,New lead,Customer-authorized list
```

Use a CSV file smaller than 4,900,000 bytes and no more than 5,000 rows. Quote values containing commas or line breaks. The importer accepts CSV, and the current interface does not directly accept Excel or JSON files. In Excel, save a copy as CSV UTF-8 before importing.

### Import contacts

1. Open People Search and select Import CSV.
2. Choose the prepared file and select Import.
3. Read the notification showing imported and skipped counts.
4. Search for a few records and inspect their fields. Duplicate emails and rows without a valid name or email are skipped.
5. Correct skipped rows in the source file before retrying. Invalid field values, such as a score outside 0–100, can cause the import to fail.

Keep the original source file securely. Do not import lists without authorization. Browser and server modes can differ in validation details. Test a small batch before a large import.

### Export records

1. Open a record view with Export CSV.
2. Select Export CSV and save the downloaded file in an approved location.
3. Open a copy in a spreadsheet to inspect the headers and counts.
4. Repeat for each record type needed.

CSV exports are portable snapshots, not a complete restorable database backup. The current importer only imports contacts. Exported relationship IDs refer to the original workspace. Formula-leading cells are prefixed for spreadsheet safety. Restrict access to exported files because they may contain personal business information.

## 7. CRM and sales pipeline

The pipeline groups deals by stage.

| Stage | Suggested meaning |
| --- | --- |
| New leads | Opportunity identified |
| Contacted | Initial outreach recorded |
| Qualified | Fit and interest reviewed |
| Proposal sent | Proposal has been provided |
| Negotiation | Terms or scope under discussion |
| Closed won | Sale completed |
| Closed lost | Opportunity ended without a sale |

These meanings are operational conventions. Stage changes do not send messages or update an external CRM.

### Create an opportunity

1. Open Sales Pipeline and select Add deal.
2. Enter a descriptive name.
3. Select the company and contact if available.
4. Choose the stage and enter the amount in USD.
5. Add notes on the next step and save.

### Move or update a deal

On desktop, drag a deal card to another stage. Alternatively, select Edit, change Stage and save. Editing works on touch devices as well. Verify the card appears in the intended column and that dashboard totals reflect the change. Use Closed won or Closed lost to remove a deal from the open pipeline total.

The displayed currency format is USD and rounded to whole dollars. The underlying amount is stored numerically. There is no probability-weighted forecast or commission calculation in this version.

## 8. Tasks, meetings and messages

### Tasks

Open Tasks and add a task with a name, contact, due date, status and notes. Use Done as the status to exclude it from the dashboard's open task count. Other values count as open. Edit the task to update the due date or mark it complete. The application does not send reminders automatically.

### Meetings

Open Meetings and add a meeting record. Enter a name, associated contact, start date and time, status and notes. The start field is a local date and time input. Coordinate time zones separately when scheduling across regions. Saving a meeting does not send invitations, reserve calendar availability or create a video link.

### Unified Inbox

Unified Inbox currently manages message records and drafts. Add a message, select a contact and enter the body, status and notes. Use Edit to revise it. There is no connected email or SMS inbox and no send button. Record replies manually as notes or message records until an authorized communications integration is available.

Avoid storing confidential details in message drafts. Follow applicable consent, opt-out and communications policies in the system actually used to send outreach.

## 9. Sequences and automations

### Sequences

Open Sequences and add a named sequence. Describe the steps in the Steps field, enter a status and save. For example, record an introduction email on day 1, a follow-up call on day 3 and a review on day 7. Use notes for audience and approval requirements.

Sequence records are editable plans. The current application does not schedule or send email, call prospects, branch on replies or automatically enroll contacts.

### Automations

Open Automations and add a name, steps, status and notes. Document the trigger, conditions, review requirements and intended actions in the Steps field. For example, describe how a qualified contact should be assigned to a representative.

Automation records are definitions only. No background worker executes them. Use an approved manual process until a tested automation engine and integrations are deployed.

## 10. Reports and audit history

Reports & Analytics displays the same live counts and pipeline distribution as the dashboard. Review totals against the underlying records. The current report view has no scheduled delivery or custom report builder. Export individual record views for analysis in an approved spreadsheet or reporting system.

Audit Log shows recent save, delete and import actions with timestamps and record identifiers. Browser mode retains the log in the same browser storage as the records. Server mode scopes audit entries to the workspace and returns up to 200 recent entries. The log is useful for operational review and is not a tamper-proof compliance archive.

## 11. Settings and branding

Settings displays the current workspace and user and provides a Server connection control. Browser mode also exposes Storage settings in the header. Changing the connection changes which data source is used. Export records before switching if you need to retain a copy.

The interface uses a black-and-blue theme. The BlueAIHub image in the sidebar links to [blueaihub.tech](https://blueaihub.tech) in a new tab. The logo asset is `dist/blueaihub-logo.png` and theme overrides are in `dist/theme.css`. The base stylesheet is `dist/style.css`.

## 12. Daily and weekly workflows

### Start of day

1. Open the correct browser profile or sign in to the intended server workspace.
2. Review open tasks and upcoming meeting records.
3. Review new contacts and confirm source and suppression status.
4. Update company and contact information as needed.
5. Review the pipeline and record the next action for each active deal.

### Qualify a prospect

1. Search for the company and contact to avoid duplicates.
2. Create missing records and link the contact to the company.
3. Review the source, role and contact permissions.
4. Assign a manual score and update the contact status.
5. Add the contact to a lead list if appropriate.
6. Create a follow-up task and a deal when a real opportunity exists.

### Prepare an outreach plan

1. Build a lead list from authorized contact data.
2. Review Do not contact flags and external suppression records.
3. Document the sequence and draft messages.
4. Obtain any required review in your organization.
5. Use an approved sending system for actual delivery and record outcomes in Lead360.

### Weekly review

1. Compare dashboard totals with the pipeline and task records.
2. Check deals in each stage and update stale opportunities.
3. Review duplicate or incomplete contacts and source dates.
4. Review audit history and investigate unexpected changes.
5. Export necessary records and verify approved backup procedures.

## 13. Shared server setup

This section is for a technical operator. The Python server is an initial single-process implementation. GitHub Pages hosts static files and cannot run it.

### Local development

Install Python 3.11 or newer. Download or clone the repository and open PowerShell in its root directory.

```powershell
python server.py
```

Open `http://127.0.0.1:8080` in your browser. Create an account and workspace. The database is created at `data/lead360.sqlite3` by default. Stop the server with Ctrl+C. Restarting it with the same database path preserves records.

### Configuration

| Environment variable | Default | Purpose |
| --- | --- | --- |
| `HOST` | `127.0.0.1` | Listening address |
| `PORT` | `8080` | Listening port |
| `LEAD360_DB` | `data/lead360.sqlite3` under the repository | SQLite database path |
| `LEAD360_SECURE_COOKIE` | `0` | Set to `1` behind HTTPS to enable Secure session cookies |
| `LEAD360_ALLOWED_ORIGINS` | empty | Comma-separated exact origins allowed for cross-origin requests |

Example local configuration in PowerShell:

```powershell
$env:PORT = "8080"
$env:LEAD360_DB = "C:\\workspace\\lead360-data\\lead360.sqlite3"
python server.py
```

Create the parent location with appropriate filesystem permissions. Set the database path to persistent storage in hosted environments. Never commit the database, credentials or environment secrets to GitHub.

### Hosted deployment considerations

Use a maintained hosting environment, a TLS reverse proxy and a persistent volume. Set the secure-cookie option for HTTPS. If a separate frontend is required, configure the exact allowed origin and test browser cookie behavior. Serve the frontend and API from the same origin where possible. Restrict access to the service and review security before exposing it publicly.

The server exposes API routes under `/api/` for health, authentication, workspace records, imports and audit history. Record kinds include contacts, companies, deals, tasks, lists, sequences, meetings, messages, automations and searches. The server scopes records to the authenticated user's workspace. Do not expose the development HTTP server directly to the public internet.

### Checks

Run the repository checks from the root:

```powershell
node --check dist/app.js
node --check dist/local.js
python -m unittest test_core test_server
```

Node.js is needed for the JavaScript syntax checks. The server integration test opens a loopback socket and can fail in environments that prohibit local networking. GitHub Actions runs workspace checks on pushes to main and pull requests. Review the Actions tab for results. The Pages deployment workflow publishes the `dist` directory after pushes to main.

## 14. Administration and data protection

### Access

Browser mode has no application authentication. Anyone with access to the browser profile may access its stored records. Use a protected device and separate OS/browser profiles. Do not treat browser mode as a secure multi-user CRM.

Server mode provides registration, password hashing and session cookies. Each registration creates a separate workspace. There is no team invitation, SSO, MFA, granular role management or self-service password recovery in the current implementation. Plan these controls before onboarding a team.

### Backups and recovery

For browser records, export each required view and store copies in an approved encrypted location. These files do not include all settings or a complete audit trail. Clearing site data can erase the workspace.

For SQLite, arrange regular consistent backups with SQLite's backup facilities or an equivalent application-aware process. The server uses write-ahead logging, so copying only the main database file while it is running can omit recent changes. Restrict backup access and test restoration in an isolated environment. Maintain retention and deletion procedures appropriate to your organization.

### Responsible data handling

Record only information needed for legitimate business work. Track source and consent where applicable. Honor opt-outs in all connected outreach tools. Establish retention rules, a process for correction and deletion requests, and a review of applicable privacy and communications obligations. No compliance certification is implied by using the application.

## 15. Troubleshooting

| Symptom | What to check |
| --- | --- |
| Old colors or missing logo | Refresh with Ctrl+Shift+R, check the GitHub Actions deployment and confirm the site URL. |
| Empty dashboard | Verify the browser profile, site address and storage mode. New workspaces start empty. |
| Records disappeared | Check whether site data was cleared or a private window was used. Restore from available exports or backups where possible. |
| Save fails | Read the notification. Check required name, email format, duplicate email and score range. Check browser storage availability or server logs. |
| CSV import fails | Check file size, header names, row count, quoting and score values. Try a small valid CSV. |
| Import skips rows | Check for duplicate emails, missing names and invalid email formats. |
| A search returns no results | Clear filters, check spelling and confirm the data is in the current workspace. Prospect search only searches saved records. |
| Deal missing from a stage | Open the record, check the stage spelling and save a recognized stage. |
| Server unavailable | Confirm the URL, HTTPS certificate, network access and server process. Check the connection settings. |
| Sign-in fails | Check the selected server and account. Confirm browser cookies are permitted. Cross-site cookie restrictions can interfere. |
| Another device has no records | Browser storage is device-specific. Use a properly deployed shared server for shared persistence. |
| No email or calls occur | Message, sequence and automation records do not send communications in this release. |

For a defect report, record the view, action, error text, browser version and approximate time. Avoid including passwords, session cookies or private contact lists in public issues.

## 16. Feature boundaries and launch readiness

| Capability | Current state |
| --- | --- |
| Contact and company records | Create, edit, delete, search and export |
| Contact CSV import | Available with duplicate checks |
| CRM and pipeline | Deal records, stage editing and desktop drag-and-drop |
| Tasks and meetings | Manual records |
| Prospect search | Local keyword matching |
| AI assistant | Navigation opens keyword search; no model connection |
| Sequences and automations | Editable definitions; no execution engine |
| Email and SMS delivery | Requires provider integration |
| Live contact enrichment and intent | Requires authorized data providers |
| Calling and calendar sync | Requires provider integration |
| Billing and subscriptions | Not implemented |
| Shared accounts | Optional Python server with isolated workspaces |
| Enterprise security and compliance | Further implementation and independent review required |

Before a commercial launch, prioritize a managed hosting and database strategy, team authorization, account recovery, email verification, abuse controls, monitoring and backups. Integrate licensed data and communications providers with consent enforcement. Add billing, background processing and model integration with appropriate safeguards. Test security, privacy, recovery and end-to-end workflows before inviting customers.

## 17. Quick reference

| Goal | Start here |
| --- | --- |
| Add a person | People Search → Add contact |
| Add an organization | Company Search → Add company |
| Load a contact list | People Search → Import CSV |
| Find matching saved prospects | AI Assistant → enter search terms |
| Group contacts | Lead Lists → add list |
| Track a deal | Sales Pipeline → Add deal |
| Complete a follow-up | Tasks → Edit → set status to Done |
| Review totals | Dashboard or Reports & Analytics |
| Review changes | Audit Log |
| Change storage | Storage settings or Settings → Server connection |
| Visit BlueAIHub | Select the sidebar logo |

## Support and source

- [Live workspace](https://jaknopik.github.io/Lead360-AI/)
- [Source repository](https://github.com/jaknopik/Lead360-AI)
- [GitHub Actions](https://github.com/jaknopik/Lead360-AI/actions)

Use the repository's Issues page for non-sensitive bug reports. Include reproduction steps and remove personal data before attaching screenshots or files.
