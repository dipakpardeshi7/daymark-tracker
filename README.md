# Daymark

A daily goal, task, and learning tracker made with HTML, CSS, and vanilla JavaScript. Open `index.html` directly for local use. Your data is saved in the current browser's LocalStorage.

## Access and privacy

The tracker has no site password. The repository and GitHub Pages site are public. Goals, tasks, and reports are kept in each browser's LocalStorage and are not uploaded to GitHub. Someone with access to that browser can read its LocalStorage data.

## Syncing laptop and phone

LocalStorage does not sync between devices. To enable the included optional sync path:

1. Create a private Supabase project and run `supabase-setup.sql` in its SQL Editor.
2. In Supabase Authentication, create an email/password user for yourself. Use a strong password.
3. Put the project's URL and **publishable/anon** key into the `CLOUD` object at the top of `script.js`. Never use a secret or service-role key in browser code.
4. Open the tracker on each device, select **Sync devices**, and sign in with the same email/password.

Each device keeps a local copy. The app syncs after edits, when it regains focus, and every 30 seconds while open. Goals, tasks, schedules, and deletions are merged by their latest change time. Edits made at the same instant on separate devices can still conflict; the latest edit to that item wins. The app needs internet access to exchange changes, then keeps a local copy for offline use.

Use **Check updates** to fetch and merge the latest available data into the current device. Use **Update tracker** to send this device's changes to the sync service. Both buttons explain when account setup or sign-in is needed and report the result after you press them.

## Publishing

GitHub Pages requires this repository to be public on the current GitHub account. The Pages site and its source files are publicly accessible. Personal goals, tasks, and reports remain in each browser's LocalStorage unless a sync service is connected. If secure access is required, deploy the same static files behind a server-side access gate on a suitable host.

