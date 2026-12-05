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

The first device to sign in uploads its local data if the cloud account is empty. Later devices download it. This simple single-document sync works best when you finish editing on one device before using the other; simultaneous edits can overwrite each other.

## Publishing

The repository should be private. GitHub Pages publishing from private repositories requires a supported GitHub plan, and ordinary GitHub Pages sites are publicly accessible. The `1995` screen does not change that. If secure access is required, deploy the same static files behind a server-side access gate on a suitable host.

