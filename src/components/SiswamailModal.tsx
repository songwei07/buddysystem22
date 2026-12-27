import { useEffect, useRef, useState } from 'react'
import { CheckCircle2, Loader2, ShieldCheck, X } from 'lucide-react'
import { OCC, YearOfStudy } from '../types'

interface SiswamailModalProps {
  initialMode?: 'login' | 'signup'
  currentName: string
  currentEmail: string
  currentOcc: OCC | ''
  currentYear: YearOfStudy | ''
  onClose: () => void
  onAuthenticated: (payload: {
    mode: 'login' | 'signup'
    email: string
    name?: string
    occ?: OCC
    year?: YearOfStudy
  }) => void
}

export function SiswamailModal({
  initialMode = 'login',
  currentName,
  currentEmail,
  currentOcc,
  currentYear,
  onClose,
  onAuthenticated,
}: SiswamailModalProps) {
  const [mode, setMode] = useState<'login' | 'signup'>(initialMode)
  const [name, setName] = useState(initialMode === 'signup' ? currentName : currentName)
  const [email, setEmail] = useState(currentEmail)
  const [password, setPassword] = useState('')
  const [occ, setOcc] = useState<OCC | ''>(currentOcc)
  const [year, setYear] = useState<YearOfStudy | ''>(currentYear)
  const [error, setError] = useState('')
  const [status, setStatus] = useState<'idle' | 'verifying' | 'success'>('idle')
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    inputRef.current?.focus()
  }, [mode])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const cleanedEmail = email.trim().toLowerCase()
    if (mode === 'signup' && name.trim().length < 2) {
      setError('Enter your full name so matched peers know who you are.')
      return
    }
    if (mode === 'signup' && (!occ || !year)) {
      setError('Select your OCC group and Year of Study to personalize matches.')
      return
    }
    if (!cleanedEmail) {
      setError('Enter your Universiti Malaya Siswamail address to continue.')
      return
    }
    if (!cleanedEmail.endsWith('@siswa.um.edu.my')) {
      setError(
        'Only official @siswa.um.edu.my emails are accepted for FSKTM BuddyMatch. Try e.g. 26041822@siswa.um.edu.my.',
      )
      return
    }
    if (password.trim().length < 4) {
      setError('Enter a password of at least 4 characters.')
      return
    }

    setError('')
    setStatus('verifying')
    window.setTimeout(() => {
      setStatus('success')
      window.setTimeout(() => {
        onAuthenticated({
          mode,
          email: cleanedEmail,
          name: mode === 'signup' ? name.trim() : undefined,
          occ: mode === 'signup' && occ ? occ : undefined,
          year: mode === 'signup' && year ? year : undefined,
        })
      }, 650)
    }, 500)
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="siswamail-title"
      onKeyDown={(e) => e.key === 'Escape' && status === 'idle' && onClose()}
    >
      <div className="bm-animate-enter flex max-h-[88vh] w-full max-w-md flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white text-[#1C1917] shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-[#E85D3F]">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 id="siswamail-title" className="text-[18px] font-bold text-[#1C1917]">
                {mode === 'login' ? 'Log in to BuddyMatch' : 'Create UM Student Account'}
              </h2>
              <p className="text-[13px] text-[#78716C]">
                Verified @siswa.um.edu.my access for FSKTM peers
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close authentication dialog"
            className="rounded-xl p-1.5 text-[#78716C] hover:bg-slate-100 hover:text-[#1C1917]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Mode Switcher */}
        {status !== 'success' && (
          <div className="px-6 pt-5">
            <div
              role="tablist"
              aria-label="Authentication mode"
              className="grid grid-cols-2 rounded-xl border border-slate-200 bg-[#FAF4EC] p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'login'}
                onClick={() => {
                  setMode('login')
                  setError('')
                }}
                className={`rounded-lg py-2 text-[13.5px] font-bold transition-colors ${
                  mode === 'login'
                    ? 'bg-white text-[#1C1917] shadow-xs'
                    : 'text-[#78716C] hover:text-[#1C1917]'
                }`}
              >
                Log in
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'signup'}
                onClick={() => {
                  setMode('signup')
                  setError('')
                }}
                className={`rounded-lg py-2 text-[13.5px] font-bold transition-colors ${
                  mode === 'signup'
                    ? 'bg-white text-[#1C1917] shadow-xs'
                    : 'text-[#78716C] hover:text-[#1C1917]'
                }`}
              >
                Sign up
              </button>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4 overflow-y-auto p-6">
          {status === 'success' ? (
            <div
              role="status"
              aria-live="polite"
              className="flex flex-col items-center gap-2.5 py-6 text-center"
            >
              <CheckCircle2 className="h-11 w-11 text-[#0F766E]" aria-hidden="true" />
              <p className="text-[17px] font-bold text-[#1C1917]">
                {mode === 'login' ? 'Signed in with Siswamail' : 'Student account verified'}
              </p>
              <p className="text-[14px] font-medium text-[#E85D3F]">{email.trim().toLowerCase()}</p>
            </div>
          ) : (
            <>
              {mode === 'signup' && (
                <div>
                  <label
                    htmlFor="auth-name"
                    className="block text-[13.5px] font-semibold text-[#292524]"
                  >
                    Full Name <span aria-hidden="true">*</span>
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value)
                      if (error) setError('')
                    }}
                    placeholder="e.g. Aiman Hakim"
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#FAF4EC] px-3.5 py-2.5 text-[14px] text-[#1C1917] focus:border-[#E85D3F] focus:bg-white focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="siswamail-input"
                  className="block text-[13.5px] font-semibold text-[#292524]"
                >
                  UM Siswamail <span aria-hidden="true">*</span>
                </label>
                <input
                  ref={inputRef}
                  id="siswamail-input"
                  type="email"
                  required
                  aria-required="true"
                  aria-invalid={!!error}
                  aria-describedby={error ? 'siswamail-error' : 'siswamail-hint'}
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value)
                    if (error) setError('')
                  }}
                  placeholder="26041822@siswa.um.edu.my"
                  className={`mt-1.5 w-full rounded-xl border bg-[#FAF4EC] px-3.5 py-2.5 text-[14px] text-[#1C1917] focus:bg-white focus:outline-none ${
                    error ? 'border-red-400' : 'border-slate-200 focus:border-[#E85D3F]'
                  }`}
                />
              </div>

              <div>
                <label
                  htmlFor="auth-password"
                  className="block text-[13.5px] font-semibold text-[#292524]"
                >
                  Password <span aria-hidden="true">*</span>
                </label>
                <input
                  id="auth-password"
                  type="password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value)
                    if (error) setError('')
                  }}
                  placeholder="Enter password"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#FAF4EC] px-3.5 py-2.5 text-[14px] text-[#1C1917] focus:border-[#E85D3F] focus:bg-white focus:outline-none"
                />
              </div>

              {mode === 'signup' && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="auth-occ"
                      className="block text-[13.5px] font-semibold text-[#292524]"
                    >
                      OCC Group
                    </label>
                    <select
                      id="auth-occ"
                      value={occ}
                      onChange={(e) => setOcc(e.target.value as OCC | '')}
                      className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#FAF4EC] px-3 py-2.5 text-[14px] text-[#1C1917] focus:border-[#E85D3F] focus:bg-white focus:outline-none"
                    >
                      <option value="">Choose OCC...</option>
                      <option value="OCC 1">OCC 1</option>
                      <option value="OCC 2">OCC 2</option>
                      <option value="OCC 3">OCC 3</option>
                      <option value="OCC 4">OCC 4</option>
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="auth-year"
                      className="block text-[13.5px] font-semibold text-[#292524]"
                    >
                      Year of Study
                    </label>
                    <select
                      id="auth-year"
                      value={year}
                      onChange={(e) => setYear(e.target.value as YearOfStudy | '')}
                      className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#FAF4EC] px-3 py-2.5 text-[14px] text-[#1C1917] focus:border-[#E85D3F] focus:bg-white focus:outline-none"
                    >
                      <option value="">Choose Year...</option>
                      <option value="Year 1">Year 1</option>
                      <option value="Year 2">Year 2</option>
                      <option value="Year 3">Year 3</option>
                      <option value="Year 4">Year 4</option>
                    </select>
                  </div>
                </div>
              )}

              {error ? (
                <p id="siswamail-error" role="alert" className="text-[13px] text-red-600">
                  {error}
                </p>
              ) : (
                <p id="siswamail-hint" className="text-[12.5px] text-[#78716C]">
                  Only official <strong className="font-semibold text-[#44403C]">@siswa.um.edu.my</strong>{' '}
                  emails are accepted. Try any non-UM email to preview domain validation.
                </p>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-[13.5px] font-semibold text-[#57534E] hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={status === 'verifying'}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#E85D3F] px-5 py-2 text-[13.5px] font-bold text-white transition-colors hover:bg-[#C2410C] disabled:opacity-60"
                >
                  {status === 'verifying' ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      Verifying...
                    </>
                  ) : mode === 'login' ? (
                    'Log in with Siswamail'
                  ) : (
                    'Create Student Account'
                  )}
                </button>
              </div>
            </>
          )}
        </form>
      </div>
    </div>
  )
}
