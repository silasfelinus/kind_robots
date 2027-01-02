// /server/utils/email.ts
// Brevo (Sendinblue) transactional email. All sends go through
// `sendTransactionalEmail`, which never throws. A mail outage must never turn
// an account action into a 500. Callers get `{ sent: boolean }` and can
// log or ignore the result as appropriate.

const BREVO_ENDPOINT = 'https://api.brevo.com/v3/smtp/email'

// The live site is https://kindrobots.org. This used to say the opposite: the
// default was the Vercel preview host and kindrobots.org was in the LEGACY set,
// so `normalizeAppBaseUrl` took the correct domain that nuxt.config.ts supplies
// and rewrote it to Vercel. Every verification link, password-reset link and
// newsletter confirmation pointed at a host that no longer serves the app, as
// did the redirects in auth/email/verify.get.ts and newsletter/confirm.get.ts.
//
// Vercel is retired infrastructure (AGENTS.md), so the polarity is now the way
// round it was always meant to be: a stale APP_BASE_URL pointing at Vercel is
// rewritten FORWARD to the live domain rather than the live domain being
// rewritten backward. verifyAppBaseUrl.ts pins this so it cannot invert again.
const DEFAULT_APP_BASE_URL = 'https://kindrobots.org'
const LEGACY_APP_BASE_URLS = new Set([
  'http://kind-robots.vercel.app',
  'https://kind-robots.vercel.app',
])

export type SendEmailInput = {
  to: string
  toName?: string
  subject: string
  html: string
  text?: string
}

export type SendEmailResult = {
  sent: boolean
  skipped?: boolean
  error?: string
}

function normalizeAppBaseUrl(value: string): string {
  const normalized = value.trim().replace(/\/$/, '')

  // Preview deployments carried per-branch hostnames, so the two names in
  // LEGACY_APP_BASE_URLS are not the only ones that could be sitting in a stale
  // APP_BASE_URL. Any vercel.app host is retired by definition.
  if (
    !normalized ||
    LEGACY_APP_BASE_URLS.has(normalized) ||
    /^https?:\/\/[^/]*\.vercel\.app$/i.test(normalized)
  ) {
    return DEFAULT_APP_BASE_URL
  }

  return normalized
}

function brevoConfig() {
  const config = useRuntimeConfig()
  return {
    apiKey: String(config.brevoApiKey || ''),
    senderEmail: String(config.brevoSenderEmail || 'hello@kindrobots.org'),
    senderName: String(config.brevoSenderName || 'Kind Robots'),
    baseUrl: normalizeAppBaseUrl(String(config.public?.appBaseUrl || '')),
  }
}

export function appBaseUrl(): string {
  return brevoConfig().baseUrl
}

