# Daymark

Daymark is a daily goal, task, and Study tracker in HTML, CSS, and vanilla JavaScript. The tracker runs on [Cloudflare](https://daymark-tracker.qaevolveofficial.workers.dev/) and [GitHub Pages](https://dipakpardeshi7.github.io/daymark-tracker/). Data stays in the browser's LocalStorage unless a sync account is configured. The public GitHub repository does not contain personal tracker data.

## Current features

- Goals have priorities, manual **Mark as done** and **Undo**, and a completed list showing dates and linked task progress. Goals created before date tracking show that their creation date is unknown.
- Tasks have categories, estimated hours and minutes, priorities, recurring schedules, and optional **Must do** tracking. A recurring task can be skipped or unskipped for one date. The month calendar shows completed, pending, upcoming, and skipped days.
- Pending Tasks has date arrows, a date picker, and filters. Daily Notes supports multiple dated entries linked to a goal or task. Page URLs include the menu and selected date.
- Study has separate subjects, topics, exercises, revision, and logged study sessions. Subjects can be reordered with the handle or keyboard arrow keys. Learning task reports can add study time without double counting.
- An exercise can be marked solved only after the student provides a GitHub work URL and confirms that the code was pushed. Imported exercise source URLs are separate from student submissions. The app records the link and confirmation; it does not verify the push or code automatically. Older solved records remain visible without a submission link until resubmitted.
- Study lists can be imported from a public GitHub repository or CSV, XML, JSON, and Excel. **Backup data** exports tracker and Study data together; **Restore backup** makes a copy of the current data before replacing it.

## Data and accounts

LocalStorage is separate on each device. Sign in, registration, Google sign in, and cross-device sync are coded as an optional Supabase-backed path, but are **not active on the published site** because no authentication project URL and publishable key have been configured. Until that happens, the Sync dialog explains that data remains local.

Each web address has separate browser storage. To move existing data from GitHub Pages or a local file to Cloudflare, open the old address and select **Backup data**, then open the Cloudflare address and select **Restore backup** with the downloaded JSON file. Repeat on each browser where you have separate data; restoring replaces the destination's data, so export a backup there first if needed.

To enable accounts, create a Supabase project, run [`supabase-setup.sql`](supabase-setup.sql), configure email and Google providers in Supabase Auth, set allowed redirect URLs for the deployment, and provide the project URL and **publishable/anon key** in `window.DAYMARK_CLOUD` before `script.js` runs. Never place a service-role key in browser code. The project uses row-level security so each account can access only its own `tracker_data` row. The same account must be used on laptop and phone. Keep regular JSON backups, especially before switching devices.

Cloudflare currently serves the static tracker at its `workers.dev` address. The 10 PM IST GitHub activity check is prepared in [`cloudflare/worker.js`](cloudflare/worker.js) and [`cloudflare/wrangler.toml`](cloudflare/wrangler.toml). It watches repositories from solved exercise submissions, writes results to `github_activity`, and shows them in My Progress when accounts are connected. It is **not deployed or running** yet; deploy the Worker after configuring the account service and the `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` Worker secrets. An optional `GITHUB_TOKEN` increases API access. Never expose these secrets in browser code or the repository. Repository activity alone cannot prove which student wrote the code.

## Development

Open `index.html` or serve the directory with a local static server. Run `node --check script.js`, `node --check study/app.js`, and `node study/checks.js` for the available code checks. The Orbit theme is in `orbit.css`.

