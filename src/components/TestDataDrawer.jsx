import { useEffect, useMemo, useRef, useState } from 'react'
import { FileJson2, Upload, X } from 'lucide-react'
import { testDataPresets } from '../data/testPresets.js'

function describeDraft(value) {
  if (!value.trim()) {
    return {
      kind: 'empty',
      message: 'No JSON entered. Applying this will show the empty-data state.',
    }
  }

  try {
    const parsed = JSON.parse(value)
    const count = Array.isArray(parsed)
      ? parsed.length
      : Array.isArray(parsed?.filings)
        ? parsed.filings.length
        : null
    return {
      kind: 'valid',
      message:
        count === null
          ? 'JSON syntax is valid. The input must contain a filings array to show company data.'
          : `JSON syntax is valid. ${count} ${count === 1 ? 'filing' : 'filings'} detected.`,
    }
  } catch {
    return {
      kind: 'invalid',
      message:
        'This text is not valid JSON. Applying it will show the validation message on the page.',
    }
  }
}

export default function TestDataDrawer({
  open,
  value,
  onChange,
  onApply,
  onClose,
  returnFocusRef,
}) {
  const [fileError, setFileError] = useState('')
  const [fileName, setFileName] = useState('')
  const dialogRef = useRef(null)
  const closeButtonRef = useRef(null)
  const contentRef = useRef(null)
  const draftStatus = useMemo(() => describeDraft(value), [value])

  useEffect(() => {
    if (!open) {
      return undefined
    }

    const previousFocus = document.activeElement
    const returnFocusTarget = returnFocusRef?.current
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeButtonRef.current?.focus()
    contentRef.current?.scrollTo({ top: 0 })

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        onClose()
        return
      }
      if (event.key !== 'Tab') {
        return
      }

      const focusable = dialogRef.current?.querySelectorAll(
        'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), [href], [tabindex]:not([tabindex="-1"])',
      )
      if (!focusable?.length) {
        return
      }

      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKeyDown)
      const focusTarget = returnFocusTarget || previousFocus
      focusTarget?.focus?.()
    }
  }, [open, onClose, returnFocusRef])

  async function handleFileChange(event) {
    const input = event.currentTarget
    const file = input.files?.[0]
    if (!file) {
      return
    }

    try {
      const text = await file.text()
      onChange(text)
      setFileName(file.name)
      setFileError('')
    } catch {
      setFileError('This file could not be read. Try another JSON file.')
    } finally {
      input.value = ''
    }
  }

  if (!open) {
    return null
  }

  function applyPreset(preset) {
    setFileName('')
    setFileError('')
    onApply(preset.value, preset.label)
  }

  return (
    <div className="fixed inset-0 z-50" role="presentation">
      <button
        type="button"
        aria-label="Close test data drawer"
        onClick={onClose}
        className="absolute inset-0 size-full cursor-default bg-slate-950/35"
      />
      <aside
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="test-data-title"
        aria-describedby="test-data-description"
        className="absolute inset-y-0 right-0 flex h-dvh w-full max-w-xl flex-col border-l border-slate-200 bg-white shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-4 py-4 sm:px-6">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-800">
              Review tools
            </p>
            <h2
              id="test-data-title"
              className="mt-1 text-lg font-semibold tracking-tight text-slate-950"
            >
              Test data &amp; input
            </h2>
            <p
              id="test-data-description"
              className="mt-1 text-xs leading-5 text-slate-500"
            >
              Paste or load filings JSON, or pick a preset to see how this page
              responds.
            </p>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
            aria-label="Close drawer"
          >
            <X aria-hidden="true" size={18} />
          </button>
        </div>

        <div
          ref={contentRef}
          className="min-h-0 flex-1 space-y-5 overflow-y-auto px-4 py-5 sm:px-6"
        >
          <section aria-labelledby="preset-heading">
            <div className="mb-2 flex items-center justify-between gap-2">
              <h3
                id="preset-heading"
                className="text-xs font-bold uppercase tracking-[0.1em] text-slate-700"
              >
                One-click presets
              </h3>
              <span className="text-[10px] text-slate-400">
                Applies immediately
              </span>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {testDataPresets.map((preset, index) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className={`min-h-11 min-w-0 rounded-xl border p-3 text-left transition hover:border-emerald-300 hover:bg-emerald-50/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 ${
                    index === 0
                      ? 'border-emerald-200 bg-emerald-50/50'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2 break-words text-xs font-semibold text-slate-900">
                    <FileJson2
                      aria-hidden="true"
                      size={15}
                      className="shrink-0 text-emerald-800"
                    />
                    {preset.label}
                  </span>
                  <span className="mt-1 block break-words text-[11px] leading-4 text-slate-500">
                    {preset.description}
                  </span>
                </button>
              ))}
            </div>
          </section>

          <section aria-labelledby="json-input-heading">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <h3
                id="json-input-heading"
                className="text-xs font-bold uppercase tracking-[0.1em] text-slate-700"
              >
                Filing JSON
              </h3>
              <label className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-50 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-emerald-700">
                <Upload aria-hidden="true" size={14} />
                Load a file
                <input
                  type="file"
                  accept=".json,application/json,text/json"
                  onChange={handleFileChange}
                  className="sr-only"
                  aria-label="Load filings JSON file"
                />
              </label>
            </div>
            <textarea
              value={value}
              onChange={(event) => {
                onChange(event.target.value)
                setFileName('')
                setFileError('')
              }}
              spellCheck="false"
              wrap="soft"
              aria-label="Paste or edit filings JSON"
              placeholder='{"company":"Example Private Limited","filings":[]}'
              className="min-h-64 w-full resize-y rounded-xl border border-slate-300 bg-slate-950 p-3 font-mono text-[11px] leading-5 text-slate-100 outline-none placeholder:text-slate-500 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
            />
            <div
              className={`mt-2 flex items-start gap-2 rounded-lg px-3 py-2 text-[11px] leading-4 ${
                draftStatus.kind === 'invalid'
                  ? 'bg-rose-50 text-rose-800'
                  : draftStatus.kind === 'empty'
                    ? 'bg-slate-100 text-slate-600'
                    : 'bg-emerald-50 text-emerald-900'
              }`}
              role="status"
              aria-live="polite"
            >
              <span className="min-w-0 break-words">{draftStatus.message}</span>
              {fileName ? (
                <span className="ml-auto shrink-0 break-all font-medium">
                  {fileName}
                </span>
              ) : null}
            </div>
            {fileError ? (
              <p role="alert" className="mt-2 text-xs text-rose-800">
                {fileError}
              </p>
            ) : null}
          </section>
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-slate-200 bg-white px-4 py-3 sm:flex-row sm:justify-end sm:px-6">
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
          >
            Keep current view
          </button>
          <button
            type="button"
            onClick={() => onApply(value, 'Custom JSON')}
            className="min-h-11 rounded-xl bg-emerald-900 px-4 text-xs font-semibold text-white transition hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
          >
            Apply this JSON
          </button>
        </div>
      </aside>
    </div>
  )
}
