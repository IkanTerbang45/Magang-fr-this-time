# Donation removal

The donation feature was removed from the running application and the local `BackendTgs.db`. The previous version is archived for reference when the feature is rebuilt.

## Backup

The backup is in `.donation-backup/before-removal/`. Git ignores this local directory so the database backup and previous server configuration stay out of commits.

| Backup | Contents |
| --- | --- |
| `source/` | The 17 affected source and asset files as they existed immediately before this change, with their original paths |
| `donations.sqlite` | The original `Donations` schema, its rows and any proof images, the donation-only audit rows in `DonationAdminLogs`, and the original audit schema and SQLite sequences in `BackupMetadata` |
| `manifest.json` | SHA-256 hashes for the source snapshots and the archived row counts |

The live database contained **0 donation records** and **0 donation audit entries** when backed up. The archive was opened and checked before the live schema was changed. Use the source snapshots as a reference or restore individual sections after comparing them with the current files. To restore old records into a future version, inspect and import the archive as a separate database.

## Application changes

| File | What changed |
| --- | --- |
| `Server.js` | Removed donation form, submission, listing, details, deletion, verification, rejection, and proof-photo routes. Removed donation table creation, schema additions, dashboard and account totals, the homepage donor count, and the donation audit category. Replaced the two donation-oriented contact handlers with one general WhatsApp message redirect. |
| `views/include/header.ejs`, `views/include/footer.ejs` | Replaced donation navigation with **Hubungi Kami**. |
| `views/homepage.ejs`, `public/home.css` | Replaced the headline donation link with **Kenali Kami**, removed the donor statistic, and resized the statistics grid to two columns. |
| `views/about.ejs` | Kept the contact banner as a general inquiry prompt and removed its donation button. |
| `views/contact-us.ejs`, `public/contactus.css` | Converted the page into a general contact form. Removed donation prompts and fund-allocation content, and used the same WhatsApp and telephone contacts as the footer. |
| `views/userprofile.ejs` | Removed the donation amount and its currency formatter. The admin post count still appears in the account view. |
| `views/dashboard/overview.ejs` | Removed donation navigation and the donation total card. |
| `public/script.js` | Removed the unused donation-form validation and submission handler, including its call to `/donasi`. |
| `views/quickdonate.ejs`, `views/single-donasi.ejs`, `views/dashboard/data-donasi.ejs`, `views/dashboard/list-donasi.ejs` | Removed the standalone donation views after copying them to the backup. |
| `Resources/panti/donors.svg`, `Resources/HS 1.svg` | Removed the current and legacy donor statistic icons after copying them to the backup. |
| `.gitignore` | Added the local backup directory to the ignore list. |

The former endpoints were `GET /quickdonate`, `POST /donate`, `GET/POST /dashboard/data-donasi`, `DELETE /dashboard/data-donasi/:id`, `GET /dashboard/list-donasi`, `GET /single-donasi/:id`, `POST /single-donasi/:id/verify`, `POST /single-donasi/:id/reject`, and `GET /photo/donation/:id`. They now return **404**.

## Database changes and verification

- Dropped `Donations` from `BackendTgs.db` after comparing its schema and rows to the backup.
- Rebuilt `AdminLogs` without the donation action. Preserved all other audit rows, IDs, and the existing sequence value.
- Verified foreign keys, SQLite integrity, and other table row counts.
- Tested the remaining public pages, account view, admin overview, and general contact redirect. Checked Home and Contact in Chrome at widths from 320 to 1440 px.

## Follow-up

Restored the homepage’s **36 Donatur Rutin** statistic and its original icon. The number is a fixed display value in `views/homepage.ejs`, and the homepage statistics grid is back to three columns. No donation data or endpoints were restored.
