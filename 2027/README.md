# ARACS FairDraw · New Year Challenge 2027

The public page is `index.html`. Staff use `staff.html`. Both pages use plain HTML, CSS and JavaScript. There is no frontend build, framework or application server. The database and the signed draw run on Supabase.

## Current connection

The included `config.js` points to **SAYL-DECEMBER2026**. The FairDraw migrations and the JavaScript Edge Function `fairdraw-draw` are already installed there. **Do not run the migrations again on that project.** The browser receives a publishable key only. Never put a secret or service-role key in these files.

The project shares its Supabase Auth accounts, email settings, usage limits and service credentials with SAYL. FairDraw has separate tables in the `fairdraw` schema, scoped RPC functions and its own browser session key. Existing Auth users may use their existing credentials. A FairDraw signup is also a project Auth account. Review what existing SAYL policies allow any authenticated account to see before opening public registration. For strict separation, move to a dedicated project.

## Open the site

Serve this folder with any static HTTP server. For example, run `python3 -m http.server 3000` and open http://localhost:3000. For a public site, serve only the HTML, CSS, root JavaScript files and `assets/` over HTTPS. Keep the source archive, tests, SQL and Git directory outside the public web root. HTTPS or localhost is required for proof verification.

Registration starts in **Coming soon**. Visitors can download a private JSON draft and import it when registration opens. The draft stays on the visitor’s device until submission. An account is required to submit. The official dates are stored in Supabase. No sample accounts or entries are included.

## Before registration

