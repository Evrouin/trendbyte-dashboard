<template>
  <div class="flex min-h-screen min-w-0 flex-col overflow-x-hidden">
    <a
      href="#main"
      class="bg-bg-secondary text-text border-border sr-only rounded border px-3 py-2 text-sm focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50"
      data-test="skip-link"
    >
      Skip to main content
    </a>

    <nav
      aria-label="Primary"
      class="border-border bg-bg fixed right-0 left-0 z-40 border-b px-6 py-3 transition-transform duration-300"
      :class="navHidden ? '-translate-y-full' : 'translate-y-0'"
      @focusin="navHidden = false"
    >
      <div class="mx-auto flex max-w-7xl items-center justify-between">
        <NuxtLink to="/" class="text-text flex items-center gap-2 text-lg font-semibold">
          <svg
            class="text-accent h-5 w-5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2.5"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M3 17 9 10l4 4 8-9" />
          </svg>
          TrendByte
        </NuxtLink>

        <button
          type="button"
          class="text-text-secondary flex h-11 w-11 items-center justify-center md:hidden"
          :aria-label="menuOpen ? 'Close menu' : 'Open menu'"
          :aria-expanded="menuOpen"
          aria-controls="mobile-menu"
          @click="menuOpen = !menuOpen"
        >
          <svg
            class="h-6 w-6"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            aria-hidden="true"
          >
            <path
              v-if="!menuOpen"
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M4 6h16M4 12h16M4 18h16"
            />
            <path
              v-else
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M6 18L18 6M6 6l12 12"
            />
          </svg>
        </button>

        <div class="hidden items-center gap-5 text-sm md:flex lg:gap-6">
          <NuxtLink
            v-for="link in primaryLinks"
            :key="link.to"
            :to="link.to"
            class="border-b-2 py-1 transition"
            :class="
              isActive(link.to)
                ? 'border-accent text-text'
                : 'text-text-secondary hover:text-text border-transparent'
            "
            :aria-current="isActive(link.to) ? 'page' : undefined"
          >
            {{ link.label }}
          </NuxtLink>
          <NavMenu
            label="Tools"
            :items="toolsItems"
            :open="openMenu === 'tools'"
            :active="isActive('/tools')"
            :current-path="route.path"
            @update:open="(v: boolean) => setMenu('tools', v)"
            @action="handleToolClick"
          />
          <NavMenu
            label="About"
            :items="aboutItems"
            :open="openMenu === 'about'"
            :active="aboutItems.some((i) => isActive(i.to))"
            :current-path="route.path"
            @update:open="(v: boolean) => setMenu('about', v)"
          />
          <button
            type="button"
            class="text-text-secondary hover:text-accent transition"
            :aria-label="isDark ? 'Switch to light theme' : 'Switch to dark theme'"
            @click="toggleTheme"
          >
            <svg
              v-if="isDark"
              xmlns="http://www.w3.org/2000/svg"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="5" />
              <line x1="12" y1="1" x2="12" y2="3" />
              <line x1="12" y1="21" x2="12" y2="23" />
              <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
              <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
              <line x1="1" y1="12" x2="3" y2="12" />
              <line x1="21" y1="12" x2="23" y2="12" />
              <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
              <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
            </svg>
            <svg
              v-else
              xmlns="http://www.w3.org/2000/svg"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
            </svg>
          </button>
        </div>
      </div>

      <div
        v-if="menuOpen"
        id="mobile-menu"
        class="mx-auto mt-3 flex max-h-[calc(100dvh-4rem)] max-w-7xl flex-col overflow-y-auto pb-2 text-sm md:hidden"
      >
        <NuxtLink
          v-for="link in primaryLinks"
          :key="link.to"
          :to="link.to"
          class="flex min-h-11 items-center rounded px-2 transition"
          :class="
            isActive(link.to) ? 'text-accent bg-surface font-semibold' : 'text-text-secondary'
          "
          :aria-current="isActive(link.to) ? 'page' : undefined"
          @click="menuOpen = false"
        >
          {{ link.label }}
        </NuxtLink>

        <div role="group" aria-labelledby="mobile-tools" class="mt-2">
          <h2 id="mobile-tools" class="text-text-muted px-2 py-1 text-xs font-semibold">Tools</h2>
          <template v-for="item in toolsItems" :key="item.label">
            <button
              v-if="item.action"
              type="button"
              class="text-text-secondary flex min-h-11 w-full items-center rounded px-2 text-left transition"
              @click="handleToolClick(item)"
            >
              {{ item.label }}
            </button>
            <NuxtLink
              v-else
              :to="item.to"
              class="flex min-h-11 items-center rounded px-2 transition"
              :class="
                isActive(item.to) ? 'text-accent bg-surface font-semibold' : 'text-text-secondary'
              "
              :aria-current="isActive(item.to) ? 'page' : undefined"
              @click="menuOpen = false"
            >
              {{ item.label }}
            </NuxtLink>
          </template>
        </div>

        <div role="group" aria-labelledby="mobile-about" class="mt-2">
          <h2 id="mobile-about" class="text-text-muted px-2 py-1 text-xs font-semibold">About</h2>
          <NuxtLink
            v-for="item in aboutItems"
            :key="item.to"
            :to="item.to"
            class="flex min-h-11 items-center rounded px-2 transition"
            :class="
              isActive(item.to) ? 'text-accent bg-surface font-semibold' : 'text-text-secondary'
            "
            :aria-current="isActive(item.to) ? 'page' : undefined"
            @click="menuOpen = false"
          >
            {{ item.label }}
          </NuxtLink>
        </div>

        <button
          type="button"
          class="text-text-secondary border-border mt-2 flex min-h-11 items-center gap-2 border-t px-2 text-left transition"
          @click="toggleTheme"
        >
          {{ isDark ? 'Switch to light theme' : 'Switch to dark theme' }}
        </button>
      </div>
    </nav>

    <main
      id="main"
      tabindex="-1"
      class="mx-auto w-full max-w-7xl flex-1 px-6 pt-20 pb-8 outline-none"
    >
      <StaleBanner :status="status" />
      <slot />
    </main>

    <footer class="border-border border-t px-6 py-6">
      <div
        class="text-text-secondary mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 text-xs md:flex-row md:items-center"
      >
        <span>
          TrendByte, tech trend intelligence
          <span v-if="freshness" class="text-text-muted"> · {{ freshness }}</span>
        </span>
        <nav aria-label="Footer" class="flex flex-wrap gap-x-5 gap-y-2">
          <NuxtLink
            v-for="item in aboutItems"
            :key="item.to"
            :to="item.to"
            class="hover:text-accent flex min-h-11 items-center transition md:min-h-0"
          >
            {{ item.label === 'Data' ? 'About the data' : item.label }}
          </NuxtLink>
          <a
            href="https://trendbyte.evrouin.com/docs"
            target="_blank"
            rel="noopener noreferrer"
            class="hover:text-accent flex min-h-11 items-center transition md:min-h-0"
            >API docs</a
          >
          <a
            href="https://github.com/Evrouin/trendbyte"
            target="_blank"
            rel="noopener noreferrer"
            class="hover:text-accent flex min-h-11 items-center transition md:min-h-0"
            >GitHub</a
          >
        </nav>
      </div>
    </footer>

    <ExportModal v-model="showExportModal" />
  </div>
