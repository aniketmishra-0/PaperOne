import { createContext, useContext, type ReactNode, type ComponentProps } from 'react'
import { Check, ChevronRight, FileText, LoaderCircle } from 'lucide-react'
import { type Data, type Api } from './api'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
export { Button, Input, Textarea, Switch, Label }
export type Page =
  | 'overview'
  | 'cohorts'
  | 'website'
  | 'create'
  | 'bulk'
  | 'jobs'
  | 'library'
  | 'layout'
  | 'materials'
  | 'students'
  | 'passes'
  | 'doubts'
  | 'rules'
  | 'reports'
  | 'exams'
type Studio = {
  data: Data
  api: Api
  patch: (data: Partial<Data>) => void
  go: (page: Page, filter?: number, query?: string) => void
  activeCohort: string
  setCohort: (examId: string) => void
  notify: (m: string) => void
  confirm: (title: string, detail: string, action: string) => Promise<boolean>
  run: (fn: () => Promise<void>) => Promise<void>
  busy: boolean
}
export const Context = createContext<Studio | null>(null)
export const useStudio = () => useContext(Context)!
export function Modal({
  title,
  description,
  close,
  children,
  footer,
}: {
  title: string
  description: string
  close: () => void
  children?: ReactNode
  footer?: ReactNode
}) {
  return (
    <Dialog open onOpenChange={(open) => !open && close()}>
      <DialogContent className="max-w-[min(93vw,510px)] rounded-3xl sm:rounded-3xl max-h-[90dvh] overflow-auto">
        <DialogTitle className="pr-6">{title}</DialogTitle>
        <DialogDescription>{description}</DialogDescription>
        {children}
        <DialogFooter className="gap-2">{footer}</DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Label className="grid gap-2 min-w-0 leading-normal flex-1">
      {label}
      {children}
    </Label>
  )
}
export function TextField({
  label,
  value,
  change,
  ...props
}: { label: string; value: string | number; change: (s: string) => void } & ComponentProps<'input'>) {
  return (
    <Field label={label}>
      <Input value={value} onChange={(e) => change(e.target.value)} {...props} />
    </Field>
  )
}
export function Pick({
  label,
  options,
  value,
  change,
  ...props
}: {
  label: string
  options: Record<string, string>
  value: string
  change: (s: string) => void
} & ComponentProps<'select'>) {
  return (
    <Field label={label}>
      <select value={value} onChange={(e) => change(e.target.value)} {...props}>
        {Object.entries(options).map(([id, name]) => (
          <option key={id} value={id}>
            {name}
          </option>
        ))}
      </select>
    </Field>
  )
}
export function Toggle({
  label,
  checked,
  change,
  sub,
}: {
  label: string
  checked: boolean
  change: (b: boolean) => void
  sub?: string
}) {
  return (
    <div className="flex gap-4 justify-between items-center">
      <div>
        <strong className="font-semibold">{label}</strong>
        {sub && <p className="text-xs mt-1">{sub}</p>}
      </div>
      <Switch checked={checked} aria-label={label} onCheckedChange={change} />
    </div>
  )
}
export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="py-9 text-center grid gap-3 place-items-center">
      <div className="well p-3">
        <FileText size={22} />
      </div>
      <h3>{title}</h3>
      {children}
    </div>
  )
}
export function Spinner() {
  return <LoaderCircle className="animate-spin" size={18} />
}
export function Brand() {
  return (
    <div className="rowline !gap-2 text-[17px] font-bold tracking-[-.04em] whitespace-nowrap shrink-0">
      <img width="30" height="30" src="/paperone.png" alt="" className="rounded-[9px] shrink-0" />
      <span>PaperAdmin</span>
    </div>
  )
}
export function Artwork() {
  return (
    <div className="sheet-art" aria-hidden>
      <div>
        <div className="pair">
          <img width="28" src="/paperone.png" className="rounded-lg" alt="" />
          <div className="font-bold tracking-widest text-[10px]">PAPER 01</div>
        </div>
        <div className="border-b border-black/15 my-4" />
        {[1, 2, 3].map((n) => (
          <div key={n} className="mb-5">
            <div className="rowline">
              <b className="text-[11px]">0{n}</b>
              <div className="bg-black/25 rounded-full h-1.5 w-3/4" />
            </div>
            <div className="flex gap-2 mt-2 ml-6">
              {['A', 'B', 'C', 'D'].map((a, i) => (
                <span
                  key={i}
                  className={
                    'size-5 rounded-full font-semibold text-[10px] grid place-items-center ' +
                    (i === n ? 'bg-black text-white' : 'border border-black/20')
                  }
                >
                  {n === i ? <Check size={12} /> : a}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
export function LinkRow({
  title,
  icon,
  page,
  sub,
}: {
  title: string
  icon: ReactNode
  page: Page
  sub?: string
}) {
  const { go } = useStudio()
  return (
    <button
      className="rowline text-left w-full rounded-xl p-2.5 hover:bg-muted"
      onClick={() => go(page)}
    >
      <span className="well p-2.5">{icon}</span>
      <span className="flex-1 font-medium">
        {title}
        {sub && <span className="block text-xs text-muted-foreground mt-1">{sub}</span>}
      </span>
      <ChevronRight size={16} />
    </button>
  )
}
export function Rail({
  items,
  active,
  select,
}: {
  items: string[]
  active: number
  select: (i: number) => void
}) {
  return (
    <div className="rail">
      {items.map((name, i) => (
        <button key={name} onClick={() => select(i)} aria-pressed={i === active}>
          {name}
        </button>
      ))}
    </div>
  )
}
export function Stepper({
  items,
  active,
  select,
}: {
  items: string[]
  active: number
  select: (i: number) => void
}) {
  return (
    <nav className="stepper overflow-x-auto pb-0.5" aria-label="Test creation steps">
      {items.map((label, i) => {
        const done = i < active
        const current = i === active
        return (
          <div key={label} className={'flex items-center gap-2 sm:gap-3 ' + (i < items.length - 1 ? 'flex-1' : '')}>
            <button
              type="button"
              className="stepper-step"
              aria-current={current ? 'step' : undefined}
              data-done={done ? 'true' : undefined}
              onClick={() => select(i)}
            >
              <span className="stepper-num">{done ? <Check size={14} /> : i + 1}</span>
              <span>{label}</span>
            </button>
            {i < items.length - 1 && <span className="stepper-line" data-done={done ? 'true' : undefined} />}
          </div>
        )
      })}
    </nav>
  )
}
