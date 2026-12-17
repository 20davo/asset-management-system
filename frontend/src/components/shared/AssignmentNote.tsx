import { useLanguage } from '../../context/LanguageContext'

export function AssignmentNote({ text }: { text: string }) {
  const { t } = useLanguage()
  return (
    <dl className="assignment-note">
      <dt>{t.checkouts.note}</dt>
      <dd>{text}</dd>
    </dl>
  )
}
