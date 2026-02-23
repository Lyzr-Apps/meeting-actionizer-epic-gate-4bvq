'use client'

import React, { useState, useEffect, useRef, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { cn } from '@/lib/utils'

import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from '@/components/ui/accordion'
import { Checkbox } from '@/components/ui/checkbox'
import { Skeleton } from '@/components/ui/skeleton'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import {
  FiCopy,
  FiDownload,
  FiTrash2,
  FiChevronLeft,
  FiChevronRight,
  FiUpload,
  FiClock,
  FiAlertTriangle,
  FiCheckCircle,
  FiUsers,
  FiFileText,
  FiMenu,
  FiX,
  FiRefreshCw,
  FiFlag,
  FiCheck,
  FiAlertOctagon,
  FiHelpCircle,
  FiLink,
  FiShield
} from 'react-icons/fi'
import { HiOutlineDocumentText, HiOutlineClipboardCheck } from 'react-icons/hi'
import { BiAnalyse } from 'react-icons/bi'

// ─── TypeScript Interfaces ──────────────────────────────────────────────
interface Decision { description: string; context: string; owner: string }
interface Blocker { description: string; owner: string; suggested_resolution: string }
interface OpenQuestion { question: string; owner: string }
interface Dependency { description: string; depends_on: string; owner: string }
interface Approval { description: string; approver: string }
interface Task { description: string; owner: string; priority: string; timeline: string }
interface Risk { description: string; mitigation: string }
interface InternalSummary {
  decisions: Decision[]
  blockers: Blocker[]
  open_questions: OpenQuestion[]
  dependencies: Dependency[]
  approvals: Approval[]
  tasks: Task[]
  risks: Risk[]
}
interface ChecklistItem { item_number: number; task: string; owner: string; priority: string; timeline: string }
interface MeetingAnalysisResult {
  internal_summary: InternalSummary
  client_summary: string
  follow_up_checklist: ChecklistItem[]
}
interface HistoryEntry {
  id: string
  title: string
  date: string
  meetingType: string
  attendees: string
  itemCount: number
  result: MeetingAnalysisResult
  inputContent: string
}

// ─── Constants ──────────────────────────────────────────────────────────
const AGENT_ID = '699c6213dbe0724fa053698a'
const HISTORY_KEY = 'meeting-tracker-history'

const EMPTY_SUMMARY: InternalSummary = {
  decisions: [],
  blockers: [],
  open_questions: [],
  dependencies: [],
  approvals: [],
  tasks: [],
  risks: []
}

// ─── Sample Data ────────────────────────────────────────────────────────
const SAMPLE_RESULT: MeetingAnalysisResult = {
  internal_summary: {
    decisions: [
      { description: 'Migrate the authentication system from JWT to OAuth 2.0 by end of Q1', context: 'Current JWT implementation has known security vulnerabilities and lacks refresh token support', owner: 'Sarah Chen' },
      { description: 'Adopt Kubernetes for container orchestration instead of Docker Swarm', context: 'Team consensus that K8s offers better scaling and ecosystem support for our microservices', owner: 'DevOps Team' },
      { description: 'Increase sprint duration from 1 week to 2 weeks', context: 'Team feedback indicates 1-week sprints create excessive overhead with planning and retrospectives', owner: 'Marcus Rivera' }
    ],
    blockers: [
      { description: 'Staging environment is down due to expired SSL certificates', owner: 'James Park', suggested_resolution: 'Contact cloud provider to renew certs; implement auto-renewal via Let\'s Encrypt' },
      { description: 'Third-party payment API rate limiting causing test failures', owner: 'Priya Sharma', suggested_resolution: 'Request rate limit increase from vendor; implement request queuing as fallback' }
    ],
    open_questions: [
      { question: 'Should we support offline mode in the mobile app for v2.0?', owner: 'Product Team' },
      { question: 'What is the budget allocation for additional cloud infrastructure?', owner: 'Finance / CTO' },
      { question: 'Do we need HIPAA compliance for the healthcare client integration?', owner: 'Legal Team' }
    ],
    dependencies: [
      { description: 'New user onboarding flow depends on design system v3 components', depends_on: 'Design Team - Component Library Release', owner: 'Frontend Team' },
      { description: 'Performance benchmarks require production-like data set', depends_on: 'Data Engineering - Anonymized Data Pipeline', owner: 'QA Team' }
    ],
    approvals: [
      { description: 'Budget approval for hiring two senior backend engineers', approver: 'VP of Engineering' },
      { description: 'Security audit sign-off for PCI DSS compliance', approver: 'CISO' }
    ],
    tasks: [
      { description: 'Create RFC document for the OAuth 2.0 migration plan', owner: 'Sarah Chen', priority: 'Critical', timeline: 'This Week' },
      { description: 'Set up Kubernetes cluster in staging environment', owner: 'James Park', priority: 'High', timeline: 'This Week' },
      { description: 'Draft job descriptions for senior backend engineer positions', owner: 'Marcus Rivera', priority: 'High', timeline: 'This Week' },
      { description: 'Research HIPAA compliance requirements and create summary', owner: 'Priya Sharma', priority: 'Medium', timeline: 'Next Week' },
      { description: 'Update sprint planning template for 2-week cadence', owner: 'Marcus Rivera', priority: 'Medium', timeline: 'Next Week' }
    ],
    risks: [
      { description: 'OAuth migration could introduce 2-3 weeks of downtime risk for existing users', mitigation: 'Implement feature flag for gradual rollout; maintain JWT fallback for 30 days' },
      { description: 'Kubernetes learning curve may slow delivery for next 2 sprints', mitigation: 'Allocate training budget; pair senior DevOps with junior team members' }
    ]
  },
  client_summary: 'The engineering team met to discuss infrastructure modernization and process improvements. Key outcomes include a planned migration to enhanced authentication protocols for improved security, adoption of a modern container orchestration platform for better scalability, and an adjusted sprint cadence to optimize team productivity. The team is actively addressing environment stability and third-party integration challenges. Hiring plans are in progress to expand backend engineering capacity. A follow-up meeting is scheduled for next week to review progress on priority items.',
  follow_up_checklist: [
    { item_number: 1, task: 'Create RFC document for authentication migration plan', owner: 'Sarah Chen', priority: 'Critical', timeline: 'This Week' },
    { item_number: 2, task: 'Set up Kubernetes cluster in staging environment', owner: 'James Park', priority: 'High', timeline: 'This Week' },
    { item_number: 3, task: 'Draft senior backend engineer job descriptions', owner: 'Marcus Rivera', priority: 'High', timeline: 'This Week' },
    { item_number: 4, task: 'Renew SSL certificates and implement auto-renewal', owner: 'James Park', priority: 'Critical', timeline: 'Immediate' },
    { item_number: 5, task: 'Contact payment API vendor about rate limits', owner: 'Priya Sharma', priority: 'High', timeline: 'This Week' },
    { item_number: 6, task: 'Research HIPAA compliance requirements', owner: 'Priya Sharma', priority: 'Medium', timeline: 'Next Week' },
    { item_number: 7, task: 'Update sprint planning template for 2-week sprints', owner: 'Marcus Rivera', priority: 'Medium', timeline: 'Next Week' }
  ]
}

const SAMPLE_INPUT = `Sprint Planning & Infrastructure Review - Engineering All-Hands

Date: Monday, Feb 10, 2025
Attendees: Sarah Chen (Lead), James Park (DevOps), Priya Sharma (Backend), Marcus Rivera (PM)

Sarah: Let's start with the auth system. After last week's security audit, I think we need to migrate from JWT to OAuth 2.0. The current implementation has known vulnerabilities.

James: Agreed. I can start setting up the infrastructure. Speaking of which, should we move to Kubernetes? Docker Swarm is showing its limits.

Marcus: The team has been asking for longer sprints too. One-week sprints feel rushed with all the planning overhead. Can we try two-week sprints?

Priya: I'm blocked on testing - the staging environment is down again. SSL certs expired.

James: I'll fix that today. We should automate cert renewal with Let's Encrypt.

Priya: Also, the payment API keeps rate-limiting us during integration tests.

Sarah: Can you contact the vendor about increasing our limits? We also need to think about HIPAA compliance for the healthcare client.

Marcus: I'll check with legal on that. Also, I got word we have budget for two senior backend hires. Need VP approval though.

Sarah: Great. Let me draft the OAuth RFC this week. James, can you get the K8s staging cluster up?

James: On it. The new onboarding flow is waiting on Design's component library v3 though.

Marcus: And QA needs anonymized production data for performance benchmarks. I'll follow up with Data Engineering.`

// ─── Helpers ────────────────────────────────────────────────────────────

function getItemCount(result: MeetingAnalysisResult): number {
  const s = result?.internal_summary
  if (!s) return 0
  return (
    (Array.isArray(s.decisions) ? s.decisions.length : 0) +
    (Array.isArray(s.blockers) ? s.blockers.length : 0) +
    (Array.isArray(s.open_questions) ? s.open_questions.length : 0) +
    (Array.isArray(s.dependencies) ? s.dependencies.length : 0) +
    (Array.isArray(s.approvals) ? s.approvals.length : 0) +
    (Array.isArray(s.tasks) ? s.tasks.length : 0) +
    (Array.isArray(s.risks) ? s.risks.length : 0) +
    (Array.isArray(result.follow_up_checklist) ? result.follow_up_checklist.length : 0)
  )
}

function generateTitle(content: string, meetingType: string): string {
  if (meetingType && meetingType !== 'Other') {
    const dateStr = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
    return `${meetingType} - ${dateStr}`
  }
  const firstLine = content.split('\n')[0]?.trim() ?? ''
  if (firstLine.length > 0) {
    return firstLine.length > 50 ? firstLine.slice(0, 50) + '...' : firstLine
  }
  return 'Meeting Analysis - ' + new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

function priorityBadgeClass(priority: string): string {
  const p = (priority ?? '').toLowerCase()
  if (p === 'critical') return 'bg-red-100 text-red-700 border border-red-200'
  if (p === 'high') return 'bg-amber-100 text-amber-700 border border-amber-200'
  return 'bg-slate-100 text-slate-600 border border-slate-200'
}

function timelineBadgeClass(timeline: string): string {
  const t = (timeline ?? '').toLowerCase()
  if (t.includes('immediate')) return 'bg-red-50 text-red-600'
  if (t.includes('this week') || t.includes('today')) return 'bg-blue-50 text-blue-600'
  return 'bg-green-50 text-green-600'
}

function formatInternalSummaryText(summary: InternalSummary): string {
  let text = '# Internal Summary\n\n'
  const decisions = Array.isArray(summary?.decisions) ? summary.decisions : []
  if (decisions.length > 0) {
    text += '## Decisions Made\n'
    decisions.forEach((d, i) => { text += `${i + 1}. ${d.description}\n   Context: ${d.context ?? 'N/A'}\n   Owner: ${d.owner ?? 'Unassigned'}\n\n` })
  }
  const blockers = Array.isArray(summary?.blockers) ? summary.blockers : []
  if (blockers.length > 0) {
    text += '## Blockers\n'
    blockers.forEach((b, i) => { text += `${i + 1}. ${b.description}\n   Owner: ${b.owner ?? 'Unassigned'}\n   Resolution: ${b.suggested_resolution ?? 'TBD'}\n\n` })
  }
  const questions = Array.isArray(summary?.open_questions) ? summary.open_questions : []
  if (questions.length > 0) {
    text += '## Open Questions\n'
    questions.forEach((q, i) => { text += `${i + 1}. ${q.question}\n   Owner: ${q.owner ?? 'Unassigned'}\n\n` })
  }
  const deps = Array.isArray(summary?.dependencies) ? summary.dependencies : []
  if (deps.length > 0) {
    text += '## Dependencies\n'
    deps.forEach((d, i) => { text += `${i + 1}. ${d.description}\n   Depends on: ${d.depends_on ?? 'N/A'}\n   Owner: ${d.owner ?? 'Unassigned'}\n\n` })
  }
  const approvals = Array.isArray(summary?.approvals) ? summary.approvals : []
  if (approvals.length > 0) {
    text += '## Required Approvals\n'
    approvals.forEach((a, i) => { text += `${i + 1}. ${a.description}\n   Approver: ${a.approver ?? 'TBD'}\n\n` })
  }
  const tasks = Array.isArray(summary?.tasks) ? summary.tasks : []
  if (tasks.length > 0) {
    text += '## Tasks\n'
    tasks.forEach((t, i) => { text += `${i + 1}. ${t.description}\n   Owner: ${t.owner ?? 'Unassigned'} | Priority: ${t.priority ?? 'N/A'} | Timeline: ${t.timeline ?? 'N/A'}\n\n` })
  }
  const risks = Array.isArray(summary?.risks) ? summary.risks : []
  if (risks.length > 0) {
    text += '## Risks\n'
    risks.forEach((r, i) => { text += `${i + 1}. ${r.description}\n   Mitigation: ${r.mitigation ?? 'TBD'}\n\n` })
  }
  return text
}

function formatChecklistText(checklist: ChecklistItem[]): string {
  const items = Array.isArray(checklist) ? checklist : []
  let text = '# Follow-Up Checklist\n\n'
  items.forEach(item => {
    text += `${item.item_number ?? '-'}. [ ] ${item.task ?? ''}\n   Owner: ${item.owner ?? 'Unassigned'} | Priority: ${item.priority ?? 'N/A'} | Timeline: ${item.timeline ?? 'N/A'}\n\n`
  })
  return text
}

function copyToClipboard(text: string): boolean {
  try {
    navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}

function downloadAsMarkdown(content: string, filename: string) {
  const blob = new Blob([content], { type: 'text/markdown' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

function parseAgentResult(raw: unknown): MeetingAnalysisResult {
  let parsed = raw
  if (typeof parsed === 'string') {
    try {
      parsed = JSON.parse(parsed)
    } catch {
      const jsonMatch = (parsed as string).match(/\{[\s\S]*\}/)
      if (jsonMatch) {
        try { parsed = JSON.parse(jsonMatch[0]) } catch { /* fall through */ }
      }
    }
  }
  const obj = parsed as Record<string, unknown> | null | undefined
  const internalRaw = obj?.internal_summary as Record<string, unknown> | undefined
  const internal: InternalSummary = {
    decisions: Array.isArray(internalRaw?.decisions) ? internalRaw.decisions : [],
    blockers: Array.isArray(internalRaw?.blockers) ? internalRaw.blockers : [],
    open_questions: Array.isArray(internalRaw?.open_questions) ? internalRaw.open_questions : [],
    dependencies: Array.isArray(internalRaw?.dependencies) ? internalRaw.dependencies : [],
    approvals: Array.isArray(internalRaw?.approvals) ? internalRaw.approvals : [],
    tasks: Array.isArray(internalRaw?.tasks) ? internalRaw.tasks : [],
    risks: Array.isArray(internalRaw?.risks) ? internalRaw.risks : []
  }
  return {
    internal_summary: internal,
    client_summary: typeof obj?.client_summary === 'string' ? obj.client_summary : '',
    follow_up_checklist: Array.isArray(obj?.follow_up_checklist) ? obj.follow_up_checklist : []
  }
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm leading-relaxed">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part
  )
}

// ─── ErrorBoundary ──────────────────────────────────────────────────────
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm">Try again</button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ─── Sub-components ─────────────────────────────────────────────────────

function LoadingSkeleton() {
  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center gap-3 mb-6">
        <BiAnalyse className="w-5 h-5 text-primary animate-spin" />
        <span className="text-sm font-medium text-muted-foreground">Analyzing meeting content...</span>
      </div>
      <div className="space-y-4">
        <Skeleton className="h-10 w-full rounded-[0.875rem]" />
        <Skeleton className="h-6 w-3/4 rounded-lg" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Skeleton className="h-32 rounded-[0.875rem]" />
          <Skeleton className="h-32 rounded-[0.875rem]" />
        </div>
        <Skeleton className="h-24 w-full rounded-[0.875rem]" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Skeleton className="h-20 rounded-[0.875rem]" />
          <Skeleton className="h-20 rounded-[0.875rem]" />
          <Skeleton className="h-20 rounded-[0.875rem]" />
        </div>
        <Skeleton className="h-40 w-full rounded-[0.875rem]" />
      </div>
    </div>
  )
}

function CopyFeedback({ show }: { show: boolean }) {
  if (!show) return null
  return (
    <span className="inline-flex items-center gap-1 text-xs text-green-600 font-medium animate-pulse">
      <FiCheck className="w-3 h-3" /> Copied
    </span>
  )
}

function SectionHeader({ icon, title, count }: { icon: React.ReactNode; title: string; count: number }) {
  return (
    <div className="flex items-center gap-2 w-full">
      {icon}
      <span className="font-medium text-sm">{title}</span>
      <Badge variant="secondary" className="ml-auto mr-2 text-xs px-2 py-0">{count}</Badge>
    </div>
  )
}

function OwnerBadge({ owner }: { owner?: string }) {
  if (!owner) return null
  return <Badge variant="secondary" className="text-xs font-normal gap-1"><FiUsers className="w-3 h-3" />{owner}</Badge>
}

function PriorityBadge({ priority }: { priority?: string }) {
  if (!priority) return null
  return <span className={cn('inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full', priorityBadgeClass(priority))}><FiFlag className="w-3 h-3" />{priority}</span>
}

function TimelineBadge({ timeline }: { timeline?: string }) {
  if (!timeline) return null
  return <span className={cn('inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full', timelineBadgeClass(timeline))}><FiClock className="w-3 h-3" />{timeline}</span>
}

function InternalSummaryTab({ summary, onCopy, onDownload }: { summary: InternalSummary; onCopy: () => void; onDownload: () => void }) {
  const [copied, setCopied] = useState(false)
  const decisions = Array.isArray(summary?.decisions) ? summary.decisions : []
  const blockers = Array.isArray(summary?.blockers) ? summary.blockers : []
  const questions = Array.isArray(summary?.open_questions) ? summary.open_questions : []
  const deps = Array.isArray(summary?.dependencies) ? summary.dependencies : []
  const approvals = Array.isArray(summary?.approvals) ? summary.approvals : []
  const tasks = Array.isArray(summary?.tasks) ? summary.tasks : []
  const risks = Array.isArray(summary?.risks) ? summary.risks : []

  const handleCopy = () => {
    onCopy()
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-end gap-2 mb-2">
        <CopyFeedback show={copied} />
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="outline" size="sm" onClick={handleCopy} className="gap-1.5 text-xs h-8"><FiCopy className="w-3.5 h-3.5" />Copy</Button>
            </TooltipTrigger>
            <TooltipContent>Copy to clipboard</TooltipContent>
          </Tooltip>
        </TooltipProvider>
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="outline" size="sm" onClick={onDownload} className="gap-1.5 text-xs h-8"><FiDownload className="w-3.5 h-3.5" />Download</Button>
            </TooltipTrigger>
            <TooltipContent>Download as Markdown</TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>

      <Accordion type="multiple" defaultValue={['decisions', 'blockers', 'tasks']} className="space-y-2">
        {decisions.length > 0 && (
          <AccordionItem value="decisions" className="border rounded-[0.875rem] bg-white/75 backdrop-blur-[16px] border-white/20 shadow-sm px-4 overflow-hidden">
            <AccordionTrigger className="hover:no-underline">
              <SectionHeader icon={<FiCheckCircle className="w-4 h-4 text-green-600" />} title="Decisions Made" count={decisions.length} />
            </AccordionTrigger>
            <AccordionContent>
              <div className="space-y-3">
                {decisions.map((d, i) => (
                  <div key={i} className="p-3 rounded-lg bg-green-50/50 border border-green-100">
                    <p className="text-sm font-medium text-foreground mb-1.5">{d.description ?? ''}</p>
                    {d.context && <p className="text-xs text-muted-foreground mb-2">Context: {d.context}</p>}
                    <OwnerBadge owner={d.owner} />
                  </div>
                ))}
              </div>
            </AccordionContent>
          </AccordionItem>
        )}

        {blockers.length > 0 && (
          <AccordionItem value="blockers" className="border rounded-[0.875rem] bg-white/75 backdrop-blur-[16px] border-white/20 shadow-sm px-4 overflow-hidden">
            <AccordionTrigger className="hover:no-underline">
              <SectionHeader icon={<FiAlertOctagon className="w-4 h-4 text-red-600" />} title="Blockers" count={blockers.length} />
            </AccordionTrigger>
            <AccordionContent>
              <div className="space-y-3">
                {blockers.map((b, i) => (
                  <div key={i} className="p-3 rounded-lg bg-red-50/50 border border-red-100">
                    <p className="text-sm font-medium text-foreground mb-1.5">{b.description ?? ''}</p>
                    {b.suggested_resolution && (
                      <div className="flex items-start gap-1.5 text-xs text-muted-foreground mb-2">
                        <FiRefreshCw className="w-3 h-3 mt-0.5 shrink-0" />
                        <span>Resolution: {b.suggested_resolution}</span>
                      </div>
                    )}
                    <OwnerBadge owner={b.owner} />
                  </div>
                ))}
              </div>
            </AccordionContent>
          </AccordionItem>
        )}

        {questions.length > 0 && (
          <AccordionItem value="questions" className="border rounded-[0.875rem] bg-white/75 backdrop-blur-[16px] border-white/20 shadow-sm px-4 overflow-hidden">
            <AccordionTrigger className="hover:no-underline">
              <SectionHeader icon={<FiHelpCircle className="w-4 h-4 text-blue-600" />} title="Open Questions" count={questions.length} />
            </AccordionTrigger>
            <AccordionContent>
              <div className="space-y-3">
                {questions.map((q, i) => (
                  <div key={i} className="p-3 rounded-lg bg-blue-50/50 border border-blue-100">
                    <p className="text-sm font-medium text-foreground mb-1.5">{q.question ?? ''}</p>
                    <OwnerBadge owner={q.owner} />
                  </div>
                ))}
              </div>
            </AccordionContent>
          </AccordionItem>
        )}

        {deps.length > 0 && (
          <AccordionItem value="dependencies" className="border rounded-[0.875rem] bg-white/75 backdrop-blur-[16px] border-white/20 shadow-sm px-4 overflow-hidden">
            <AccordionTrigger className="hover:no-underline">
              <SectionHeader icon={<FiLink className="w-4 h-4 text-purple-600" />} title="Dependencies" count={deps.length} />
            </AccordionTrigger>
            <AccordionContent>
              <div className="space-y-3">
                {deps.map((d, i) => (
                  <div key={i} className="p-3 rounded-lg bg-purple-50/50 border border-purple-100">
                    <p className="text-sm font-medium text-foreground mb-1.5">{d.description ?? ''}</p>
                    {d.depends_on && (
                      <div className="flex items-start gap-1.5 text-xs text-muted-foreground mb-2">
                        <FiLink className="w-3 h-3 mt-0.5 shrink-0" />
                        <span>Depends on: {d.depends_on}</span>
                      </div>
                    )}
                    <OwnerBadge owner={d.owner} />
                  </div>
                ))}
              </div>
            </AccordionContent>
          </AccordionItem>
        )}

        {approvals.length > 0 && (
          <AccordionItem value="approvals" className="border rounded-[0.875rem] bg-white/75 backdrop-blur-[16px] border-white/20 shadow-sm px-4 overflow-hidden">
            <AccordionTrigger className="hover:no-underline">
              <SectionHeader icon={<FiShield className="w-4 h-4 text-amber-600" />} title="Required Approvals" count={approvals.length} />
            </AccordionTrigger>
            <AccordionContent>
              <div className="space-y-3">
                {approvals.map((a, i) => (
                  <div key={i} className="p-3 rounded-lg bg-amber-50/50 border border-amber-100">
                    <p className="text-sm font-medium text-foreground mb-1.5">{a.description ?? ''}</p>
                    <Badge variant="secondary" className="text-xs font-normal gap-1"><FiShield className="w-3 h-3" />Approver: {a.approver ?? 'TBD'}</Badge>
                  </div>
                ))}
              </div>
            </AccordionContent>
          </AccordionItem>
        )}

        {tasks.length > 0 && (
          <AccordionItem value="tasks" className="border rounded-[0.875rem] bg-white/75 backdrop-blur-[16px] border-white/20 shadow-sm px-4 overflow-hidden">
            <AccordionTrigger className="hover:no-underline">
              <SectionHeader icon={<HiOutlineClipboardCheck className="w-4 h-4 text-indigo-600" />} title="Tasks" count={tasks.length} />
            </AccordionTrigger>
            <AccordionContent>
              <div className="space-y-3">
                {tasks.map((t, i) => (
                  <div key={i} className="p-3 rounded-lg bg-indigo-50/50 border border-indigo-100">
                    <p className="text-sm font-medium text-foreground mb-2">{t.description ?? ''}</p>
                    <div className="flex flex-wrap items-center gap-2">
                      <OwnerBadge owner={t.owner} />
                      <PriorityBadge priority={t.priority} />
                      <TimelineBadge timeline={t.timeline} />
                    </div>
                  </div>
                ))}
              </div>
            </AccordionContent>
          </AccordionItem>
        )}

        {risks.length > 0 && (
          <AccordionItem value="risks" className="border rounded-[0.875rem] bg-white/75 backdrop-blur-[16px] border-white/20 shadow-sm px-4 overflow-hidden">
            <AccordionTrigger className="hover:no-underline">
              <SectionHeader icon={<FiAlertTriangle className="w-4 h-4 text-orange-600" />} title="Risks" count={risks.length} />
            </AccordionTrigger>
            <AccordionContent>
              <div className="space-y-3">
                {risks.map((r, i) => (
                  <div key={i} className="p-3 rounded-lg bg-orange-50/50 border border-orange-100">
                    <p className="text-sm font-medium text-foreground mb-1.5">{r.description ?? ''}</p>
                    {r.mitigation && (
                      <div className="flex items-start gap-1.5 text-xs text-muted-foreground">
                        <FiShield className="w-3 h-3 mt-0.5 shrink-0" />
                        <span>Mitigation: {r.mitigation}</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </AccordionContent>
          </AccordionItem>
        )}
      </Accordion>

      {decisions.length === 0 && blockers.length === 0 && questions.length === 0 && deps.length === 0 && approvals.length === 0 && tasks.length === 0 && risks.length === 0 && (
        <div className="text-center py-12 text-muted-foreground">
          <HiOutlineDocumentText className="w-10 h-10 mx-auto mb-3 opacity-40" />
          <p className="text-sm">No internal summary items found.</p>
        </div>
      )}
    </div>
  )
}

function ClientSummaryTab({ summary, onCopy, onDownload }: { summary: string; onCopy: () => void; onDownload: () => void }) {
  const [copied, setCopied] = useState(false)
  const handleCopy = () => {
    onCopy()
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-end gap-2 mb-2">
        <CopyFeedback show={copied} />
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="outline" size="sm" onClick={handleCopy} className="gap-1.5 text-xs h-8"><FiCopy className="w-3.5 h-3.5" />Copy</Button>
            </TooltipTrigger>
            <TooltipContent>Copy to clipboard</TooltipContent>
          </Tooltip>
        </TooltipProvider>
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="outline" size="sm" onClick={onDownload} className="gap-1.5 text-xs h-8"><FiDownload className="w-3.5 h-3.5" />Download</Button>
            </TooltipTrigger>
            <TooltipContent>Download as Markdown</TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>
      <div className="bg-white/75 backdrop-blur-[16px] border border-white/20 shadow-sm rounded-[0.875rem] p-6">
        {summary ? (
          <div className="prose prose-sm max-w-none text-foreground">
            {renderMarkdown(summary)}
          </div>
        ) : (
          <div className="text-center py-12 text-muted-foreground">
            <HiOutlineDocumentText className="w-10 h-10 mx-auto mb-3 opacity-40" />
            <p className="text-sm">No client summary available.</p>
          </div>
        )}
      </div>
    </div>
  )
}

function ChecklistTab({ checklist, onCopy, onDownload }: { checklist: ChecklistItem[]; onCopy: () => void; onDownload: () => void }) {
  const [copied, setCopied] = useState(false)
  const [checked, setChecked] = useState<Record<number, boolean>>({})
  const items = Array.isArray(checklist) ? checklist : []

  const handleCopy = () => {
    onCopy()
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const toggleCheck = (idx: number) => {
    setChecked(prev => ({ ...prev, [idx]: !prev[idx] }))
  }

  // Group by priority
  const grouped: Record<string, ChecklistItem[]> = {}
  const priorityOrder = ['Critical', 'High', 'Medium', 'Low']
  items.forEach(item => {
    const p = item.priority ?? 'Medium'
    const key = priorityOrder.find(k => k.toLowerCase() === p.toLowerCase()) ?? 'Medium'
    if (!grouped[key]) grouped[key] = []
    grouped[key].push(item)
  })

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-end gap-2 mb-2">
        <CopyFeedback show={copied} />
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="outline" size="sm" onClick={handleCopy} className="gap-1.5 text-xs h-8"><FiCopy className="w-3.5 h-3.5" />Copy</Button>
            </TooltipTrigger>
            <TooltipContent>Copy to clipboard</TooltipContent>
          </Tooltip>
        </TooltipProvider>
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="outline" size="sm" onClick={onDownload} className="gap-1.5 text-xs h-8"><FiDownload className="w-3.5 h-3.5" />Download</Button>
            </TooltipTrigger>
            <TooltipContent>Download as Markdown</TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>

      {items.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground bg-white/75 backdrop-blur-[16px] border border-white/20 shadow-sm rounded-[0.875rem]">
          <HiOutlineClipboardCheck className="w-10 h-10 mx-auto mb-3 opacity-40" />
          <p className="text-sm">No follow-up items found.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {priorityOrder.map(priority => {
            const group = grouped[priority]
            if (!group || group.length === 0) return null
            return (
              <div key={priority}>
                <div className="flex items-center gap-2 mb-2">
                  <PriorityBadge priority={priority} />
                  <Separator className="flex-1" />
                </div>
                <div className="space-y-2">
                  {group.map((item, i) => {
                    const globalIdx = items.indexOf(item)
                    return (
                      <div key={i} className={cn('flex items-start gap-3 p-3 rounded-[0.875rem] bg-white/75 backdrop-blur-[16px] border border-white/20 shadow-sm transition-all duration-200', checked[globalIdx] && 'opacity-60')}>
                        <Checkbox checked={!!checked[globalIdx]} onCheckedChange={() => toggleCheck(globalIdx)} className="mt-0.5" />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <p className={cn('text-sm font-medium', checked[globalIdx] && 'line-through text-muted-foreground')}>{item.item_number != null ? `${item.item_number}. ` : ''}{item.task ?? ''}</p>
                          </div>
                          <div className="flex flex-wrap items-center gap-2 mt-2">
                            <OwnerBadge owner={item.owner} />
                            <TimelineBadge timeline={item.timeline} />
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

function HistorySidebar({ history, activeId, onSelect, onClear, collapsed, onToggle }: {
  history: HistoryEntry[]
  activeId: string | null
  onSelect: (entry: HistoryEntry) => void
  onClear: () => void
  collapsed: boolean
  onToggle: () => void
}) {
  return (
    <div className={cn('h-full flex flex-col border-r border-border bg-sidebar-background transition-all duration-300', collapsed ? 'w-0 md:w-14' : 'w-72')}>
      <div className={cn('flex items-center p-3 border-b border-border', collapsed ? 'justify-center' : 'justify-between')}>
        {!collapsed && <span className="text-sm font-semibold text-foreground">History</span>}
        <Button variant="ghost" size="sm" onClick={onToggle} className="h-8 w-8 p-0">
          {collapsed ? <FiChevronRight className="w-4 h-4" /> : <FiChevronLeft className="w-4 h-4" />}
        </Button>
      </div>
      {!collapsed && (
        <>
          <ScrollArea className="flex-1">
            <div className="p-2 space-y-1.5">
              {history.length === 0 ? (
                <div className="text-center py-8 px-3">
                  <FiClock className="w-8 h-8 mx-auto mb-2 text-muted-foreground/40" />
                  <p className="text-xs text-muted-foreground">No analyses yet</p>
                  <p className="text-xs text-muted-foreground mt-1">Your analysis history will appear here</p>
                </div>
              ) : (
                history.map(entry => (
                  <button
                    key={entry.id}
                    onClick={() => onSelect(entry)}
                    className={cn(
                      'w-full text-left p-3 rounded-lg transition-all duration-200 border',
                      activeId === entry.id
                        ? 'bg-accent border-border shadow-sm'
                        : 'bg-transparent border-transparent hover:bg-accent/50'
                    )}
                  >
                    <p className="text-sm font-medium text-foreground truncate">{entry.title}</p>
                    <div className="flex items-center gap-2 mt-1.5">
                      <span className="text-xs text-muted-foreground">{entry.date}</span>
                      <Badge variant="secondary" className="text-[10px] px-1.5 py-0">{entry.itemCount} items</Badge>
                    </div>
                    {entry.meetingType && entry.meetingType !== 'Other' && (
                      <Badge variant="outline" className="text-[10px] px-1.5 py-0 mt-1.5">{entry.meetingType}</Badge>
                    )}
                  </button>
                ))
              )}
            </div>
          </ScrollArea>
          {history.length > 0 && (
            <div className="p-2 border-t border-border">
              <Button variant="ghost" size="sm" onClick={onClear} className="w-full gap-1.5 text-xs text-muted-foreground hover:text-destructive">
                <FiTrash2 className="w-3.5 h-3.5" />
                Clear History
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  )
}

function AgentStatusSection({ activeAgentId, loading }: { activeAgentId: string | null; loading: boolean }) {
  const agents = [
    { id: '699c6213dbe0724fa053698a', name: 'Meeting Action Coordinator', role: 'Manager -- orchestrates sub-agents' },
    { id: '699c61fd600ae54fea781d80', name: 'Meeting Analyzer', role: 'Extracts meeting details' },
    { id: '699c61e95f908714bdc3d9e5', name: 'Action Item Categorizer', role: 'Categorizes items by priority' },
    { id: '699c61ea76330e6a320ece91', name: 'Output Generator', role: 'Formats final output' }
  ]

  return (
    <div className="bg-white/75 backdrop-blur-[16px] border border-white/20 shadow-sm rounded-[0.875rem] p-4 mt-6">
      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Agents powering this app</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
        {agents.map(agent => {
          const isActive = loading && (agent.id === activeAgentId || (activeAgentId === AGENT_ID && agent.id !== AGENT_ID))
          return (
            <div key={agent.id} className={cn('flex items-center gap-2 p-2 rounded-lg text-xs transition-all', isActive ? 'bg-primary/5 border border-primary/20' : 'bg-muted/30')}>
              <div className={cn('w-2 h-2 rounded-full shrink-0', isActive ? 'bg-green-500 animate-pulse' : 'bg-muted-foreground/30')} />
              <div className="min-w-0">
                <p className="font-medium text-foreground truncate">{agent.name}</p>
                <p className="text-muted-foreground truncate">{agent.role}</p>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ─── Main Page ──────────────────────────────────────────────────────────
export default function Page() {
  // State
  const [content, setContent] = useState('')
  const [meetingType, setMeetingType] = useState('')
  const [attendees, setAttendees] = useState('')
  const [loading, setLoading] = useState(false)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [result, setResult] = useState<MeetingAnalysisResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [history, setHistory] = useState<HistoryEntry[]>([])
  const [activeHistoryId, setActiveHistoryId] = useState<string | null>(null)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [sampleMode, setSampleMode] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const [inputError, setInputError] = useState<string | null>(null)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const fileInputRef = useRef<HTMLInputElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  // Load history from localStorage
  useEffect(() => {
    try {
      const stored = localStorage.getItem(HISTORY_KEY)
      if (stored) {
        const parsed = JSON.parse(stored)
        if (Array.isArray(parsed)) setHistory(parsed)
      }
    } catch { /* ignore */ }
  }, [])

  // Save history to localStorage
  const saveHistory = useCallback((entries: HistoryEntry[]) => {
    setHistory(entries)
    try { localStorage.setItem(HISTORY_KEY, JSON.stringify(entries)) } catch { /* ignore */ }
  }, [])

  // Sample data toggle
  useEffect(() => {
    if (sampleMode) {
      setContent(SAMPLE_INPUT)
      setMeetingType('Planning Session')
      setAttendees('Sarah Chen, James Park, Priya Sharma, Marcus Rivera')
      setResult(SAMPLE_RESULT)
      setError(null)
    } else {
      setContent('')
      setMeetingType('')
      setAttendees('')
      setResult(null)
      setActiveHistoryId(null)
    }
  }, [sampleMode])

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
      textareaRef.current.style.height = Math.max(textareaRef.current.scrollHeight, 150) + 'px'
    }
  }, [content])

  // Analyze meeting
  const handleAnalyze = async () => {
    if (!content.trim()) {
      setInputError('Please paste meeting notes or upload a file before analyzing.')
      return
    }
    setInputError(null)
    setError(null)
    setLoading(true)
    setResult(null)
    setActiveAgentId(AGENT_ID)

    const parts: string[] = [`Meeting Content:\n${content.trim()}`]
    if (meetingType) parts.push(`Meeting Type: ${meetingType}`)
    if (attendees.trim()) parts.push(`Attendees: ${attendees.trim()}`)
    parts.push('\nPlease analyze this meeting content and extract all decisions, blockers, open questions, dependencies, approvals, action items, and risks. Categorize each by priority and timeline. Generate an internal task summary, a client-safe summary, and a follow-up checklist.')

    const message = parts.join('\n\n')

    try {
      const apiResult = await callAIAgent(message, AGENT_ID)
      if (apiResult.success) {
        const parsed = parseAgentResult(apiResult?.response?.result)
        setResult(parsed)

        // Save to history
        const entry: HistoryEntry = {
          id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
          title: generateTitle(content, meetingType),
          date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
          meetingType: meetingType || 'Other',
          attendees: attendees,
          itemCount: getItemCount(parsed),
          result: parsed,
          inputContent: content
        }
        const updated = [entry, ...history].slice(0, 50)
        saveHistory(updated)
        setActiveHistoryId(entry.id)
      } else {
        setError(apiResult?.error ?? apiResult?.response?.message ?? 'An error occurred while analyzing the meeting content. Please try again.')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred. Please try again.')
    } finally {
      setLoading(false)
      setActiveAgentId(null)
    }
  }

  // File handling
  const handleFileRead = (file: File) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      const text = e.target?.result
      if (typeof text === 'string') {
        setContent(prev => prev ? prev + '\n\n' + text : text)
      }
    }
    reader.readAsText(file)
  }

  const handleFileDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    const files = e.dataTransfer.files
    if (files.length > 0) {
      const file = files[0]
      if (file.name.endsWith('.txt') || file.name.endsWith('.md') || file.type.startsWith('text/')) {
        handleFileRead(file)
      }
    }
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (files && files.length > 0) {
      handleFileRead(files[0])
    }
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  // History
  const handleHistorySelect = (entry: HistoryEntry) => {
    setResult(entry.result)
    setContent(entry.inputContent)
    setMeetingType(entry.meetingType || '')
    setAttendees(entry.attendees || '')
    setActiveHistoryId(entry.id)
    setError(null)
    setSampleMode(false)
    setMobileMenuOpen(false)
  }

  const handleClearHistory = () => {
    saveHistory([])
    setActiveHistoryId(null)
  }

  // Clear input
  const handleClear = () => {
    setContent('')
    setMeetingType('')
    setAttendees('')
    setResult(null)
    setError(null)
    setInputError(null)
    setActiveHistoryId(null)
    setSampleMode(false)
  }

  // Copy and download handlers
  const handleCopyInternal = () => {
    if (result?.internal_summary) copyToClipboard(formatInternalSummaryText(result.internal_summary))
  }
  const handleDownloadInternal = () => {
    if (result?.internal_summary) downloadAsMarkdown(formatInternalSummaryText(result.internal_summary), 'internal-summary.md')
  }
  const handleCopyClient = () => {
    if (result?.client_summary) copyToClipboard(result.client_summary)
  }
  const handleDownloadClient = () => {
    if (result?.client_summary) downloadAsMarkdown(`# Client Summary\n\n${result.client_summary}`, 'client-summary.md')
  }
  const handleCopyChecklist = () => {
    if (result?.follow_up_checklist) copyToClipboard(formatChecklistText(result.follow_up_checklist))
  }
  const handleDownloadChecklist = () => {
    if (result?.follow_up_checklist) downloadAsMarkdown(formatChecklistText(result.follow_up_checklist), 'follow-up-checklist.md')
  }

  return (
    <ErrorBoundary>
      <div
        className="min-h-screen flex flex-col font-sans"
        style={{ background: 'linear-gradient(135deg, hsl(210, 20%, 97%) 0%, hsl(220, 25%, 95%) 35%, hsl(200, 20%, 96%) 70%, hsl(230, 15%, 97%) 100%)' }}
      >
        {/* Header */}
        <header className="h-14 flex items-center justify-between px-4 md:px-6 border-b border-border bg-white/60 backdrop-blur-[16px] z-20 shrink-0">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="sm" className="md:hidden h-8 w-8 p-0" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
              {mobileMenuOpen ? <FiX className="w-4 h-4" /> : <FiMenu className="w-4 h-4" />}
            </Button>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
                <HiOutlineClipboardCheck className="w-4 h-4 text-primary-foreground" />
              </div>
              <h1 className="text-base font-semibold text-foreground tracking-tight">Meeting-to-Action Tracker</h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground cursor-pointer select-none">Sample Data</Label>
            <Switch id="sample-toggle" checked={sampleMode} onCheckedChange={setSampleMode} />
          </div>
        </header>

        <div className="flex flex-1 overflow-hidden relative">
          {/* Mobile sidebar overlay */}
          {mobileMenuOpen && (
            <div className="fixed inset-0 z-30 bg-black/30 md:hidden" onClick={() => setMobileMenuOpen(false)}>
              <div className="absolute left-0 top-14 bottom-0 w-72 bg-sidebar-background shadow-xl" onClick={e => e.stopPropagation()}>
                <HistorySidebar
                  history={history}
                  activeId={activeHistoryId}
                  onSelect={handleHistorySelect}
                  onClear={handleClearHistory}
                  collapsed={false}
                  onToggle={() => setMobileMenuOpen(false)}
                />
              </div>
            </div>
          )}

          {/* Desktop sidebar */}
          <div className="hidden md:block shrink-0">
            <HistorySidebar
              history={history}
              activeId={activeHistoryId}
              onSelect={handleHistorySelect}
              onClear={handleClearHistory}
              collapsed={sidebarCollapsed}
              onToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
            />
          </div>

          {/* Main content */}
          <main className="flex-1 overflow-y-auto">
            <div className="max-w-4xl mx-auto p-4 md:p-6 lg:p-8 space-y-6">

              {/* Input Section */}
              <section className="bg-white/75 backdrop-blur-[16px] border border-white/20 shadow-md rounded-[0.875rem] p-5 md:p-6">
                <div className="flex items-center gap-2 mb-4">
                  <FiFileText className="w-5 h-5 text-primary" />
                  <h2 className="text-base font-semibold text-foreground">Meeting Content</h2>
                </div>

                {/* Textarea */}
                <Textarea
                  ref={textareaRef}
                  value={content}
                  onChange={e => { setContent(e.target.value); setInputError(null) }}
                  placeholder="Paste meeting notes, email thread, or transcript..."
                  className="min-h-[150px] resize-none bg-white/60 border-border rounded-lg text-sm leading-relaxed"
                  rows={6}
                />

                {/* File dropzone */}
                <div
                  onDragOver={e => { e.preventDefault(); setIsDragging(true) }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleFileDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={cn(
                    'mt-3 border-2 border-dashed rounded-lg p-4 text-center cursor-pointer transition-all duration-200',
                    isDragging ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/40 hover:bg-accent/30'
                  )}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".txt,.md,text/*"
                    onChange={handleFileSelect}
                    className="hidden"
                  />
                  <FiUpload className={cn('w-5 h-5 mx-auto mb-1.5', isDragging ? 'text-primary' : 'text-muted-foreground')} />
                  <p className="text-xs text-muted-foreground">
                    {isDragging ? 'Drop file here' : 'Drag & drop a .txt or .md file, or click to browse'}
                  </p>
                </div>

                {/* Optional fields */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs text-muted-foreground">Meeting Type (optional)</Label>
                    <Select value={meetingType} onValueChange={setMeetingType}>
                      <SelectTrigger className="bg-white/60 h-9 text-sm">
                        <SelectValue placeholder="Select type..." />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Internal Standup">Internal Standup</SelectItem>
                        <SelectItem value="Client Call">Client Call</SelectItem>
                        <SelectItem value="Planning Session">Planning Session</SelectItem>
                        <SelectItem value="Review">Review</SelectItem>
                        <SelectItem value="Other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs text-muted-foreground">Attendees (optional)</Label>
                    <Input
                      value={attendees}
                      onChange={e => setAttendees(e.target.value)}
                      placeholder="e.g. Alice, Bob, Charlie"
                      className="bg-white/60 h-9 text-sm"
                    />
                  </div>
                </div>

                {/* Error message */}
                {inputError && (
                  <div className="mt-3 flex items-center gap-2 text-sm text-destructive bg-red-50 rounded-lg p-3 border border-red-100">
                    <FiAlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{inputError}</span>
                  </div>
                )}

                {/* Action buttons */}
                <div className="flex items-center gap-3 mt-4">
                  <Button onClick={handleAnalyze} disabled={loading || !content.trim()} className="gap-2 px-6">
                    {loading ? (
                      <>
                        <BiAnalyse className="w-4 h-4 animate-spin" />
                        Analyzing...
                      </>
                    ) : (
                      <>
                        <BiAnalyse className="w-4 h-4" />
                        Analyze Meeting
                      </>
                    )}
                  </Button>
                  <Button variant="outline" onClick={handleClear} disabled={loading} className="gap-1.5">
                    <FiX className="w-4 h-4" />
                    Clear
                  </Button>
                </div>
              </section>

              {/* Results Section */}
              {loading && <LoadingSkeleton />}

              {error && !loading && (
                <div className="bg-white/75 backdrop-blur-[16px] border border-red-200 shadow-md rounded-[0.875rem] p-6">
                  <div className="flex items-start gap-3">
                    <FiAlertTriangle className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <h3 className="text-sm font-semibold text-destructive mb-1">Analysis Failed</h3>
                      <p className="text-sm text-muted-foreground mb-3">{error}</p>
                      <Button variant="outline" size="sm" onClick={handleAnalyze} className="gap-1.5">
                        <FiRefreshCw className="w-3.5 h-3.5" />
                        Retry Analysis
                      </Button>
                    </div>
                  </div>
                </div>
              )}

              {result && !loading && (
                <section className="bg-white/75 backdrop-blur-[16px] border border-white/20 shadow-md rounded-[0.875rem] overflow-hidden">
                  <Tabs defaultValue="internal" className="w-full">
                    <div className="border-b border-border px-4 pt-4 pb-0 bg-white/30">
                      <TabsList className="w-full sm:w-auto">
                        <TabsTrigger value="internal" className="gap-1.5 text-xs sm:text-sm">
                          <HiOutlineDocumentText className="w-3.5 h-3.5" />
                          Internal Summary
                        </TabsTrigger>
                        <TabsTrigger value="client" className="gap-1.5 text-xs sm:text-sm">
                          <FiUsers className="w-3.5 h-3.5" />
                          Client Summary
                        </TabsTrigger>
                        <TabsTrigger value="checklist" className="gap-1.5 text-xs sm:text-sm">
                          <HiOutlineClipboardCheck className="w-3.5 h-3.5" />
                          Follow-Up
                        </TabsTrigger>
                      </TabsList>
                    </div>

                    <div className="p-4 md:p-5">
                      <TabsContent value="internal" className="mt-0">
                        <InternalSummaryTab
                          summary={result.internal_summary ?? EMPTY_SUMMARY}
                          onCopy={handleCopyInternal}
                          onDownload={handleDownloadInternal}
                        />
                      </TabsContent>
                      <TabsContent value="client" className="mt-0">
                        <ClientSummaryTab
                          summary={result.client_summary ?? ''}
                          onCopy={handleCopyClient}
                          onDownload={handleDownloadClient}
                        />
                      </TabsContent>
                      <TabsContent value="checklist" className="mt-0">
                        <ChecklistTab
                          checklist={result.follow_up_checklist ?? []}
                          onCopy={handleCopyChecklist}
                          onDownload={handleDownloadChecklist}
                        />
                      </TabsContent>
                    </div>
                  </Tabs>
                </section>
              )}

              {/* Empty state when no result and not loading */}
              {!result && !loading && !error && (
                <div className="text-center py-16">
                  <div className="w-16 h-16 rounded-2xl bg-white/75 backdrop-blur-[16px] border border-white/20 shadow-sm flex items-center justify-center mx-auto mb-4">
                    <BiAnalyse className="w-8 h-8 text-muted-foreground/50" />
                  </div>
                  <h3 className="text-base font-semibold text-foreground mb-1">Ready to analyze</h3>
                  <p className="text-sm text-muted-foreground max-w-md mx-auto">
                    Paste your meeting notes, email thread, or transcript above, then click "Analyze Meeting" to extract decisions, action items, blockers, and more.
                  </p>
                </div>
              )}

              {/* Agent Status */}
              <AgentStatusSection activeAgentId={activeAgentId} loading={loading} />

            </div>
          </main>
        </div>
      </div>
    </ErrorBoundary>
  )
}
