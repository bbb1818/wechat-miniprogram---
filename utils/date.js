const pad = (value) => String(value).padStart(2, "0");

const formatDateKey = (date) => {
  const safe = date instanceof Date && !Number.isNaN(date.getTime()) ? date : new Date();
  return `${safe.getFullYear()}-${pad(safe.getMonth() + 1)}-${pad(safe.getDate())}`;
};

const parseDateKey = (key) => {
  const match = String(key || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return new Date();
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
};

const startOfWeek = (date) => {
  const safe = new Date(date);
  safe.setHours(0, 0, 0, 0);
  const day = safe.getDay() || 7;
  safe.setDate(safe.getDate() - day + 1);
  return safe;
};

const getWeek = (viewDate = new Date()) => {
  const start = startOfWeek(viewDate);
  const yearStart = new Date(start.getFullYear(), 0, 1);
  const number = Math.ceil((((start - yearStart) / 86400000) + 1) / 7);
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    return {
      dateKey: formatDateKey(date),
      num: date.getDate(),
      name: ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"][index],
      label: `${date.getMonth() + 1}/${date.getDate()}`
    };
  });
  return { number, days };
};

module.exports = {
  formatDateKey,
  parseDateKey,
  getWeek
};
