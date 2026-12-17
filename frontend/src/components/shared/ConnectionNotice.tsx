import { FeedbackMessage } from './FeedbackMessage'
import { useSyncExternalStore } from 'react'
import { getConnectionStatus, subscribeToConnectionStatus } from '../../api/connectionStatus'
import { useLanguage } from '../../context/LanguageContext'

export function ConnectionNotice() {
  const { t } = useLanguage()
  const status = useSyncExternalStore(subscribeToConnectionStatus, getConnectionStatus)

  if (status === 'ok') {
    return null
  }

  return (
    <FeedbackMessage
      type={status === 'waking' ? 'info' : 'error'}
      message={status === 'waking' ? t.common.serverWaking : t.common.serverUnreachable}
    />
  )
}
