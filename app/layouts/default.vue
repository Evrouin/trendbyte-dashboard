<template>
  <div class="flex min-h-screen min-w-0 flex-col overflow-x-hidden">
    <nav
      class="border-border bg-bg fixed right-0 left-0 z-40 border-b px-6 py-4 transition-transform duration-300"
      :class="navHidden ? '-translate-y-full' : 'translate-y-0'"
    >
      <div class="mx-auto flex max-w-7xl items-center justify-between">
        <NuxtLink
          to="/"
          class="text-accent flex items-center gap-1.5 text-xl font-bold tracking-widest uppercase"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            class="h-6 w-6"
            viewBox="0 0 32 32"
            aria-hidden="true"
          >
            <rect width="32" height="32" rx="6" fill="var(--color-bg-secondary)" />
            <rect
              x="4"
              y="4"
              width="24"
              height="24"
              rx="4"
              fill="var(--color-surface)"
              stroke="var(--color-border)"
              stroke-width="1"
            />
            <path
              d="M8 22 L12 14 L16 18 L20 10 L24 12"
              stroke="var(--color-accent)"
              stroke-width="2.5"
              stroke-linecap="round"
              stroke-linejoin="round"
              fill="none"
            />
            <circle cx="24" cy="12" r="2" fill="var(--color-success)" />
          </svg>
          TrendByte
        </NuxtLink>

        <button
          class="text-text-secondary md:hidden"
          :aria-label="menuOpen ? 'Close menu' : 'Open menu'"
          :aria-expanded="menuOpen"
          aria-controls="mobile-menu"
          @click="menuOpen = !menuOpen"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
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

        <div class="hidden items-center gap-4 text-sm md:flex lg:gap-6">
          <NuxtLink
            v-for="link in navLinks"
            :key="link.to"
            :to="link.to"
            class="transition"
            :class="
              isActive(link.to)
                ? 'text-accent font-semibold'
                : 'text-text-secondary hover:text-text'
            "
          >
            {{ link.label }}
          </NuxtLink>
          <div ref="toolsRef" class="relative">
            <button
              class="flex items-center gap-1 transition"
              :class="
                isActive('/tools')
                  ? 'text-accent font-semibold'
                  : 'text-text-secondary hover:text-text'
              "
              aria-haspopup="true"
              :aria-expanded="openMenu === 'tools'"
              aria-controls="tools-menu"
              @click="toggleMenu('tools')"
            >
              Tools
              <svg
                class="h-3 w-3 transition"
                :class="{ 'rotate-180': openMenu === 'tools' }"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M19 9l-7 7-7-7"
                />
              </svg>
            </button>
            <div
              v-if="openMenu === 'tools'"
              id="tools-menu"
              class="glass-card border-border absolute top-full right-0 z-40 mt-2 w-48 border shadow-lg"
            >
              <template v-for="item in toolsItems" :key="item.label">
                <NuxtLink
                  v-if="!item.action"
                  :to="item.to"
                  class="block w-full px-4 py-2 text-left text-sm transition"
                  :class="
                    isActive(item.to)
                      ? 'text-accent bg-accent/10'
                      : 'text-text-secondary hover:bg-surface-hover hover:text-text'
                  "
                  @click="openMenu = null"
                >
                  {{ item.label }}
                </NuxtLink>
                <button
                  v-else
                  class="text-text-secondary hover:bg-surface-hover hover:text-text w-full px-4 py-2 text-left text-sm transition"
                  @click="handleToolClick(item)"
                >
                  {{ item.label }}
                </button>
              </template>
            </div>
          </div>
          <div ref="aboutRef" class="relative">
            <button
              class="flex items-center gap-1 transition"
              :class="
                aboutItems.some((i) => isActive(i.to))
                  ? 'text-accent font-semibold'
                  : 'text-text-secondary hover:text-text'
              "
              aria-haspopup="true"
              :aria-expanded="openMenu === 'about'"
              aria-controls="about-menu"
              @click="toggleMenu('about')"
            >
              About
              <svg
                class="h-3 w-3 transition"
                :class="{ 'rotate-180': openMenu === 'about' }"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M19 9l-7 7-7-7"
                />
              </svg>
            </button>
            <div
              v-if="openMenu === 'about'"
              id="about-menu"
              class="glass-card border-border absolute top-full right-0 z-40 mt-2 w-40 border shadow-lg"
            >
              <NuxtLink
                v-for="item in aboutItems"
                :key="item.to"
                :to="item.to"
                class="block w-full px-4 py-2 text-left text-sm transition"
                :class="
                  isActive(item.to)
                    ? 'text-accent bg-accent/10'
                    : 'text-text-secondary hover:bg-surface-hover hover:text-text'
                "
                @click="openMenu = null"
              >
                {{ item.label }}
              </NuxtLink>
            </div>
          </div>
          <button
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
            >
              <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
            </svg>
          </button>
        </div>
      </div>

      <div v-if="menuOpen" id="mobile-menu" class="mt-4 flex flex-col gap-3 text-sm md:hidden">
        <NuxtLink
          v-for="link in navLinks"
          :key="link.to"
          :to="link.to"
          class="rounded px-2 py-1 transition"
          :class="
            isActive(link.to) ? 'text-accent bg-surface font-semibold' : 'text-text-secondary'
          "
          @click="menuOpen = false"
        >
          {{ link.label }}
        </NuxtLink>
        <span class="text-text-muted mt-2 px-2 text-xs font-semibold">About</span>
        <NuxtLink
          v-for="item in aboutItems"
          :key="item.to"
          :to="item.to"
          class="rounded px-2 py-1 transition"
          :class="
            isActive(item.to) ? 'text-accent bg-surface font-semibold' : 'text-text-secondary'
          "
          @click="menuOpen = false"
        >
          {{ item.label }}
        </NuxtLink>
        <span class="text-text-muted mt-2 px-2 text-xs font-semibold">Tools</span>
        <template v-for="item in toolsItems" :key="item.label">
          <NuxtLink
            v-if="!item.action"
            :to="item.to"
            class="rounded px-2 py-1 transition"
            :class="
              isActive(item.to) ? 'text-accent bg-surface font-semibold' : 'text-text-secondary'
            "
            @click="menuOpen = false"
          >
            {{ item.label }}
          </NuxtLink>
          <button
            v-else
            class="text-text-secondary rounded px-2 py-1 text-left transition"
            @click="handleToolClick(item)"
          >
            {{ item.label }}
          </button>
        </template>
        <button
          class="text-text-secondary border-border-subtle mt-2 flex items-center gap-2 rounded border-t px-2 pt-3 pb-1 text-left transition"
          @click="toggleTheme"
        >
          {{ isDark ? 'Switch to light theme' : 'Switch to dark theme' }}
        </button>
      </div>
    </nav>

    <main class="mx-auto w-full max-w-7xl flex-1 px-6 pt-20 pb-8">
      <StaleBanner :status="status" />
      <div class="mb-2 flex min-h-4 justify-end"><FreshnessIndicator :status="status" /></div>
      <slot />
    </main>

    <footer class="border-border border-t px-6 py-6">
      <div
        class="text-text-muted mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 text-xs md:flex-row"
      >
        <span>TrendByte — Tech Trend Intelligence</span>
        <div class="flex gap-4">
          <a
            href="https://trendbyte.evrouin.com/docs"
            target="_blank"
            rel="noopener noreferrer"
            class="hover:text-accent transition"
            >API Docs</a
          >
          <a
            href="https://github.com/Evrouin/trendbyte"
            target="_blank"
            rel="noopener noreferrer"
            class="hover:text-accent transition"
            >GitHub</a
          >
        </div>
      </div>
    </footer>

    <ExportModal v-model="showExportModal" />
  </div>
