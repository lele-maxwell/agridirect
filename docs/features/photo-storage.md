# Feature: lighter lists, real photos only, no unused files

**Status:** approved
**Date:** 2026-12-23

## Who needs it and why

- **Buyers on 3G:** a product card about 170 px wide loaded the full 1280 px photo.
- **Everyone:** the server checked a file's size, not that it was a photo.
- **The team:** photos of deleted listings, replaced shop photos and unfinished uploads stayed on the server.

## 1. A small copy for lists

- The phone makes two JPEGs: the photo (longer side at most 1280 px) and a small copy (at most 480 px).
- The small copy is `<name>_s.jpg` next to `<name>.jpg`. It goes first; the API records it when it is there.
- The API gives each photo as `url` and `small`. `small` is the full photo when there is no small copy
  (photos sent before this change), so nothing breaks.
- Cards, seller lists and the row under a gallery use `small`. The big photo and the full size view use `url`.
- If only the small copy fails, the photo is still kept.
- A shop's profile photo is now at most 640 px: it is only ever shown as a circle.

## 2. Is it really a photo?

- When a file is recorded, the API reads its first bytes and checks they are those of the JPEG, PNG or
  WebP its name says. If not, it answers `not_a_photo` and deletes the file at once.
- The same check covers shop photos and certificates.
- If storage does not answer, the API now says "try again later" (503), so the app keeps the photo in its
  outbox. Before, it was treated as refused.
- **Limit:** this checks the kind of file, not the picture. The team still looks at every new listing.

## 3. Deleting unused files

- Once a day (first run a minute after the API starts) the API lists the three buckets and deletes files
  that no listing, shop or cooperative uses.
- **Safety rules:**
  - only files older than **two days**, so an upload still on its way is never touched;
  - only names in our own shape (`listings/<id>/<32 hex>.jpg` and so on), so anything put there by hand stays;
  - nothing at all if the database knows no files (a new or empty database next to a full storage);
  - it stops if the database or the storage does not answer.
- The log says how many were deleted. Deleted files cannot be brought back, except from the backup.
- **When restoring a backup:** restore the database and the files from the same night, before starting the API.

## 4. A lighter home page

The banner and the handshake picture are saved again as WebP.

## Works offline? How?

As before: both sizes wait together in the outbox. The app keeps the newest 100 photos it has shown (was 60,
now that most are small).
A photo that is waiting now also goes out from the Manage listing and edit pages. Before, only "My produce" sent it.

## Tried for real (2026-12-23)

- A 1280 px photo of 129 KB got a small copy of 32 KB, and the lists asked for the small one. Older photos still show.
- A web page and a PDF named `.jpg` were refused as listing photo and shop photo, and deleted. Certificates use the
  same check but were not tried.
- The connection dropped between the small copy and the photo: both were sent later, once.
- The clean-up deleted exactly the 5 files a check by hand had listed, and kept an unused one from the same day.
- **Not tried:** a real phone, and a real 3G network.

## Out of scope

Making small copies of old photos, WebP for sellers' photos, loading pictures only when they scroll into view.
