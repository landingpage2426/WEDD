export const formatScanMoment = (value, locale = 'fr-FR') => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString(locale, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const inviteCreatedAt = (invite) => {
  if (invite?.createdAt) return invite.createdAt;
  const id = String(invite?._id || '');
  if (!/^[a-f0-9]{24}$/i.test(id)) return null;
  return new Date(parseInt(id.slice(0, 8), 16) * 1000);
};

export const scannerLabel = (name, role, t) => {
  if (!name) return '';
  const roleLabel = role ? t(`role.${role}`) : '';
  return roleLabel && roleLabel !== `role.${role}` ? `${name}, ${roleLabel}` : name;
};