</template>

<script setup lang="ts">
import { aboutItems, isActivePath, primaryLinks, toolsItems, type NavItem } from '~/utils/navLinks'

const route = useRoute()
const menuOpen = ref(false)
const openMenu = ref<'tools' | 'about' | null>(null)
const showExportModal = ref(false)
const navHidden = ref(false)
let lastScrollY = 0
const { status } = useStatus()
const freshness = useFreshnessLabel()
const { isDark, toggle: toggleTheme, init: initTheme } = useTheme()

const isActive = (path: string) => isActivePath(route.path, path)

const setMenu = (name: 'tools' | 'about', open: boolean) => {
  openMenu.value = open ? name : openMenu.value === name ? null : openMenu.value
}

const onScroll = () => {
  const y = window.scrollY
  navHidden.value = y > 60 && y > lastScrollY && !menuOpen.value && !openMenu.value
  lastScrollY = y
}

const onKeydown = (e: KeyboardEvent) => {
  if (e.key !== 'Escape') return
  openMenu.value = null
  menuOpen.value = false
}

onMounted(() => {
  initTheme()
  window.addEventListener('scroll', onScroll, { passive: true })
  document.addEventListener('keydown', onKeydown)
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll)
  document.removeEventListener('keydown', onKeydown)
})

watch(
  () => route.fullPath,
  () => {
    menuOpen.value = false
    openMenu.value = null
  },
)

const handleToolClick = (item: NavItem) => {
  if (item.action) {
    showExportModal.value = true
    openMenu.value = null
    menuOpen.value = false
  }
}
</script>
