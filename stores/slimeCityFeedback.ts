import { defineStore } from 'pinia'
import { ref } from 'vue'
import { performFetch } from '~/stores/utils'

export const useSlimeCityFeedbackStore = defineStore(
  'slimeCityFeedback',
  () => {
    const message = ref('')
    const replyEmail = ref('')
    const website = ref('')
    const submitting = ref(false)
    const error = ref('')
    const sent = ref(false)

    function clearStatus() {
      error.value = ''
      sent.value = false
    }

    async function submit() {
      if (submitting.value || !message.value.trim()) return
      clearStatus()
      submitting.value = true
      try {
        const response = await performFetch(
          '/api/slime-city/feedback',
          {
            method: 'POST',
            body: JSON.stringify({
              message: message.value,
              replyEmail: replyEmail.value,
              website: website.value,
            }),
          },
          1,
          30000,
        )
        if (!response.success) {
          error.value = response.message || 'Could not send your dispatch.'
          return
        }
        message.value = ''
        replyEmail.value = ''
        website.value = ''
        sent.value = true
      } finally {
        submitting.value = false
      }
    }

    return {
      message,
      replyEmail,
      website,
      submitting,
      error,
      sent,
      clearStatus,
      submit,
    }
  },
)
