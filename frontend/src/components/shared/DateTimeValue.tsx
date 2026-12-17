import { useLanguage } from '../../context/LanguageContext'
import { formatDate, formatDateTime, formatTime } from '../../utils/dates'
import { DetailHint } from './DetailHint'
import { assignmentIcons } from './assignmentIcons'

interface DateTimeValueProps {
  value: string
  event?: keyof typeof assignmentIcons
}

export function DateTimeValue({ value, event }: DateTimeValueProps) {
  const { language, t } = useLanguage()

  const date = formatDate(value, language)
  const time = formatTime(value, language)
  if (!time) return <>{date}</>

  const dateTime = formatDateTime(value, language)
  const label = event ? t.checkouts[event] : null
  return (
    <DetailHint
      className="asset-date"
      label={label ? `${label}, ${dateTime}` : dateTime}
      text={
        <>
          {label && <span className="assignment-event">{label} · </span>}
          {time}
        </>
      }
    >
      {event && <span className="assignment-event">{assignmentIcons[event]}</span>}
      <time dateTime={value}>{date}</time>
    </DetailHint>
  )
}