</template>

<script setup lang="ts">
const route = useRoute()
const menuOpen = ref(false)
const openMenu = ref<'tools' | 'about' | null>(null)
const showExportModal = ref(false)
const navHidden = ref(false)
let lastScrollY = 0
const toolsRef = ref<HTMLElement | null>(null)
const aboutRef = ref<HTMLElement | null>(null)
const { status } = useStatus()
const { isDark, toggle: toggleTheme, init: initTheme } = useTheme()

const onScroll = () => {
  const y = window.scrollY
  navHidden.value = y > 60 && y > lastScrollY
  lastScrollY = y
}

const onDocumentClick = (e: MouseEvent) => {
  const target = e.target as Node
  if (openMenu.value && !toolsRef.value?.contains(target) && !aboutRef.value?.contains(target))
    openMenu.value = null
}

const onKeydown = (e: KeyboardEvent) => {
  if (e.key !== 'Escape') return
  openMenu.value = null
  menuOpen.value = false
}

onMounted(() => {
  initTheme()
  window.addEventListener('scroll', onScroll, { passive: true })
  document.addEventListener('click', onDocumentClick)
  document.addEventListener('keydown', onKeydown)
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll)
  document.removeEventListener('click', onDocumentClick)
  document.removeEventListener('keydown', onKeydown)
})

watch(
  () => route.fullPath,
  () => {
    menuOpen.value = false
    openMenu.value = null
  },
)

const navLinks = [
  { to: '/', label: 'Overview' },
  { to: '/news', label: 'News' },
  { to: '/trends', label: 'Trends' },
  { to: '/predictions', label: 'Predictions' },
  { to: '/categories', label: 'Categories' },
]

const aboutItems = [
  { to: '/about', label: 'Data' },
  { to: '/track-record', label: 'Track Record' },
]

const toolsItems = [
  { to: '/tools/lookup', label: 'Tech Lookup' },
  { to: '/tools/compare', label: 'Compare' },
  { to: '/tools/watchlist', label: 'Watchlist' },
  { to: '', label: 'Export Trends', action: true },
]

const toggleMenu = (name: 'tools' | 'about') => {
  openMenu.value = openMenu.value === name ? null : name
}

const isActive = (path: string) => {
  if (path === '/') return route.path === '/'
  return route.path.startsWith(path)
}

const handleToolClick = (item: (typeof toolsItems)[number]) => {
  if (item.action) {
    showExportModal.value = true
    openMenu.value = null
    menuOpen.value = false
  }
}
</script>
