# Files in Serendipity Messages

How a PDF, TXT or Markdown file sent along with a text is kept (Conductor
`serendipity/t-078`). Silas chose the private kindrobots folder for them on
2027-01-01, over keeping the bytes in the database.

## Where a file is

- The bytes are at `PRIVATE_PATH/serendipity-files/vault/<user id>/<uuid>.<ext>`.
  In production `PRIVATE_PATH` is `/app/private`, which is
  `/mnt/user/pc/kindrobots/private` on Alexandria. It is never under
  `public/images`, and no route serves the folder itself.
- `ChatMessageAttachment` holds one row per text: kind, download name, size,
  maturity flag and `storageKey`. Its `bytes` column is unused and can be
  dropped in a later migration.
- The folder is named `vault` on purpose: Serendipity's folder reader
  (conductor `ops/home-server/files_index.py`) never opens a file under a folder
  with that name, so she cannot read attachments through Alexandria `pc`.
- Anyone who can open the `pc` share can open these files, and the nightly
  database backup does not hold them. Silas chose the folder knowing both.
- In production the folder has to be a mount of its own. If it is not there,
  sending, opening and deleting files fail with a plain message, and texts
  without a file keep working.

## Sending

- Administrator only, one file per text, from the same Attach button as
  pictures. `POST /api/chat-threads/:id/messages` takes a form instead of JSON.
  Thread ownership and the role are checked before the body is read, and the
  body is cut off at the limit even without a Content-Length.
- 25 MB a file, 500 files and 2 GB an account (`utils/chatFile.ts`). The account
  limits are checked before the write, not inside a transaction.
- The extension picks the kind and the bytes have to match: a PDF header and
  end marker, or valid UTF-8 without control characters. Files are not scanned,
  and the site never opens or renders one.
- The file is written first and its row is saved with the text. If the text
  cannot be saved, the file is removed again.

## Downloading

`GET /api/chat-threads/:id/files/:messageId` needs the signed-in owner of the
thread. A mature file is not named or served while mature content is off. It is
always a download (`application/octet-stream`, `nosniff`, `private, no-store`).

## Deleting

Deleting the text, its chat or the account deletes the file. The file goes last,
inside the same transaction: if the folder is away or the file will not go, the
text stays and says so. A thread started from a reply does not get a copy.

## Not read

No model, tool or provider gets the name or contents. The reply is told only
that there is a file it cannot open, so that it does not make up what is in it.
Reading documents is `serendipity/t-071`.
