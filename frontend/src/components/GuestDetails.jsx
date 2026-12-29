import { formatTitreLabel, getInvitePersonCount } from '../utils/invitePeople';
import { formatScanMoment, inviteCreatedAt, scannerLabel } from '../utils/scanInfo';

function DetailItem({ label, value }) {
  return (
    <div className="rounded-xl bg-slate-50 px-3 py-2">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{label}</p>
      <p className="mt-0.5 break-words text-sm font-medium text-slate-800">{value}</p>
    </div>
  );
}

function HistoryItem({ title, person, tone }) {
  const tones = {
    created: 'bg-sky-500',
    updated: 'bg-amber-500',
    present: 'bg-emerald-500',
    exit: 'bg-rose-500',
  };

  return (
    <li className="relative pl-5">
      <span className={`absolute left-0 top-1.5 h-2.5 w-2.5 rounded-full ${tones[tone]}`} />
      <p className="text-sm font-medium text-slate-800">{title}</p>
      {person && <p className="text-xs text-slate-500">{person}</p>}
    </li>
  );
}

export default function GuestDetails({ invite, t, locale }) {
  const createdAt = inviteCreatedAt(invite);
  const phone = invite.telephone ? `+237 ${invite.telephone}` : t('guest.notSpecified');

  return (
    <div className="rounded-2xl border border-rose-100 bg-slate-50/40 p-3 sm:p-4">
      <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-400">{t('guest.details')}</p>

      <div className="grid gap-3 lg:grid-cols-[1.4fr_1fr]">
        <div className="grid grid-cols-2 gap-2">
          <div className="col-span-2 sm:col-span-1">
            <DetailItem label={t('guest.titleLabel')} value={formatTitreLabel(invite.titre) || t('guest.notSpecified')} />
          </div>
          <DetailItem label={t('guest.people')} value={String(getInvitePersonCount(invite))} />
          <DetailItem label="ID" value={invite.inviteId || t('guest.notSpecified')} />
          <DetailItem label={t('guest.tableLabel')} value={invite.nomTable || t('guest.tablePending')} />
          <DetailItem label={t('guest.phoneLabel')} value={phone} />
          <div className="col-span-2 sm:col-span-1">
            <DetailItem
              label={t('guest.ticketLabel')}
              value={invite.billetEnvoye ? t('guest.ticketSent') : t('guest.ticketNotSent')}
            />
          </div>
          <div className="col-span-2">
            <DetailItem label={t('guest.emailLabel')} value={invite.email || t('guest.notSpecified')} />
          </div>
        </div>

        <div className="rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-400">{t('guest.history')}</p>
          <ol className="space-y-3 border-l border-slate-200 pl-3">
            <HistoryItem
              tone="created"
              title={createdAt ? t('guest.createdAt', { time: formatScanMoment(createdAt, locale) }) : t('guest.notSpecified')}
              person={
                invite.createdByName
                  ? t('guest.createdBy', { name: scannerLabel(invite.createdByName, invite.createdByRole, t) })
                  : t('guest.createdUnknown')
              }
            />
            {invite.updatedAt && (
              <HistoryItem
                tone="updated"
                title={t('guest.updatedAt', { time: formatScanMoment(invite.updatedAt, locale) })}
                person={
                  invite.updatedByName
                    ? t('guest.updatedBy', { name: scannerLabel(invite.updatedByName, invite.updatedByRole, t) })
                    : null
                }
              />
            )}
            {invite.presenceAt && (
              <HistoryItem
                tone="present"
                title={t('guest.scannedAt', { time: formatScanMoment(invite.presenceAt, locale) })}
                person={
                  invite.presenceByName
                    ? t('guest.scannedBy', { name: scannerLabel(invite.presenceByName, invite.presenceByRole, t) })
                    : null
                }
              />
            )}
            {invite.exitAt && (
              <HistoryItem
                tone="exit"
                title={t('guest.exitedAt', { time: formatScanMoment(invite.exitAt, locale) })}
                person={
                  invite.exitByName
                    ? t('guest.exitedBy', { name: scannerLabel(invite.exitByName, invite.exitByRole, t) })
                    : null
                }
              />
            )}
          </ol>
        </div>
      </div>
    </div>
  );
}
