# Atelier · Studio guide

Open **admin/index.html** in a current desktop browser. The editor includes the portfolio, sample artwork and the complete gallery engine. It works without a build step. Keep your editor and backups private. Only publish the gallery file you export.

## Your first exhibition

1. In **Artist profile**, replace the name, studio photograph, email, statement and optional signature. The supplied artist, artworks and biography are examples. Check the inquiry email before publishing. Contact opens the visitor’s email app.
2. Select a picture under **Artworks** to edit it. Use **Replace** or choose an existing image. Enter its title, medium, size, year, image description and story. Add detail views for texture or a reverse side. Choose the room, frame finish and scale. Preview in room, then save.
3. For a series, upload multiple JPEG, PNG or WebP files to **Media library** and use **Create drafts**. Use **Select unused** to start with new images. A replacement affects the work you are editing. Reusing the original elsewhere preserves those references.
4. Set finished pieces to **On view**. Drafts and archived items stay in the studio. Use the menu on each work or select several cards to change their status. In **Exhibition**, drag rows or use the up and down arrows. The first work appears through the opening doors.
5. In **Site settings**, choose the pace, entrance, zoom, wall labels, contact copy and other display options. **Preview** opens the actual exhibition. The phone icon lets you check a narrow viewport. The slash key focuses search. Ctrl or Command + S saves an open artwork or settings form.
6. **Publish → Download gallery HTML** creates a self-contained snapshot that works offline. Re-export to update that file. To update a hosted gallery from Supabase, follow the steps below.

## Local saves and backups

Use the Save button in each form. The browser stores completed edits locally using IndexedDB and keeps up to 15 local restore points. They belong to this browser profile and site origin. A preview address, a hosted editor and a downloaded file may have separate storage. If the editor reports unsaved data, export a backup before closing.

**Backups → Download backup** saves a portable JSON copy of the entire current catalogue including private notes, prices and image files. You can import it on another device. You can also import the earlier self-contained Artist Portfolio.html or a standalone gallery exported by Atelier. Public HTML does not contain private records. The connected index.html has no catalogue inside it.

Use web-sized files with a maximum of 20 MB each. The gallery uses original uploads including embedded metadata. Strip any private location or camera information before uploading. For best performance keep most files below 2 MB. Local storage limits depend on the browser. The CMS and standalone gallery load images into memory, so very large catalogues take longer.

## Connect to Supabase

Use a fresh Supabase project for one portfolio. If reusing an existing project, review its existing policies on storage.objects. Broad policies can grant access in addition to the policies supplied here.

1. Open Supabase SQL Editor. Run **admin/supabase/schema.sql** once. It creates the private workspace, editor allowlist, version history, public edition and storage buckets. You can also download the same SQL from the **Supabase** panel in Atelier.
2. Create an email/password user in **Authentication → Users**. Confirm the account. In the Atelier **Supabase** panel, enter that address in step 2 and choose **Copy editor SQL**. Run the copied statement in SQL Editor. Verify the editor appears in the atelier_editors table. Creating an ordinary Auth user alone does not grant editing access.
3. In the project’s Connect panel, copy the project URL and publishable key. The legacy anon key is also accepted. Enter those in Atelier together with the editor account email and password. Never use a service-role or secret key. The editor keeps session tokens in memory and saves the URL and public key locally after sign-in.
4. Choose **Save cloud draft** for a private snapshot of the workspace, including unused media and inventory fields. On another device, sign in and choose **Load latest draft**. The editor checks the revision before saving and asks before replacing a different cloud draft. Save a local backup before resolving conflicting edits. Cloud history retains the latest 20 commits.
5. Choose **Publish → Publish to Supabase**. Confirm the selection. This saves the private workspace and publishes only on-view works, their selected images, public details and the artist profile. Hidden prices and private inventory fields are omitted.
6. Choose **Download index.html** in the Supabase panel. Use the exported file as the public index.html on your host. Keep the copy of the original gallery in your source folder for future builds. It includes the room textures and fonts. It reads the current published edition from Supabase on each new page load. Publish future edits from the CMS without replacing the file. Export a new connected file if you switch projects, rotate the public key or upgrade the gallery engine.

## Access and removal

- Every editor on the allowlist can manage the same portfolio. To revoke access, remove that user’s row from public.atelier_editors in the Supabase dashboard. Do not put service keys in a browser.
- The atelier-vault bucket holds private uploads. The atelier-public bucket serves published images. Files use immutable names so earlier versions keep their images. Removing a work from the gallery or using Unpublish does not revoke previously shared image URLs, cached pages or downloaded snapshots.
- For permanent removal, also remove the corresponding objects in Storage and any backups. Check which earlier editions use them first. The current public edition references its files in public.atelier_live. Private history can reference files in the vault.
- On a shared computer, sign out and use **Backups → Clear local data** after making a backup. Sign-out alone leaves local edits available in that browser.
- If the editor is opened inside a restricted preview that blocks downloads or storage, open the downloaded admin/index.html in a normal browser tab.
