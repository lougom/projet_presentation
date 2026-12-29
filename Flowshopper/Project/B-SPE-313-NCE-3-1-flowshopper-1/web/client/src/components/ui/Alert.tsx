// Message d'information, d'avertissement ou d'erreur, annoncé au lecteur d'écran.
import type { ReactNode } from 'react'
import { cx } from '../../lib/cx'
import { BlockIcon, CheckIcon, WarningIcon } from './icons'

type Tone = 'warning' | 'danger' | 'success'

type AlertProps = {
  tone: Tone
  title: string
  children?: ReactNode
  className?: string
}

const tones: Record<Tone, { box: string; icon: ReactNode; role: 'note' | 'alert' | 'status' }> = {
  warning: { box: 'border-moutarde-300 bg-moutarde-50 text-moutarde-900', icon: <WarningIcon size={24} />, role: 'note' },
  danger: { box: 'border-framboise-300 bg-framboise-50 text-framboise-700', icon: <BlockIcon size={24} />, role: 'alert' },
  success: { box: 'border-olive-500/30 bg-white text-olive-500', icon: <CheckIcon size={24} />, role: 'status' },
}

export function Alert({ tone, title, children, className }: AlertProps) {
  const { box, icon, role } = tones[tone]
  return (
    <div role={role} className={cx('flex items-start gap-3 rounded-2xl border px-4 py-3.5', box, className)}>
      <span className="mt-0.5 shrink-0">{icon}</span>
      <p className="m-0">
        <strong>{title}</strong>
        {children && <> {children}</>}
      </p>
    </div>
  )
}
