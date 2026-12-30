# Private documents in Serendipity Messages

**Review only.** This branch proposes an additive empty table. It does not enable
uploads, changes to Messages, model capabilities, or deployment. Do not merge or
apply the migration without explicit approval.

## Shape and limits

- One document per sent user message at first. The existing picture lane stays
  separate. The proposed table uses the message ID as both primary key and foreign
  key; no duplicate owner, thread, or generated public ID. It contains a verified
  PDF/TEXT/MARKDOWN kind, display/download name, byte count, maturity flag and
  bytes. SQL checks the actual byte count and a 2 MiB per-file ceiling. Ordinary
  chat queries see no document bytes; a thread response explicitly selects only
  metadata.
- Suggested initial account guardrails: maximum 100 retained files and 50 MiB,
  enforced transactionally, not with a racy parallel count. Keep existing chat
  authorization and do not add a broader role or machine-key permission. Decide
  whether first use should be Admin-only before implementing a route.
- Accept only .pdf, .txt and .md as an initial allowlist. Infer kind on the
  server, not from a filename or browser Content-Type. Require valid UTF-8 text,
  reject control/binary data, enforce allowed extensions, and use a bounded PDF
  validator that fails closed on malformed, encrypted or active content
  (scripts, actions or embedded files). If no sufficiently bounded PDF validator
  is approved, leave PDF disabled. No archives, HTML, SVG, office documents,
  executables or media in this lane. No URL imports, metadata tool calls or
  arbitrary fetch.
- Normalize a proposed display name to a short plain filename, replace path and
  control characters, use the extension for the verified kind, and never store
  or expose a filesystem path. Never use a filename as an HTML fragment or an
  instruction.

## Runtime contract to implement separately

- Reuse Messages send: select/remove locally, then stream one limited multipart
  request and atomically write the verified bytes with their message. Keep the
  regular JSON and current picture transport unchanged. Check ownership before
  consuming upload bytes, reject oversize bodies even without Content-Length,
  preserve retry idempotency and enforce quotas under concurrent sends. An
  abandoned selection or failed transaction leaves no persistent blob. Do not
  queue analysis automatically; a file-only message can save without a model.
- Download only on an explicit same-origin authenticated request. Require the
  established viewer, thread owner, exact message/thread association and current
  maturity eligibility on every read. Wrong owner, mismatched thread and
  ineligible requests get no metadata or bytes. Force a download with a sanitized
  Content-Disposition filename, application/octet-stream, nosniff and
  private/no-store. No public, reusable signed URLs, inline PDF/Markdown rendering,
  automatic browser fetch, or cross-account reattachment.
- A document lives exactly as long as its message: delete the message or thread
  and the foreign key deletes the bytes. Do not copy files with thread branches
  or export them by default. Backups follow the site's existing private
  datastore retention; active-row deletion is not immediate backup deletion.
  Confirm the retention and database/backup growth budget before rollout.
- Do not pass contents, names or bytes to TextJob, another provider, a preview
  generator, indexer or tool. The UI calls it a saved document, not a read
  document. Analyze files only under separately authorized t-071.

## Before approval and rollout

1. Review the suggested account quota, Admin-only scope, and backup policy.
2. Synthetic isolated MariaDB 11.8.9 bootstrap verified limits, ownership
   relationships, and cascades against the exact draft. Capture target-version
   parity in a disposable fixture if needed before rollout; do not run this draft
   against production.
3. Build runtime separately and verify private read, wrong-account and
   wrong-thread denial, maturity toggles, malformed byte signatures, streamed
   size cap, quota races, filename injection, safe download headers, retry,
   message/thread deletion, reopen and no provider forwarding. Use only
   synthetic fixtures at phone and desktop widths.