const BREVO_ERROR_CODE_PATTERN = /^[a-z0-9_-]{1,64}$/i
const HEX_SECRET_PATTERN = /^[a-f0-9]{32,}$/i
const EMAIL_ADDRESS_PATTERN = /[^\s@<>"'`,;:()[\]]+@[^\s@<>"'`,;:()[\]]+/g
const ENCODED_EMAIL_ADDRESS_PATTERN =
  /(?:[A-Z0-9._+-]|%(?!20|40|0[9AD]|2[26789C]|3[A-E]|5[BD])[0-9A-F]{2})+%40(?:[A-Z0-9.-]|%2E)+/gi

function extractBrevoErrorCode(body: string): string | null {
  if (!body) return null
  try {
    const parsed: unknown = JSON.parse(body)
    if (
      parsed &&
      typeof parsed === 'object' &&
      'code' in parsed &&
      typeof parsed.code === 'string'
    ) {
      const code = parsed.code.trim()
      if (
        BREVO_ERROR_CODE_PATTERN.test(code) &&
        !HEX_SECRET_PATTERN.test(code)
      ) {
        return code
      }
    }
  } catch {
    return null
  }
  return null
}

function redactEmailLogs(value: string, apiKey: string): string {
  const withoutEmails = value
    .replace(EMAIL_ADDRESS_PATTERN, '[REDACTED_EMAIL]')
    .replace(ENCODED_EMAIL_ADDRESS_PATTERN, '[REDACTED_EMAIL]')
  const trimmedKey = apiKey.trim()
  return trimmedKey.length >= 8
    ? withoutEmails.replaceAll(trimmedKey, '[REDACTED]')
    : withoutEmails
}

export async function sendTransactionalEmail(
  input: SendEmailInput,
): Promise<SendEmailResult> {
  const { apiKey, senderEmail, senderName } = brevoConfig()

  if (!apiKey) {
    console.warn('[email] BREVO_API_KEY not set, skipping transactional send')
    return { sent: false, skipped: true }
  }

  try {
    const res = await fetch(BREVO_ENDPOINT, {
      method: 'POST',
      headers: {
        'api-key': apiKey,
        'content-type': 'application/json',
        accept: 'application/json',
      },
      body: JSON.stringify({
        sender: { email: senderEmail, name: senderName },
        to: [{ email: input.to, name: input.toName || input.to }],
        subject: input.subject,
        htmlContent: input.html,
        textContent: input.text || stripHtml(input.html),
      }),
    })

    if (!res.ok) {
      const body = await res.text().catch(() => '')
      const code = extractBrevoErrorCode(body)
      if (code) {
        console.error(`[email] Brevo send failed (${res.status}): ${code}`)
      } else {
        console.error(`[email] Brevo send failed (${res.status})`)
      }
      return { sent: false, error: `brevo ${res.status}` }
    }

    return { sent: true }
  } catch (err) {
    const rawMessage =
      err instanceof Error
        ? err.message
        : typeof err === 'string'
          ? err
          : 'unknown'
    const safeMessage = redactEmailLogs(rawMessage, apiKey) || 'unknown'
    const name = err instanceof Error ? err.name : typeof err
    console.error(`[email] Brevo send threw (${name}): ${safeMessage}`)
    return { sent: false, error: safeMessage }
  }
}

function stripHtml(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function shell(title: string, bodyHtml: string): string {
  return `<!doctype html><html><body style="margin:0;background:#f4f4f7;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#1f2430;">
  <div style="max-width:520px;margin:0 auto;padding:32px 16px;">
    <div style="background:#ffffff;border-radius:16px;padding:32px;border:1px solid #e6e6ef;">
      <h1 style="margin:0 0 16px;font-size:20px;">${title}</h1>
      ${bodyHtml}
      <hr style="border:none;border-top:1px solid #eee;margin:28px 0 16px;">
      <p style="font-size:12px;color:#8a8f9c;margin:0;">Kind Robots · a kinder corner of the internet 🦋</p>
    </div>
  </div>
</body></html>`
}

function button(href: string, label: string): string {
  return `<p style="margin:24px 0;"><a href="${href}" style="display:inline-block;background:#6366f1;color:#fff;text-decoration:none;padding:12px 22px;border-radius:12px;font-weight:600;">${label}</a></p>
  <p style="font-size:13px;color:#8a8f9c;margin:0;">Or paste this link into your browser:<br><span style="word-break:break-all;">${href}</span></p>`
}

export function sendVerificationEmail(to: string, name: string, token: string) {
  const url = `${appBaseUrl()}/api/auth/email/verify?token=${encodeURIComponent(token)}`
  return sendTransactionalEmail({
    to,
    toName: name,
    subject: 'Verify your Kind Robots email',
    html: shell(
      'Confirm your email',
      `<p>Hi ${escapeHtml(name)}, tap below to confirm this is your email address. The link expires in 48 hours.</p>${button(url, 'Verify email')}`,
    ),
  })
}

export function sendPasswordResetEmail(
  to: string,
  name: string,
  token: string,
) {
  const url = `${appBaseUrl()}/reset-password?token=${encodeURIComponent(token)}`
  return sendTransactionalEmail({
    to,
    toName: name,
    subject: 'Reset your Kind Robots password',
    html: shell(
      'Reset your password',
      `<p>Hi ${escapeHtml(name)}, we got a request to reset your password. This link expires in 1 hour. If you didn't ask for this, you can safely ignore this email.</p>${button(url, 'Choose a new password')}`,
    ),
  })
}

export function sendNewsletterConfirmEmail(
  to: string,
  name: string,
  token: string,
  frequencyLabel: string,
) {
  const url = `${appBaseUrl()}/api/newsletter/confirm?token=${encodeURIComponent(token)}`
  return sendTransactionalEmail({
    to,
    toName: name,
    subject: 'Confirm your Kind Robots updates',
    html: shell(
      'One more tap to subscribe',
      `<p>Hi ${escapeHtml(name)}, please confirm you'd like Kind Robots updates <strong>${escapeHtml(frequencyLabel)}</strong>. We only send what you ask for, and you can change or stop this any time from your account settings.</p>${button(url, 'Confirm subscription')}`,
    ),
  })
}

export function sendRestrictionNotice(
  to: string,
  name: string,
  reason?: string,
) {
  return sendTransactionalEmail({
    to,
    toName: name,
    subject: 'A change to your Kind Robots account',
    html: shell(
      'Your account visibility changed',
      `<p>Hi ${escapeHtml(name)}, a moderator has made your Kind Robots content private while we review your account. You can still sign in, but your posts and creations are hidden from the public directory for now.</p>${
        reason
          ? `<p style="color:#8a8f9c;font-size:14px;">Reason: ${escapeHtml(reason)}</p>`
          : ''
      }<p>Questions? Just reply to this email.</p>`,
    ),
  })
}

export function sendWelcomeEmail(to: string, name: string) {
  return sendTransactionalEmail({
    to,
    toName: name,
    subject: 'Welcome to Kind Robots 🦋',
    html: shell(
      'Welcome aboard',
      `<p>Hi ${escapeHtml(name)}, your account is ready. The robots are mostly house-trained.</p><p>Head to your account settings any time to verify your email, tune your privacy, or opt into updates.</p>${button(
        `${appBaseUrl()}/account`,
        'Open account settings',
      )}`,
    ),
  })
}

/**
 * Friendly entitlement confirmation after a verified paid Patron invoice.
 * Stripe's own receipt remains the authoritative payment receipt; this note
 * tells the customer their 1,000 paid TOKENS were actually credited.
 *
 * Send only after the database transaction commits a NEW invoice grant.
 * This is an at-most-once best-effort notification; a Brevo outage is logged,
 * not allowed to roll back already-credited tokens.
 */
export function sendPatronTokensGrantedEmail(
  to: string,
  name: string,
  amountCents: number,
  receiptUrl: string | null,
) {
  const greeting = name.trim().split(/\s+/)[0] || 'friend'
  const amount = '$' + (amountCents / 100).toFixed(2)
  let link = appBaseUrl() + '/sanctuary'
  let isStripeReceipt = false
  if (receiptUrl) {
    try {
      const url = new URL(receiptUrl)
      if (url.protocol === 'https:' && url.hostname.endsWith('.stripe.com')) {
        link = url.toString()
        isStripeReceipt = true
      }
    } catch {
      // No usable receipt link; the account fallback remains available.
    }
  }

  return sendTransactionalEmail({
    to,
    toName: name || to,
    subject: 'Your 1,000 Patron tokens are ready 🦋',
    html: shell(
      'Your tokens have landed',
      `<p>Hi ${escapeHtml(greeting)},</p>
      <p>Your Patron payment of <strong>${amount}</strong> was received, and <strong>1,000 paid tokens</strong> are now in your Kind Robots wallet.</p>
      <p>Thank you for supporting the stories, worlds, and curious creatures we're building together.</p>
      ${button(link, isStripeReceipt ? 'View Stripe receipt' : 'View your wallet')}
      <p style="font-size:13px;color:#8a8f9c;">Questions about your tokens or membership? Just reply to this email.</p>`,
    ),
  })
}

/** Optional, transactional turn-ready notice. No rival or hidden card data. */
export function sendSlimeCityTurnEmail(
  to: string,
  name: string,
  duelId: string,
) {
  const url =
    appBaseUrl() + '/play/slime-city-pvp?duel=' + encodeURIComponent(duelId)
  const settings = appBaseUrl() + '/play/slime-city?vs=1'
  return sendTransactionalEmail({
    to,
    toName: name,
    subject: 'Slime City: your turn!',
    html: shell(
      'Your rival has finished their turn',
      `<p>You're up in Slime City. Return to your duel whenever you're ready.</p>${button(url, 'Play your turn')}<p>You're receiving this because you opted into Slime City turn emails. <a href="${settings}">Turn these emails off in VS</a>.</p>`,
    ),
    text: `Your rival has finished their turn. Play: ${url}\nTurn emails off in VS: ${settings}`,
  })
}

export function sendSlimeCityChallengeEmail(
  to: string,
  name: string,
  duelId: string,
  challenger: string,
) {
  const url =
    appBaseUrl() + '/play/slime-city-pvp?duel=' + encodeURIComponent(duelId)
  const settings = appBaseUrl() + '/play/slime-city?vs=1'
  return sendTransactionalEmail({
    to,
    toName: name,
    subject: 'Slime City: a friend challenged you!',
    html: shell(
      'You have a new challenge',
      `<p>${escapeHtml(challenger)} challenged you to a Slime City duel. Pick your crew and answer when you're ready.</p>${button(url, 'View challenge')}<p>You opted into Slime City challenge emails. <a href="${settings}">Change notification preferences in VS</a>.</p>`,
    ),
    text: `${challenger} challenged you to Slime City. View challenge: ${url}\nChange notification preferences: ${settings}`,
  })
}

function escapeHtml(v: string): string {
  return String(v || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}
