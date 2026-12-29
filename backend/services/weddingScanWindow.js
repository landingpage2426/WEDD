const SCAN_TIME_ZONE = 'Europe/Paris';

const calendarDate = (date, timeZone) =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);

const addCalendarDays = (ymd, days) => {
  const [year, month, day] = ymd.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
};

// La date de mariage est un jour, pas une heure. Le scan reste ouvert
// le jour de l'événement et le lendemain, jusqu'à la fin de ce jour à Paris.
export const isWeddingScanClosed = (dateMariage, now = new Date()) => {
  if (!dateMariage) return false;

  const wedding = new Date(dateMariage);
  if (Number.isNaN(wedding.getTime())) return false;

  const weddingDay = wedding.toISOString().slice(0, 10);
  const lastScanDay = addCalendarDays(weddingDay, 1);
  const today = calendarDate(now, SCAN_TIME_ZONE);

  return today > lastScanDay;
};

export const getWeddingDateForScanner = async (user, UserModel) => {
  if (user?.createdBy) {
    const owner = await UserModel.findById(user.createdBy).select('dateMariage');
    return owner?.dateMariage || null;
  }

  return user?.dateMariage || null;
};
