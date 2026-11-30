;(function () {
  if (window.parent === window || customElements.get('kr-game-header-pin'))
    return

  class GameHeaderPin extends HTMLElement {
    connectedCallback() {
      const button = document.createElement('button')
      button.type = 'button'
      button.className = 'btn small secondary'
      button.hidden = true
      button.textContent = 'Dashboard icon'
      this.replaceChildren(button)
      const origin = window.location.origin
      this.receive = (event) => {
        if (
          event.origin !== origin ||
          event.source !== window.parent ||
          event.data?.type !== 'kr:game-pin-state' ||
          typeof event.data.pinned !== 'boolean'
        ) {
          return
        }
        button.hidden = !event.data.available
        button.setAttribute('aria-pressed', String(event.data.pinned))
        button.textContent =
          'Dashboard icon · ' + (event.data.pinned ? 'ON' : 'OFF')
      }
      window.addEventListener('message', this.receive)
      button.addEventListener('click', () => {
        window.parent.postMessage(
          {
            type: 'kr:game-pin-set',
            pinned: button.getAttribute('aria-pressed') !== 'true',
          },
          origin,
        )
      })
      window.parent.postMessage({ type: 'kr:game-pin-request' }, origin)
    }

    disconnectedCallback() {
      window.removeEventListener('message', this.receive)
    }
  }

  customElements.define('kr-game-header-pin', GameHeaderPin)
})()
