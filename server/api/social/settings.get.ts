import { rateLimit, requireUser } from '../../utils/auth'
import { counts, defaultSettings, getSocialSettings } from '../../utils/social'

// The person's feed settings, and how many followers they have.
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  rateLimit(user.id, 'social-read', 60, 60_000)
  const { row, setup } = await getSocialSettings(user.id)
  if (setup) return { setup: true }
  const s = row || defaultSettings(user.id)
  return {
    setup: false,
    settings: {
      handle: s.handle,
      displayName: s.display_name,
      autoPost: s.auto_post,
      defaultAudience: s.default_audience,
      showAmounts: s.show_amounts,
      mutedKinds: s.muted_kinds || [],
      onboarded: s.onboarded,
    },
    counts: await counts(user.id),
  }
})
