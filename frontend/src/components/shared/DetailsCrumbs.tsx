import { Link } from 'react-router-dom'
import { useLanguage } from '../../context/LanguageContext'

export function DetailsCrumbs({ name, users = false }: { name: string; users?: boolean }) {
  const { t, path } = useLanguage()
  return (
    <nav className="details-crumbs" aria-label={t.details.breadcrumb}>
      <Link to={path(users ? '/users' : '/')}>{users ? t.nav.users : t.nav.inventory}</Link>
      <span aria-hidden="true">/</span>
      <span aria-current="page">{name}</span>
    </nav>
  )
}
