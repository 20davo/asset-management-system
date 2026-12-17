import { useLanguage } from '../../context/LanguageContext'
import { WARNING_FILTERS, type WarningFilter } from '../../utils/checkoutDeadlines'

const icons = {
  all: 'M12 3 2 8l10 5 10-5zM2 12l10 5 10-5M2 16l10 5 10-5',
  none: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM8 12l3 3 5-6',
  dueSoon: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 7v5l3 2',
  overdue: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 7.5v5M12 16v.2',
}

interface WarningFilterSelectProps {
  id: string
  onChange: (value: WarningFilter) => void
  value: WarningFilter
}

export function WarningFilterSelect({ id, onChange, value }: WarningFilterSelectProps) {
  const { t } = useLanguage()
  const labels = {
    all: t.common.allShort,
    none: t.common.warningNoneShort,
    dueSoon: t.common.warningDueSoon,
    overdue: t.common.warningOverdue,
  }

  return (
    <fieldset id={id} className="warning-filter">
      <legend>{t.common.warningFilterLabel}</legend>
      <div className="warning-choices">
        {WARNING_FILTERS.map((key) => (
          <label key={key}>
            <input
              type="radio"
              name={id}
              value={key}
              checked={value === key}
              className="visually-hidden"
              onChange={() => onChange(key)}
            />
            <span>
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d={icons[key]} />
              </svg>
              {labels[key]}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
