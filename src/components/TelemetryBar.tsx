import { useEffect, useState } from 'react'
import { AlertTriangle, Check, Download, Play, Square, X } from 'lucide-react'
import { TelemetryEntry } from '../types'

const UT_TASKS = [
  'T1: Tune AI Weights & Profile (Data-Driven)',
  'T2: Compare 2 Matches & Breakdown (Event-Driven)',
  'T3: Pair Up + AI Icebreaker (Both)',
  'T4: Study Circle + Mutual Slot Proposal (Both)',
  'T5: Outing Proposal + Comfort/Safety (Both)',
]

interface TelemetryBarProps {
  currentPath: string[]
  logs: TelemetryEntry[]
  onRecordEntry: (entry: TelemetryEntry) => void
  onClearCurrentPath: () => void
  onClose: () => void
}

export function TelemetryBar({
  currentPath,
  logs,
  onRecordEntry,
  onClearCurrentPath,
  onClose,
}: TelemetryBarProps) {
  const [participantId, setParticipantId] = useState('P01')
  const [taskName, setTaskName] = useState(UT_TASKS[0])
  const [running, setRunning] = useState(false)
  const [elapsedSec, setElapsedSec] = useState(0)
  const [errors, setErrors] = useState(0)

  useEffect(() => {
    if (!running) return
    const timer = window.setInterval(() => {
      setElapsedSec((s) => s + 1)
    }, 1000)
    return () => window.clearInterval(timer)
  }, [running])

  const handleStart = () => {
    onClearCurrentPath()
    setElapsedSec(0)
    setErrors(0)
    setRunning(true)
  }

  const handleComplete = () => {
    setRunning(false)
    onRecordEntry({
      participantId,
      taskName,
      durationSec: elapsedSec,
      errors,
      path: currentPath.length > 0 ? currentPath : ['Discover'],
      completedAt: new Date().toLocaleTimeString(),
    })
  }

  const handleExportCsv = () => {
    if (logs.length === 0) return
    const header = 'Participant,Task,Duration_Sec,Errors,Navigation_Path,Completed_At'
    const rows = logs.map((l) =>
      [
        l.participantId,
        `"${l.taskName}"`,
        l.durationSec,
        l.errors,
        `"${l.path.join(' -> ')}"`,
        l.completedAt,
      ].join(','),
    )
    const blob = new Blob([[header, ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `buddymatch-usability-telemetry-${participantId}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <aside
      aria-label="Usability testing telemetry recorder"
      className="fixed bottom-5 left-5 z-40 w-[min(92vw,470px)] rounded-2xl border border-slate-700 bg-[#0F172A] p-5 text-white shadow-2xl"
    >
      <div className="flex items-center justify-between gap-2 border-b border-white/15 pb-3">
        <div>
          <span className="text-[15px] font-bold text-blue-300">
            Usability Testing Telemetry Recorder
          </span>
          <p className="text-[13px] text-slate-300">
            Logs completion time, error count &amp; navigation path for Week 12 CSV
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close telemetry recorder"
          className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className="mt-3.5 grid grid-cols-3 gap-2.5">
        <input
          aria-label="Participant ID"
          type="text"
          value={participantId}
          onChange={(e) => setParticipantId(e.target.value)}
          className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-[14px] font-bold text-white focus:border-blue-400 focus:outline-none"
        />
        <select
          aria-label="Select usability task"
          value={taskName}
          onChange={(e) => setTaskName(e.target.value)}
          className="col-span-2 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-[14px] text-white focus:border-blue-400 focus:outline-none"
        >
          {UT_TASKS.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </div>

      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-4 text-[14px] tabular-nums">
          <span>
            Time: <strong className="text-blue-300">{elapsedSec}s</strong>
          </span>
          <span>
            Errors: <strong className="text-amber-300">{errors}</strong>
          </span>
          <span>
            Saved: <strong className="text-white">{logs.length}</strong>
          </span>
        </div>

        <div className="flex items-center gap-2">
          {!running ? (
            <button
              type="button"
              onClick={handleStart}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-3.5 py-2 text-[14px] font-bold text-white hover:bg-[#1D4ED8]"
            >
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              Start
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setErrors((e) => e + 1)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3 py-2 text-[14px] font-bold text-slate-950 hover:bg-amber-400"
              >
                <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                +1 Error
              </button>
              <button
                type="button"
                onClick={handleComplete}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-[14px] font-bold text-[#0F172A] hover:bg-slate-100"
              >
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                Finish
              </button>
              <button
                type="button"
                onClick={() => setRunning(false)}
                aria-label="Stop timer"
                className="rounded-xl border border-white/25 p-2 text-white hover:bg-white/10"
              >
                <Square className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </>
          )}

          <button
            type="button"
            disabled={logs.length === 0}
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 px-3 py-2 text-[14px] font-bold text-white hover:bg-white/10 disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            CSV
          </button>
        </div>
      </div>

      <p className="mt-3 truncate text-[13px] text-slate-400">
        Path: {currentPath.length > 0 ? currentPath.slice(-6).join(' -> ') : 'Waiting for clicks'}
      </p>
    </aside>
  )
}
