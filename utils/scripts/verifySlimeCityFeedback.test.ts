import assert from 'node:assert/strict'
import {
  parseSlimeCityFeedback,
  slimeCityFeedbackEmail,
} from '../slimeCity/feedback'

assert.deepEqual(parseSlimeCityFeedback({ message: '  Fix this!  ' }), {
  message: 'Fix this!',
  replyEmail: '',
})
assert.equal(parseSlimeCityFeedback({ message: ' ' }), null)
assert.equal(parseSlimeCityFeedback({ message: 'x'.repeat(4001) }), null)
assert.equal(
  parseSlimeCityFeedback({ message: 'hello', replyEmail: 'invalid' }),
  null,
)
assert.equal(
  parseSlimeCityFeedback({ message: 'hello', website: 'spam' }),
  null,
)
const email = slimeCityFeedbackEmail('<script>alert(1)</script>', 'a@b.test')
assert.ok(email.text.includes('a@b.test'))
assert.ok(email.html.includes('&lt;script&gt;'))
assert.ok(!email.html.includes('<script>'))
console.log('Slime City feedback validation and email escaping passed.')
