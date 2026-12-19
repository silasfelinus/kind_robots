<template>
  <main
    class="kr-surface flex h-full min-h-0 flex-col overflow-hidden"
    data-layout="console-fixed"
  >
    <header-page-bar compact>
      <div class="flex min-w-0 flex-1 items-center gap-2 px-1">
        <span class="truncate text-sm font-black tracking-widest uppercase">
          Operations
        </span>
        <NuxtLink to="/admin/serendipity" class="btn btn-ghost btn-xs ml-auto">
          Serendipity
        </NuxtLink>
      </div>
    </header-page-bar>
    <command-center-habitats class="min-h-0 flex-1" />
  </main>
</template>
