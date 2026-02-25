'use client'

import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

// ---------------------------------------------------------------------------
// Reusable Onboarding Helper Components
// ---------------------------------------------------------------------------

/** Reusable checkbox group for multi-select fields. */
export function CheckboxGroup({
  options,
  selected,
  onChange,
}: {
  options: { key: string; label: string }[]
  selected: string[]
  onChange: (selected: string[]) => void
}) {
  const toggle = (key: string) => {
    onChange(
      selected.includes(key) ? selected.filter(k => k !== key) : [...selected, key]
    )
  }

  return (
    <div className="grid grid-cols-2 gap-2">
      {options.map(opt => (
        <label
          key={opt.key}
          className="flex items-center gap-2 text-sm text-muted-foreground cursor-pointer hover:text-foreground transition-colors"
        >
          <Checkbox
            checked={selected.includes(opt.key)}
            onCheckedChange={() => toggle(opt.key)}
          />
          {opt.label}
        </label>
      ))}
    </div>
  )
}

/** Toggle field rendered as a Switch with a label. */
export function SwitchField({
  value,
  onChange,
  label,
}: {
  value: boolean
  onChange: (val: boolean) => void
  label: string
}) {
  return (
    <div className="flex items-center justify-between">
      <Label className="text-sm text-muted-foreground">{label}</Label>
      <Switch checked={value} onCheckedChange={onChange} />
    </div>
  )
}

/** Labelled input wrapper that pairs a Label with shadcn Input. */
export function LabelledInput({
  label,
  ...props
}: { label: string } & React.ComponentProps<typeof Input>) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      <Input {...props} />
    </div>
  )
}

/** Labelled textarea wrapper. */
export function LabelledTextarea({
  label,
  ...props
}: { label: string } & React.ComponentProps<typeof Textarea>) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      <Textarea {...props} />
    </div>
  )
}

/** Labelled select wrapper using shadcn Select primitives. */
export function LabelledSelect({
  label,
  options,
  value,
  onValueChange,
  placeholder = 'Select...',
}: {
  label: string
  options: { value: string; label: string }[]
  value: string
  onValueChange: (value: string) => void
  placeholder?: string
}) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      <Select value={value} onValueChange={onValueChange}>
        <SelectTrigger className="w-full">
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {options.map(opt => (
            <SelectItem key={opt.value} value={opt.value}>
              {opt.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

/** Section heading for sub-sections within a step. */
export function SectionHeading({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mt-6">
      {children}
    </h3>
  )
}
