<template>
  <v-app class="fm" theme="wallet">
    <v-main>
      <div class="fm-wrap fm-topbar">
        <NuxtLink to="/" class="fm-logo" aria-label="Home">
          <span class="fm-logo-mark" aria-hidden="true"></span>
          {{ appName }}
        </NuxtLink>

        <nav class="fm-nav" aria-label="Main">
          <button
            v-if="onLanding"
            type="button"
            class="mo-theme-toggle"
            :class="theme"
            role="switch"
            :aria-checked="theme === 'dark'"
            :aria-label="theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'"
            :title="theme === 'dark' ? 'Light mode' : 'Dark mode'"
            @click="toggle"
          >
            <svg class="mo-tt-sun" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
              <circle cx="12" cy="12" r="4.2" fill="currentColor" stroke="none" />
              <path d="M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8" />
            </svg>
            <svg class="mo-tt-moon" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="currentColor">
              <path d="M20.5 14.6A8.6 8.6 0 0 1 9.4 3.5a.7.7 0 0 0-.9-.9A9.8 9.8 0 1 0 21.4 15.5a.7.7 0 0 0-.9-.9z" />
            </svg>
          </button>
          <template v-if="session">
            <v-btn variant="text" to="/wallet" color="secondary">Wallet</v-btn>
            <v-btn variant="text" to="/bank" color="secondary">Bank</v-btn>
            <v-btn variant="text" to="/send" color="secondary">Send</v-btn>
            <v-btn variant="text" to="/receive" color="secondary">Receive</v-btn>
            <v-btn variant="text" to="/activity" color="secondary">
              Activity
            </v-btn>
            <v-btn variant="outlined" color="secondary" @click="logOut">
              Log out
            </v-btn>
          </template>
          <template v-else>
            <v-btn variant="text" to="/login" color="secondary">Log in</v-btn>
            <v-btn variant="flat" to="/signup" color="primary">Sign up</v-btn>
          </template>
        </nav>
      </div>

      <slot />

      <footer class="fm-wrap fm-footer">
        <p v-if="mode.loaded && mode.live">
          {{ appName }} moves real money. Check every wallet address and network
          carefully before you send, because transfers cannot be undone.
        </p>
        <p v-else-if="mode.loaded">
          {{ appName }} runs in test mode on a test network. No real money is
          moved, and test USDC has no value.
        </p>
        <p class="fm-legal-links">
          <NuxtLink to="/install">Install app</NuxtLink> ·
          <NuxtLink to="/terms">Terms of Service</NuxtLink> ·
          <NuxtLink to="/privacy">Privacy Policy</NuxtLink>
        </p>
      </footer>
    </v-main>
  </v-app>
</template>

<script setup lang="ts">
const appName = APP_NAME
useHead({ titleTemplate: (title) => (title ? `${title} - ${appName}` : appName) })
const { session, load, signOut } = useAuth()
const { reset } = useWallet()
const { reset: resetBank } = useBank()
const { mode, loadMode } = useAppMode()

load()
loadMode()

// Light and dark mode belong to the landing page only.
const route = useRoute()
const onLanding = computed(() => route.path === '/')
const { theme, start, stop, toggle } = useLandingTheme()

onMounted(() => {
  if (onLanding.value) {
    start()
  }
})
watch(onLanding, (value) => {
  if (value) {
    start()
  } else {
    stop()
  }
})
onBeforeUnmount(stop)

async function logOut() {
  resetBank()
  await signOut()
  reset()
  await navigateTo('/')
}
</script>

<style scoped>
.fm-topbar {
  flex-wrap: wrap;
}

.fm-nav {
  flex-wrap: wrap;
  justify-content: flex-end;
}
</style>
