# Architecture rules
- Post reactions reuse post_likes with one reaction per member/post; Feed and profiles share reaction summaries under existing RLS, preserving legacy likes and avoiding row-count caps.
- Registry imports reconcile by CPF, then Lion number, then normalized name with compatible birth date against stored records only; each stored record is claimed by at most one sheet row, so homonyms stay separate and legacy duplicates never block an import.
- First-access manual acceptance wraps authenticated screens at the root, with immutable owner-readable receipts written only by an authenticated SQL function; activate a document only with its real privacy-policy URL/version so missing legal content never produces a false acknowledgment.
- Legal-document reads expose enabled versions publicly and previously accepted versions only to their recipient, so unpublished documents cannot be enumerated.

- Home-screen installation uses a static manifest and icons with root head links only; do not add an app-shell service worker unless offline support is requested, to keep previews and updates cache-safe.

- The signup club directory uses a public read-only SQL function exposing only club IDs, names and cities, called through a publishable server client; this supports signed-out registration without exposing club owners or widening table access.
- Each sidebar destination has a dedicated content route and an entry in the shared menu registry, so navigation and access-level configuration stay aligned.
- Member awards use recipient-scoped reads and explicit laurear view/create/edit permissions in RLS; edits preserve original attribution and automatically record the latest editor and timestamp, while deletion stays blocked.
- Events, clubs and missions SELECT policies require an active approved member or a server-verified administrator; signed-out signup uses only the minimal club-directory function to avoid exposing full records.
- Profile award sections reuse LionsAwards with the viewed recipient ID; database visibility rules remain authoritative so visiting a profile does not widen award access.- Poll votes are readable only by the voter; members see totals through a security-definer results function, and the vote insert policy enforces the poll's start/end window so results stay anonymous and timing can't be bypassed.
- Super administrators live in a server-managed table; DB functions, a profile trigger and the password-reset server function refuse changes to them, so UI hiding is never the only protection.
- Event forms store questions as JSON on the form row; responses are one per member and readable only by the respondent, admins or the event creator.
- IDLL certificates render on the official art with participant/signer data from idll_* tables; signers may only update their own drawn signature (trigger locks other fields), so signatures cannot be forged by other users.
- Delegate credential emails are sent server-side (admin-checked server function) via the managed email helper to the member's login email; the browser never chooses template or content.
- Comment moderation hides instead of deleting: only a SQL function gated by the `comment-moderation` matrix permission sets the hidden marker, and the comment SELECT policy limits hidden rows to their author and moderators, so offensive text cannot be read through the API. Non-menu permissions live in EXTRA_PERMISSIONS and use the `approve` column.
