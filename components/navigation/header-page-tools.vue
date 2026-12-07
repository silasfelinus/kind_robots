<!--
  Page tools in the header's right-hand icon cluster (Silas, 2026-12-07 PT:
  "Icons for settings and radio should be with the other icons for login,
  optional slime city notification and other site icons on top right. It
  shouldn't feel so disconnected."). A page puts small icon controls here
  (a settings gear, an audio dial) and they sit beside the account hub instead
  of inside the page bar's nav row. Same teleport pattern as header-page-bar.
-->
<template>
  <ClientOnly>
    <Teleport to="#kr-header-page-tools" defer>
      <slot />
    </Teleport>
  </ClientOnly>
</template>
