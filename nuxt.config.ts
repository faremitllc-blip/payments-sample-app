// https://nuxt.com/docs/api/configuration/nuxt-config

export default defineNuxtConfig({
  compatibilityDate: '2025-08-27',
  devtools: { enabled: true },
  ssr: false,

  devServer: {
    host: '0.0.0.0',
    port: 3011,
  },

  app: {
    head: {
      titleTemplate: '%s - Mondo',
      title: 'Mondo',
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
        { name: 'theme-color', content: '#2554e8' },
        { name: 'mobile-web-app-capable', content: 'yes' },
        { name: 'apple-mobile-web-app-capable', content: 'yes' },
        { name: 'apple-mobile-web-app-title', content: 'Mondo' },
        { name: 'apple-mobile-web-app-status-bar-style', content: 'default' },
        {
          name: 'description',
          content: 'Mondo: US, euro and pound bank details and a USDC wallet in one app.',
        },
      ],
      script: [
        {
          // Sets the landing page's light or dark mode before the first paint.
          innerHTML:
            "try{if(location.pathname==='/'){var t=localStorage.getItem('mondo-theme');if(t!=='light'&&t!=='dark'){t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}document.documentElement.dataset.moTheme=t}}catch(e){}",
        },
      ],
      link: [
        { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
        { rel: 'icon', type: 'image/png', sizes: '32x32', href: '/favicon-32.png' },
        { rel: 'icon', href: '/favicon.ico', sizes: 'any' },
        { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
        { rel: 'manifest', href: '/manifest.webmanifest' },
        // Open the connections to the icon and font hosts early.
        { rel: 'preconnect', href: 'https://cdn.jsdelivr.net', crossorigin: '' },
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
        {
          // Pinned to one version so browsers can cache it for good.
          rel: 'stylesheet',
          href: 'https://cdn.jsdelivr.net/npm/@mdi/font@7.4.47/css/materialdesignicons.min.css',
        },
        {
          rel: 'stylesheet',
          href: 'https://fonts.googleapis.com/css2?family=Outfit:wght@600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap',
        },
      ],
    },
  },

  css: ['vuetify/styles', '~/assets/css/main.css', '~/assets/css/app.css', '~/assets/css/glass.css'],

  plugins: ['~/plugins/vuetify.client.ts'],

  // Old pieces of the original Circle sample app. Mondo does not use them, so
  // they are kept out of the build even if their files are still in the repo.
  ignore: [
    'pages/debug/**',
    'stores/**',
    'lib/**',
    'helpers/**',
    'devtools/**',
    'server-middleware/**',
    'layouts/default.vue',
    // Left over from an earlier globe attempt. Safe to delete from the repo.
    'utils/globe.ts',
    'plugins/*',
    '!plugins/vuetify.client.ts',
    // The browser helpers in utils/ are listed here. Server code belongs in server/utils/, so a server
    // file that lands in utils/ by mistake (an upload to the wrong folder) is kept out of the browser build.
    'utils/*',
    '!utils/activityStats.ts',
    '!utils/avatar.ts',
    '!utils/bank.ts',
    '!utils/bankPayoutRules.ts',
    '!utils/cashoutRules.ts',
    '!utils/currencies.ts',
    '!utils/globeData.ts',
    '!utils/propertyStages.ts',
    '!utils/shareCard.ts',
    '!utils/socialText.ts',
  ],

  // Server routes that talk to Circle can wait a little longer than the
  // 10 second default.
  nitro: {
    vercel: { functions: { maxDuration: 60 } },
  },

  runtimeConfig: {
    // The private keys which are only available within server-side
    // Keys within public, will be also exposed to the client-side

    // Circle Developer-Controlled Wallets (server only, never sent to browsers)
    circleApiKey: process.env.CIRCLE_API_KEY || '',
    circleEntitySecret: process.env.CIRCLE_ENTITY_SECRET || '',
    circleWalletSetId: process.env.CIRCLE_WALLET_SET_ID || '',
    circleBaseUrl: process.env.CIRCLE_W3S_BASE_URL || 'https://api.circle.com',
    circleBlockchain: process.env.CIRCLE_BLOCKCHAIN || 'MATIC-AMOY',
    circleAccountType: process.env.CIRCLE_ACCOUNT_TYPE || 'SCA',
    maxSendUsdc: process.env.MAX_SEND_USDC || '',
    allowLiveFunds: process.env.ALLOW_LIVE_FUNDS || '',

    // Bridge (virtual bank accounts). Server only.
    bridgeApiKey: process.env.BRIDGE_API_KEY || '',
    bridgeBaseUrl: process.env.BRIDGE_BASE_URL || '',
    allowLiveBanking: process.env.ALLOW_LIVE_BANKING || '',

    // Open banking payments (finAPI). Server only.
    finapiClientId: process.env.FINAPI_CLIENT_ID || '',
    finapiClientSecret: process.env.FINAPI_CLIENT_SECRET || '',
    finapiApiUrl: process.env.FINAPI_API_URL || '',
    finapiWebformUrl: process.env.FINAPI_WEBFORM_URL || '',
    allowLiveOpenBanking: process.env.ALLOW_LIVE_OPENBANKING || '',
    finapiInstant: process.env.FINAPI_INSTANT || '',
    topupMaxEur: process.env.TOPUP_MAX_EUR || '',
    // Open banking payments (TrueLayer). Server only. The signing key is a PEM private key.
    truelayerClientId: process.env.TRUELAYER_CLIENT_ID || '',
    truelayerClientSecret: process.env.TRUELAYER_CLIENT_SECRET || '',
    truelayerKid: process.env.TRUELAYER_KID || '',
    truelayerPrivateKey: process.env.TRUELAYER_PRIVATE_KEY || '',
    saltedgeAppId: process.env.SALTEDGE_APP_ID || '',
    saltedgeSecret: process.env.SALTEDGE_SECRET || '',
    saltedgePrivateKey: process.env.SALTEDGE_PRIVATE_KEY || '',
    saltedgeSigning: process.env.SALTEDGE_SIGNING || '',
    openbankingProvider: process.env.OPENBANKING_PROVIDER || '',
    // Card payments (getMondo). Server only.
    getmondoAccountId: process.env.GETMONDO_COMPANY_ACCOUNT_ID || '',
    getmondoSecretKey: process.env.GETMONDO_GATEWAY_SECRET || '',
    getmondoMode: process.env.GETMONDO_MODE || '',
    allowLiveCards: process.env.ALLOW_LIVE_CARDS || '',
    getmondoSandboxForce: process.env.GETMONDO_SANDBOX_FORCE || '',
    cardFeePercent: process.env.CARD_FEE_PERCENT || '',
    // Buy USDC with a card or bank through Meld (server only).
    owlpayApiKey: process.env.OWLPAY_API_KEY || '',
    owlpayBaseUrl: process.env.OWLPAY_BASE_URL || '',
    allowLiveAch: process.env.ALLOW_LIVE_ACH || '',
    meldApiKey: process.env.MELD_API_KEY || '',
    meldMode: process.env.MELD_MODE || '',
    allowLiveOnramp: process.env.ALLOW_LIVE_ONRAMP || '',
    meldProviders: process.env.MELD_PROVIDERS || '',
    meldDestCurrency: process.env.MELD_DEST_CURRENCY || '',
    // The Mondo wallet the USDC for a card top-up is sent from.
    treasuryWalletId: process.env.TREASURY_WALLET_ID || '',
    treasuryWalletAddress: process.env.TREASURY_WALLET_ADDRESS || '',
    treasuryBlockchain: process.env.TREASURY_BLOCKCHAIN || '',
    bridgeEndorsements: process.env.BRIDGE_ENDORSEMENTS || '',

    // Gemini (the in-app assistant). Server only.
    geminiApiKey: process.env.GEMINI_API_KEY || '',
    geminiModel: process.env.GEMINI_MODEL || '',

    // Whether the bridging packages are installed (set at build time).

    // Property pool (pooled property investments). Server only.
    propertyPoolAddress: process.env.PROPERTY_POOL_ADDRESS || '',
    propertyPoolChain: process.env.PROPERTY_POOL_CHAIN || 'MATIC',
    maxInvestUsdc: process.env.MAX_INVEST_USDC || '',
    allowLiveProperties: process.env.ALLOW_LIVE_PROPERTIES || '',
    adminEmails: process.env.ADMIN_EMAILS || '',

    // Auth0, used for "Continue with Google" (server only)
    auth0Domain: process.env.AUTH0_DOMAIN || '',
    auth0ClientId: process.env.AUTH0_CLIENT_ID || '',
    auth0ClientSecret: process.env.AUTH0_CLIENT_SECRET || '',

    // Supabase service role key (server only)
    supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY || '',

    public: {
      baseUrl: process.env.BASE_URL || 'https://api-sandbox.circle.com',
      // The Supabase URL and anon key are designed to be public
      supabaseUrl: process.env.SUPABASE_URL || '',
      supabaseAnonKey: process.env.SUPABASE_ANON_KEY || '',
      // Shows the Google button when Auth0 is set up.
      googleLogin: Boolean(
        process.env.AUTH0_DOMAIN &&
          process.env.AUTH0_CLIENT_ID &&
          process.env.AUTH0_CLIENT_SECRET,
      ),
    },
  },

  routeRules: {
    '/**': { headers: { 'cache-control': 'no-cache' } },
    '/vendor/**': { headers: { 'cache-control': 'public, max-age=604800' } },
    '/hero/**': { headers: { 'cache-control': 'public, max-age=86400' } },
    '/sw.js': { headers: { 'cache-control': 'no-cache', 'service-worker-allowed': '/' } },
    '/manifest.webmanifest': { headers: { 'content-type': 'application/manifest+json' } },
    '/_nuxt/**': {
      headers: { 'cache-control': 'public, max-age=31536000, immutable' },
    },
  },

  vite: {
    define: {
      global: 'globalThis',
    },
    optimizeDeps: {
      include: [],
    },
    build: {
      rollupOptions: {
        external: [],
      },
    },
  },

  typescript: {
    typeCheck: false,
  },
})