[Landing page](https://aracs.tech/2027/) · [Staff portal](https://aracs.tech/2027/staff.html) · [Instagram](https://www.instagram.com/aracstech/)

1. **Email confirmation.** The GitHub Pages address redirects to `https://aracs.tech/2027/`. Add that exact address to [Supabase Auth redirect URLs](https://supabase.com/dashboard/project/pbckupyteiyklcdrcmem/auth/url-configuration). Preserve the existing Site URL and allowed redirects. This version requests a single return URL even when a visitor uses `index.html` or follows a link with tracking parameters. Test the deployed signup flow with a permitted mailbox. Confirm the message arrives, the link returns to FairDraw and login succeeds. Review [SMTP](https://supabase.com/dashboard/project/pbckupyteiyklcdrcmem/auth/smtp) and [Auth limits](https://supabase.com/dashboard/project/pbckupyteiyklcdrcmem/auth/rate-limits) before inviting the public.
2. **Challenge information.** The social link goes to @aracstech. Set `ANNOUNCEMENT_URL` in `config.js` when the specific post is available. Agree on the evidence retention and deletion procedure, scope of the prize, eligibility rules and contact details before publishing the announcement.
3. **First organizer.** The designated organizer confirmed the email and the role is active in Supabase. Access the [staff portal](https://aracs.tech/2027/staff.html) from the browser that received the FairDraw session. If the email linked to another app, correct the Supabase return URL before requesting another link. Reopening the staff page cannot restore a revoked role. The updated `common.js` adds **Email me a sign-in link** to the staff sign-in dialog for existing accounts. This option must be deployed before it appears online. The original signup link does not set a password. Never share a password or verification link.
4. **Timing.** The live schedule runs for all of January 2027 in Algiers. Registration opens on January 1 at 00:00 and closes at the start of February 1 at 00:00. The last day to enter is January 31. The draw date will be set separately.
5. **Launch checks.** Verify access controls across the shared project, mail delivery, the backup and restore procedure, and available quotas. Test cross-account privacy and staff access before collecting ideas. Rehearse the draw separately. Never use the official contest for a trial.

For additional staff, a project administrator may grant `reviewer` to a confirmed user in the Supabase SQL editor. Check the UUID carefully. Reviewers see private submissions and record decisions. Organizers also manage dates and the draw.

```sql
insert into fairdraw.staff (uid, role)
select id, 'reviewer' from auth.users
where id = 'REPLACE_WITH_CONFIRMED_USER_UUID'::uuid
  and email_confirmed_at is not null
returning uid, role;
```

## Set or recover a password

The standalone `password.html` file can be added alongside the existing `staff.html` in the hosted 2027 folder. It uses the same local assets, configuration and Supabase session. The updated `staff.js` adds a link to it. If you are signed in on that site, open `https://aracs.tech/2027/password.html` in the same browser, check the account email, then choose and confirm a new password. This changes the shared FairDraw and SAYL account. No recovery email is needed for a valid recent session.

If signed out, add `https://aracs.tech/2027/password.html` to the Supabase Auth redirect allowlist without deleting any current URLs. Request a link from that password page and use the latest email link. If you hit the shared email rate limit, pause before retrying. The built-in sender is intended for low-volume testing with team addresses. Configure a production SMTP provider before public registration. Never post a password or recovery URL in chat.

## Run the competition

- Each confirmed participant provides a name, location, Instagram handle, optional team name, project details and an optional HTTPS evidence link. The database assigns a permanent number. It blocks duplicate accounts, handles and nonempty team names. Staff must still check duplicate people or teams using different details.
- Check the published social steps, evidence, ownership, problem and feasibility manually. Treat evidence links as untrusted. Do not enter credentials on a submitted site. Never ask for public disclosure of an idea. Participants see the review status and message under **My entry**. Ask for corrections or missing evidence by message and handle replies privately via the official email.
- After closing, publish the provisional numbers. Allow time for corrections. Resolve every pending review and check the final list before locking. The list must contain at least one eligible entry.
- Lock once and schedule a future draw at least ten minutes away. The actual time aligns with the first drand Quicknet round at or after the requested time. There is no unlock or redraw button. Make a public, timestamped announcement of the list file, its SHA-256, algorithm version, count, lock time and round before that round occurs. Encourage entrants to keep a copy. A database owner has privileged access, so independent records matter.
- At or after the scheduled time, an organizer selects **Verify & publish winner**. If drand is unavailable or verification fails, pause, refresh the status, then retry the same round. Never substitute another source. The server writes a single result in a locked transaction. The public page polls for updates. Download the JSON proof from **Draw & results** and verify it. Contact the winner through their registered email.
- There is no automated social verification, general notification mailer, private file storage, or post-lock correction workflow. Sign-up confirmation emails are handled by the shared Supabase Auth service. For a material error after locking, suspend the competition and publicly document a resolution before taking any further action.

## Verify the result

The implementation is readable in `verify.js`. The list is the ASCII entry numbers in ascending byte order, one per line, UTF-8, LF, no trailing newline. Hash the exact downloaded file with `sha256sum eligible.txt`. Compare the hash and posted round to an announcement saved before the draw.

The function verifies the round’s BLS signature with the pinned [Quicknet key](https://api.drand.sh/52db9ba70e0cc0f6eaf7803dd07447a1f5477735fd3f661792ba94600c84e971/info). The signed message is SHA-256 of the eight-byte unsigned big-endian round. Randomness is SHA-256 of the raw signature, encoded in lowercase hex.

The v1 seed is `ARACS-2027|v1|LIST_HASH|ROUND|RANDOMNESS|`. Append a decimal counter starting at 0. Take the first 32 bits of SHA-256 of this UTF-8 string as an unsigned big-endian integer. For N entries, reject values at or above `floor(2^32 / N) × N` and increment the counter. The first accepted value modulo N is the zero-based index. The result hash covers the seed followed by `INDEX|WINNER|LOCKED_AT|DRAWN_AT` with integer Unix seconds. The public verification tool checks the signature, list, index, winner and hash. A file alone cannot establish the actual publication time or eligibility decisions.

## Moving to an empty Supabase project

Run the files under `supabase/migrations/` in filename order in the SQL editor of a new, empty project. In that new project only, reserve the first organizer with `insert into fairdraw.first_organizer(email) values ('replace-with-your-lowercase-email');` using the chosen email address. Deploy `supabase/functions/fairdraw-draw/index.js` with the supplied function configuration. The function validates the bearer token through Supabase Auth and checks the organizer role before fetching a beacon. Leave service credentials in the Edge runtime. Replace the URL and publishable key in `config.js`, then follow the registration checklist above.

## Local checks

No dependencies are needed to serve the site. For the optional tests, provide Node 22+, `@electric-sql/pglite@0.6.4`, Playwright and a Chromium executable (set `CHROME` if it is outside /usr/bin/chromium). With the local server listening on port 3000, run from this folder.

```sh
node tests/check.cjs
node tests/browser.cjs
node tests/password.cjs
```

The first test runs the database migrations in memory and exercises the Edge handler against a historical signed Quicknet round with test-only entries and simulated HTTP responses. The second uses local PostgreSQL with simulated Auth and blocks external writes. They do not exercise production mail delivery or perform a live official draw.

## Assets

The ARACS mark comes from the ARACS Technologies public website. The bulb illustration was created for this page. The fonts, Lucide icons, Supabase browser client and Noble BLS verifier are bundled locally. See `assets/LICENSES.txt` for attribution.
