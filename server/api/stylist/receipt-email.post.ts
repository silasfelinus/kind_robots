import { requireHumanApiUser } from '../../utils/authGuard'
import { sendTransactionalEmail } from '../../utils/email'
import { errorHandler } from '../../utils/error'
import { createStylistReceiptEmailHandler } from '../../utils/stylistReceiptEmail'

export default createStylistReceiptEmailHandler({
  authorize: (event) => requireHumanApiUser(event),
  getCopyRecipients: () => {
    const config = useRuntimeConfig()
    return (
      config.stylistReceiptCopyRecipients ||
      process.env.STYLIST_RECEIPT_COPY_RECIPIENTS ||
      ''
    )
  },
  sendEmail: sendTransactionalEmail,
  handleError: errorHandler,
})
