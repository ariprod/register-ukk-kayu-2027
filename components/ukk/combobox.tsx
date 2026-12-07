'use client'

import { useId, useMemo, useRef, useState } from 'react'
import { Check, ChevronsUpDown, PencilLine } from 'lucide-react'
import { cn } from '@/lib/utils'

export type ComboOption = { value: string; label: string; hint?: string; key?: string }

export function Combobox({
  id,
  value,
  options,
  onSelect,
  allowCustom = false,
  required,
  placeholder,
  emptyText = 'Tidak ada hasil.',
  maxLength = 2000,
}: {
  id: string
  value: string
  options: ComboOption[]
  onSelect: (option: ComboOption) => void
  allowCustom?: boolean
  required?: boolean
  placeholder?: string
  emptyText?: string
  maxLength?: number
}) {
  const listId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return options.slice(0, 200)
    return options
      .filter((o) => o.label.toLowerCase().includes(q) || o.hint?.toLowerCase().includes(q))
      .slice(0, 200)
  }, [options, query])

  const trimmed = query.trim()
  const showCustom =
    allowCustom && trimmed !== '' && !options.some((o) => o.value.toLowerCase() === trimmed.toLowerCase())
  const items: ComboOption[] = showCustom
    ? [...filtered, { value: trimmed, label: trimmed, key: '__custom__' }]
    : filtered

  function openList() {
    setQuery('')
    setActive(Math.max(0, options.findIndex((o) => o.value === value)))
    setOpen(true)
  }

  function choose(option: ComboOption) {
    onSelect(option)
    setOpen(false)
    setQuery('')
  }

  function close() {
    if (allowCustom && open && trimmed && trimmed !== value) {
      onSelect({ value: trimmed, label: trimmed, key: '__custom__' })
    }
    setOpen(false)
    setQuery('')
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.nativeEvent.isComposing || e.keyCode === 229) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      if (!open) return openList()
      setActive((i) => Math.min(items.length - 1, i + 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((i) => Math.max(0, i - 1))
    } else if (e.key === 'Enter' && open) {
      e.preventDefault()
      const option = items[active]
      if (option) choose(option)
    } else if (e.key === 'Escape' && open) {
      e.preventDefault()
      e.stopPropagation()
      setOpen(false)
      setQuery('')
    }
  }

  const activeId = open && items[active] ? `${listId}-${active}` : undefined

  return (
    <div className="relative">
      <input
        ref={inputRef}
        id={id}
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={activeId}
        autoComplete="off"
        required={required}
        maxLength={maxLength}
        placeholder={open ? 'Ketik untuk mencari…' : placeholder}
        value={open ? query : value}
        onFocus={openList}
        onClick={() => !open && openList()}
        onBlur={close}
        onChange={(e) => {
          setQuery(e.target.value)
          setActive(0)
          if (!open) setOpen(true)
        }}
        onKeyDown={onKeyDown}
        className="h-8 w-full rounded-lg border border-input bg-transparent py-1 pr-8 pl-2.5 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40"
      />
      <ChevronsUpDown
        className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden="true"
      />
      {open && (
        <ul
          id={listId}
          role="listbox"
          className="absolute top-full right-0 left-0 z-50 mt-1 max-h-60 overflow-y-auto rounded-lg border bg-popover p-1 text-popover-foreground shadow-lg"
        >
          {items.length === 0 ? (
            <li className="px-2.5 py-2 text-sm text-muted-foreground">{emptyText}</li>
          ) : (
            items.map((option, index) => {
              const custom = option.key === '__custom__'
              const selected = !custom && option.value === value
              return (
                <li
                  key={option.key ?? `${option.value}-${option.hint ?? ''}-${index}`}
                  id={`${listId}-${index}`}
                  role="option"
                  aria-selected={selected}
                  onMouseDown={(e) => {
                    e.preventDefault()
                    choose(option)
                  }}
                  onMouseEnter={() => setActive(index)}
                  className={cn(
                    'flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-sm',
                    index === active && 'bg-muted',
                    custom && 'border-t',
                  )}
                >
                  {custom ? (
                    <PencilLine className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                  ) : (
                    <Check className={cn('size-4 shrink-0', selected ? 'text-primary' : 'invisible')} aria-hidden="true" />
                  )}
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate">{custom ? `Gunakan “${option.label}”` : option.label}</span>
                    {option.hint && <span className="truncate text-xs text-muted-foreground">{option.hint}</span>}
                  </span>
                </li>
              )
            })
          )}
        </ul>
      )}
    </div>
  )
}
