'use client'

import { useState, useCallback, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { toast } from 'sonner'
import { StepIndicator } from '@/components/onboarding/step-indicator'
import { Loader2 } from 'lucide-react'

import { STEPS, POLICY_DOMAINS } from '@/components/onboarding/constants'
import { initialProfile, type OnboardingProfile } from '@/components/onboarding/types'
import { createOnboardingLogger } from '@/lib/utils/onboarding-debug'

const log = createOnboardingLogger('onboarding-page')

import { StepOrganization } from '@/components/onboarding/steps/step-organization'
import { StepFrameworks } from '@/components/onboarding/steps/step-frameworks'
import { StepGeography } from '@/components/onboarding/steps/step-geography'
import { StepDataTech } from '@/components/onboarding/steps/step-data-tech'
import { StepPeopleOps } from '@/components/onboarding/steps/step-people-ops'
import { StepThirdParties } from '@/components/onboarding/steps/step-third-parties'
import { StepControlAssessment } from '@/components/onboarding/steps/step-control-assessment'
import { StepPolicies } from '@/components/onboarding/steps/step-policies'

// ---------------------------------------------------------------------------
// Upload doc tracking type
// ---------------------------------------------------------------------------

interface UploadedDoc {
  id: string
  name: string
  type: string
}

// ---------------------------------------------------------------------------
// Page Component (Orchestrator)
// ---------------------------------------------------------------------------

export default function OnboardingPage() {
  const router = useRouter()
  const [step, setStep] = useState(1)
  const [profile, setProfile] = useState<OnboardingProfile>(initialProfile)
  const [saving, setSaving] = useState(false)
  const [creating, setCreating] = useState(false)
  const creatingRef = useRef(false) // Guard against double-click
  const [createProgress, setCreateProgress] = useState({ done: 0, total: 0 })

  // Track uploaded docs per step
  const [uploadedDocs, setUploadedDocs] = useState<Record<string, UploadedDoc[]>>({})

  // ---- Helpers ----

  const update = useCallback(
    <K extends keyof OnboardingProfile>(key: K, value: OnboardingProfile[K]) => {
      setProfile(prev => ({ ...prev, [key]: value }))
    },
    []
  )

  const handleDocUploaded = useCallback(
    (stepKey: string, doc: UploadedDoc) => {
      log.info('Document uploaded', { stepKey, docId: doc.id, docName: doc.name, docType: doc.type })
      setUploadedDocs(prev => ({
        ...prev,
        [stepKey]: [...(prev[stepKey] || []), doc],
      }))
      setProfile(prev => ({
        ...prev,
        uploadedDocumentIds: {
          ...prev.uploadedDocumentIds,
          [stepKey]: [...(prev.uploadedDocumentIds[stepKey] || []), doc.id],
        },
      }))
    },
    []
  )

  const handleDocRemoved = useCallback(
    (stepKey: string, docId: string) => {
      log.info('Document removed', { stepKey, docId })
      setUploadedDocs(prev => ({
        ...prev,
        [stepKey]: (prev[stepKey] || []).filter(d => d.id !== docId),
      }))
      setProfile(prev => ({
        ...prev,
        uploadedDocumentIds: {
          ...prev.uploadedDocumentIds,
          [stepKey]: (prev.uploadedDocumentIds[stepKey] || []).filter(id => id !== docId),
        },
      }))
    },
    []
  )

  // ---- API calls ----

  const saveProfile = async (partial = true) => {
    log.info('saveProfile called', { partial, currentStep: step })
    setSaving(true)
    try {
      const payload = { ...profile, partial, currentStep: step }
      log.debug('saveProfile payload', {
        companyName: profile.companyName,
        frameworks: profile.frameworks,
        selectedDomains: profile.selectedDomains,
        partial,
        currentStep: step,
      })
      const res = await fetch('/api/v1/onboarding/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      if (!res.ok) {
        const errBody = await res.text()
        log.error('saveProfile failed', { status: res.status, body: errBody })
        throw new Error('Failed to save profile')
      }
      log.info('saveProfile success', { status: res.status })
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : 'Failed to save profile'
      log.error('saveProfile exception', { message })
      toast.error(message)
    } finally {
      setSaving(false)
    }
  }

  const createDocuments = async () => {
    log.info('createDocuments called', {
      selectedDomains: profile.selectedDomains,
      domainCount: profile.selectedDomains.length,
    })

    if (profile.selectedDomains.length === 0) {
      log.warn('createDocuments aborted — no domains selected')
      toast.error('Select at least one policy domain')
      return
    }

    // Guard against double-click / double-execution
    if (creatingRef.current) {
      log.warn('createDocuments — BLOCKED (already running)')
      return
    }
    creatingRef.current = true
    setCreating(true)
    setCreateProgress({ done: 0, total: profile.selectedDomains.length })

    try {
      // Save profile first
      log.info('createDocuments — saving profile (final)')
      await saveProfile(false)

      // Save control assessment responses
      const responseCount = Object.keys(profile.controlAssessmentResponses).length
      log.info('createDocuments — control assessment responses', { count: responseCount })
      if (responseCount > 0) {
        const carRes = await fetch('/api/v1/onboarding/profile', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...profile,
            partial: false,
            saveControlResponses: true,
          }),
        })
        log.info('createDocuments — control assessment save result', { status: carRes.status })
      }

      // Create documents and trigger AI generation
      const batchId = crypto.randomUUID()
      log.info('createDocuments — starting document creation', { batchId, count: profile.selectedDomains.length })
      const docIds: string[] = []
      for (let i = 0; i < profile.selectedDomains.length; i++) {
        const domainKey = profile.selectedDomains[i]
        const domainInfo = POLICY_DOMAINS.find(d => d.key === domainKey)
        const title =
          domainInfo?.label ||
          domainKey
            .replace(/_/g, ' ')
            .replace(/\b\w/g, c => c.toUpperCase())

        log.info(`createDocuments — creating doc ${i + 1}/${profile.selectedDomains.length}`, {
          domainKey,
          title,
          batchId,
        })

        const res = await fetch('/api/v1/documents', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title,
            policy_domain: domainKey,
            batch_id: batchId,
          }),
        })

        if (!res.ok) {
          const errBody = await res.text()
          log.error(`createDocuments — doc creation failed for ${domainKey}`, {
            status: res.status,
            body: errBody,
          })
          throw new Error(`Failed to create document for ${domainKey}`)
        }
        const docData = await res.json()
        log.info(`createDocuments — doc created`, {
          domainKey,
          docId: docData.data?.id,
          index: i + 1,
        })
        if (docData.data?.id) docIds.push(docData.data.id)
        setCreateProgress({ done: i + 1, total: profile.selectedDomains.length })
      }

      log.info('createDocuments — all docs created', { docIds, count: docIds.length })
      toast.success('Documents created — generating policy content with AI...')

      // Trigger AI generation for each document (non-blocking)
      log.info('createDocuments — triggering AI generation for all docs')
      for (const docId of docIds) {
        log.info(`createDocuments — firing generate for ${docId}`)
        fetch(`/api/v1/documents/${docId}/generate`, { method: 'POST' })
          .then(res => {
            log.info(`createDocuments — generate response for ${docId}`, { status: res.status })
          })
          .catch(err => {
            log.error(`createDocuments — generate failed for ${docId}`, {
              error: err instanceof Error ? err.message : String(err),
            })
          })
      }

      // Trigger batch analysis if there are uploaded docs
      const allUploadedIds = Object.values(profile.uploadedDocumentIds).flat()
      log.info('createDocuments — uploaded doc analysis', { uploadedCount: allUploadedIds.length })
      if (allUploadedIds.length > 0) {
        fetch('/api/v1/compliance/analyze-batch', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ document_ids: allUploadedIds }),
        })
          .then(res => log.info('createDocuments — batch analysis response', { status: res.status }))
          .catch(err => log.error('createDocuments — batch analysis failed', {
            error: err instanceof Error ? err.message : String(err),
          }))
      }

      // Trigger gap analysis
      log.info('createDocuments — triggering gap analysis')
      fetch('/api/v1/compliance/gaps/analyze', { method: 'POST' })
        .then(res => log.info('createDocuments — gap analysis response', { status: res.status }))
        .catch(err => log.error('createDocuments — gap analysis failed', {
          error: err instanceof Error ? err.message : String(err),
        }))

      // Redirect to gap analysis page — keep creating=true so button stays disabled
      log.info('createDocuments — redirecting to /compliance/gaps')
      router.push('/compliance/gaps')
      // Don't reset creating — let the navigation happen with spinner showing
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : 'Document creation failed'
      log.error('createDocuments — fatal error', { message })
      toast.error(message)
      setCreating(false)
      creatingRef.current = false
    }
  }

  // ---- Step rendering ----

  const TOTAL_STEPS = STEPS.length

  const renderStep = () => {
    switch (step) {
      case 1:
        return <StepOrganization profile={profile} update={update} />
      case 2:
        return <StepFrameworks profile={profile} update={update} />
      case 3:
        return <StepGeography profile={profile} update={update} />
      case 4:
        return (
          <StepDataTech
            profile={profile}
            update={update}
            uploadedDocs={uploadedDocs['step4'] || []}
            onDocUploaded={handleDocUploaded}
            onDocRemoved={handleDocRemoved}
          />
        )
      case 5:
        return (
          <StepPeopleOps
            profile={profile}
            update={update}
            uploadedDocs={uploadedDocs['step5'] || []}
            onDocUploaded={handleDocUploaded}
            onDocRemoved={handleDocRemoved}
          />
        )
      case 6:
        return (
          <StepThirdParties
            profile={profile}
            update={update}
            uploadedDocs={uploadedDocs['step6'] || []}
            onDocUploaded={handleDocUploaded}
            onDocRemoved={handleDocRemoved}
          />
        )
      case 7:
        return <StepControlAssessment profile={profile} update={update} />
      case 8:
        return (
          <StepPolicies
            profile={profile}
            update={update}
            creating={creating}
            createProgress={createProgress}
            uploadedDocs={uploadedDocs['step8'] || []}
            onDocUploaded={handleDocUploaded}
            onDocRemoved={handleDocRemoved}
          />
        )
      default:
        return null
    }
  }

  return (
    <div className="max-w-4xl mx-auto p-8">
      <h1 className="text-2xl font-bold text-foreground mb-2">
        Organization Onboarding
      </h1>
      <p className="text-muted-foreground mb-8">
        Set up your GRC program by providing organizational details.
      </p>

      <StepIndicator steps={STEPS} currentStep={step} className="mb-8" />

      <Card>
        <CardContent className="pt-6">
          {renderStep()}

          {/* Navigation */}
          <div className="flex justify-between mt-8 pt-6 border-t border-border">
            <Button
              variant="outline"
              onClick={() => {
                log.info('Step navigation: Back', { fromStep: step, toStep: step - 1 })
                setStep(s => Math.max(1, s - 1))
              }}
              disabled={step === 1}
            >
              Back
            </Button>

            <div className="flex gap-3">
              {step < TOTAL_STEPS && (
                <Button
                  onClick={() => {
                    log.info('Step navigation: Next', { fromStep: step, toStep: step + 1 })
                    saveProfile()
                    setStep(s => s + 1)
                  }}
                  disabled={saving}
                >
                  {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Next
                </Button>
              )}
              {step === TOTAL_STEPS && (
                <Button
                  onClick={createDocuments}
                  disabled={creating || profile.selectedDomains.length === 0}
                >
                  {creating && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  Create {profile.selectedDomains.length} Document
                  {profile.selectedDomains.length !== 1 ? 's' : ''}
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
