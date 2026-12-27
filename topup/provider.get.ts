import { requireUser } from '../../utils/auth'
import { providerReport } from '../../utils/openbanking'
import { bankCounts, saltEdgeFingerprint, testSaltEdge } from '../../utils/saltedge'

// Shows which open banking provider is active and why. Yes/no answers and a harmless connection test, never a full key.
export default defineEventHandler(async (event) => {
  await requireUser(event)
  const report = providerReport()
  if (report.provider !== 'saltedge') return report
  const wantTest = String(getQuery(event).test || '') === '1'
  return {
    ...report,
    fingerprint: saltEdgeFingerprint(),
    connection: wantTest ? await testSaltEdge() : null,
    banks: wantTest ? await bankCounts() : null,
  }
})
