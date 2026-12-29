import { formatScanMoment, scannerLabel } from '../utils/scanInfo';

export default function ScanTrace({ invite, t, locale, compact = false }) {
  if (!invite?.presenceAt && !invite?.exitAt) return null;

  const showEntry = Boolean(invite.presenceAt);
  const showExit = Boolean(invite.exitAt);
  const textClass = compact ? 'text-xs text-gray-500' : 'text-sm text-slate-600';

  return (
    <div className={compact ? 'mt-2 space-y-1' : 'mt-3 space-y-1'}>
      {showEntry && (
        <>
          <p className={textClass}>{t('guest.scannedAt', { time: formatScanMoment(invite.presenceAt, locale) })}</p>
          {invite.presenceByName && (
            <p className={textClass}>
              {t('guest.scannedBy', { name: scannerLabel(invite.presenceByName, invite.presenceByRole, t) })}
            </p>
          )}
        </>
      )}
      {showExit && (
        <>
          <p className={textClass}>{t('guest.exitedAt', { time: formatScanMoment(invite.exitAt, locale) })}</p>
          {invite.exitByName && (
            <p className={textClass}>
              {t('guest.exitedBy', { name: scannerLabel(invite.exitByName, invite.exitByRole, t) })}
            </p>
          )}
        </>
      )}
    </div>
  );
}
