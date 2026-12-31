# ARACS FairDraw · New Year Challenge 2027

The public page is `index.html`. Staff use `staff.html`. Both pages use plain HTML, CSS and JavaScript. There is no frontend build, framework or application server. The database and the signed draw run on Supabase.

## Current connection

The included `config.js` points to **SAYL-DECEMBER2026**. The FairDraw migration and the JavaScript Edge Function `fairdraw-draw` are already installed there. **Do not run the migration again on that project.** The browser receives a publishable key only. Never put a secret or service-role key in these files.

The project shares its Supabase Auth accounts, email settings, usage limits and service credentials with SAYL. FairDraw has separate tables in the `fairdraw` schema, scoped RPC functions and its own browser session key. Existing Auth users may use their existing credentials. A FairDraw signup is also a project Auth account. Review what existing SAYL policies allow any authenticated account to see before opening public registration. For strict separation, move to a dedicated project.

## Open the site

Serve this folder with any static HTTP server. For example, run `python3 -m http.server 3000` and open http://localhost:3000. For a public site, serve only the HTML, CSS, root JavaScript files and `assets/` over HTTPS. Keep the source archive, tests, SQL and Git directory outside the public web root. HTTPS or localhost is required for proof verification.

Registration starts in **Coming soon**. Visitors can download a private JSON draft and import it when registration opens. The draft stays on the visitor’s device until submission. An account is required to submit. No sample accounts, entries or dates are included.

## Before registration

1. In Supabase Auth → URL Configuration, allow the exact hosted public page URL used for confirmation emails, including the trailing slash or `index.html` as applicable. Preserve the other app’s URLs and site settings. If a redirect is missing Supabase may return users to SAYL’s configured site. Confirm email signups are enabled. Configure suitable SMTP and delivery limits before inviting participants. Supabase’s built-in mail service may only deliver to project team members. Test signup and confirmation with a real permitted mailbox.
2. Set `ANNOUNCEMENT_URL` in `config.js` to the public competition post. It defaults to the ARACS Instagram profile. Confirm the rules, contact links, evidence handling, retention period and prize scope with the organizers.
3. Use an existing **confirmed** Supabase Auth account for the first organizer. Copy its UUID from Authentication → Users. In the project SQL editor, replace the placeholder and run the following once. Confirm that it returns one row. Never grant staff access based on a public registration field.

```sql
insert into fairdraw.staff (uid, role)
select id, 'organizer' from auth.users
where id = 'REPLACE_WITH_CONFIRMED_USER_UUID'::uuid
  and email_confirmed_at is not null
returning uid, role;
```

Use `reviewer` instead of `organizer` for review-only staff. Both roles can read private entries and make eligibility decisions. Only organizers can change dates, publish, lock and run the draw. Staff accounts cannot submit entries. No default staff user was added.

4. Sign in at `staff.html`. Set the opening and closing times in Africa/Algiers (UTC+1). Review the saved times. Changes are blocked after closing. Use a separate test project for a full rehearsal including the signed draw. Never use the official contest for a trial.
5. Test public access, cross-account isolation, staff access and email delivery again on the final domain. Protect staff accounts, confirm the project backup policy and check all shared quotas.

## Run the competition

- Each confirmed participant provides a name, location, Instagram handle, optional team name, project details and an optional HTTPS evidence link. The database assigns a permanent number. It blocks duplicate accounts, handles and nonempty team names. Staff must still check duplicate people or teams using different details.
- Check the published social steps, evidence, ownership, problem and feasibility manually. Treat evidence links as untrusted. Do not enter credentials on a submitted site. Never ask for public disclosure of an idea. Participants see the review status and message under **My entry**. Ask for corrections or missing evidence by message and handle replies privately via the official email.
- After closing, publish the provisional numbers. Allow time for corrections. Resolve every pending review and check the final list before locking. The list must contain at least one eligible entry.
- Lock once and schedule a future draw at least ten minutes away. The actual time aligns with the first drand Quicknet round at or after the requested time. There is no unlock or redraw button. Make a public, timestamped announcement of the list file, its SHA-256, algorithm version, count, lock time and round before that round occurs. Encourage entrants to keep a copy. A database owner has privileged access, so independent records matter.
- At or after the scheduled time, an organizer selects **Verify & publish winner**. If drand is unavailable or verification fails, pause, refresh the status, then retry the same round. Never substitute another source. The server writes a single result in a locked transaction. The public page polls for updates. Download the JSON proof from **Draw & results** and verify it. Contact the winner through their registered email.
- There is no automated social verification, general notification mailer, private file storage, post-lock correction workflow or custom domain deployment. Sign-up confirmation emails are handled by the shared Supabase Auth service. For a material error after locking, suspend the competition and publicly document a resolution before taking any further action.

## Verify the result

The implementation is readable in `verify.js`. The list is the ASCII entry numbers in ascending byte order, one per line, UTF-8, LF, no trailing newline. Hash the exact downloaded file with `sha256sum eligible.txt`. Compare the hash and posted round to an announcement saved before the draw.

The function verifies the round’s BLS signature with the pinned [Quicknet key](https://api.drand.sh/52db9ba70e0cc0f6eaf7803dd07447a1f5477735fd3f661792ba94600c84e971/info). The signed message is SHA-256 of the eight-byte unsigned big-endian round. Randomness is SHA-256 of the raw signature, encoded in lowercase hex.

The v1 seed is `ARACS-2027|v1|LIST_HASH|ROUND|RANDOMNESS|`. Append a decimal counter starting at 0. Take the first 32 bits of SHA-256 of this UTF-8 string as an unsigned big-endian integer. For N entries, reject values at or above `floor(2^32 / N) × N` and increment the counter. The first accepted value modulo N is the zero-based index. The result hash covers the seed followed by `INDEX|WINNER|LOCKED_AT|DRAWN_AT` with integer Unix seconds. The public verification tool checks the signature, list, index, winner and hash. A file alone cannot establish the actual publication time or eligibility decisions.

## Moving to an empty Supabase project

Run the one SQL file under `supabase/migrations/` in its SQL editor. Deploy `supabase/functions/fairdraw-draw/index.js` with the supplied function configuration. The function validates the bearer token through Supabase Auth and checks the organizer role before fetching a beacon. Leave service credentials in the Edge runtime. Replace the URL and publishable key in `config.js`, then follow the registration checklist above.

## Local checks

No dependencies are needed to serve the site. For the optional tests, provide Node 22+, `@electric-sql/pglite@0.6.4`, Playwright and a Chromium executable (set `CHROME` if it is outside /usr/bin/chromium). With the local server listening on port 3000, run from this folder.

```sh
node tests/check.cjs
node tests/browser.cjs
```

The first test runs the database migration in memory and verifies a historical signed Quicknet round against test-only entries. The second uses local PostgreSQL with simulated Auth and blocks external writes. They do not exercise production mail delivery or perform a live official draw.

## Assets

The ARACS mark comes from the ARACS Technologies public website. The bulb illustration was created for this page. The fonts, Lucide icons, Supabase browser client and Noble BLS verifier are bundled locally. See `assets/LICENSES.txt` for attribution.
