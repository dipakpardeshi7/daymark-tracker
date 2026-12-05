# Daymark

A daily goal, task, and learning tracker made with HTML, CSS, and vanilla JavaScript. Open `index.html` directly for local use. Your data is saved in the current browser's LocalStorage.

## Access and privacy

The access code is `1995`. On a static site this is only a convenience lock: visitors can inspect the JavaScript, find the code, and bypass the screen. Do not use it to protect sensitive information. A private GitHub repository does not make a GitHub Pages site private. For real site access control, use a host with server-side authentication or GitHub Enterprise Cloud's private Pages feature.

## Syncing laptop and phone

LocalStorage does not sync between devices. To enable the included optional sync path:

1. Create a private Supabase project and run `supabase-setup.sql` in its SQL Editor.
2. In Supabase Authentication, create an email/password user for yourself. Use a strong password distinct from the four-digit access code.
3. Put the project's URL and **publishable/anon** key into the `CLOUD` object at the top of `script.js`. Never use a secret or service-role key in browser code.
4. Open the tracker on each device, select **Sync devices**, and sign in with the same email/password.

Each device keeps a local copy. The app syncs after edits, when it regains focus, and every 30 seconds while open. Goals, tasks, schedules, and deletions are merged by their latest change time. Edits made at the same instant on separate devices can still conflict; the latest edit to that item wins. The app needs internet access to exchange changes, then keeps a local copy for offline use.

Use **Check updates** to fetch and merge the latest available data into the current device. Use **Update tracker** to send this device's changes to the sync service. Both buttons explain when account setup or sign-in is needed and report the result after you press them.

## Publishing

The repository should be private. On the current GitHub account, Pages is disabled for private repositories and asks for an upgrade or public visibility. Ordinary GitHub Pages sites are publicly accessible; the `1995` screen does not change that. If secure access is required, deploy the same static files behind a server-side access gate on a suitable host.

