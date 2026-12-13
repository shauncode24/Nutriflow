// Calendar dates where the person is. toISOString() would give yesterday before 5:30 am in India.
const pad = (n) => String(n).padStart(2, "0");

export const localDate = (date = new Date()) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

export const parseDate = (value) => {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
};

export const addDays = (value, days) => {
  const date = parseDate(value);
  date.setDate(date.getDate() + days);
  return localDate(date);
};

export const shortDate = (date) => date.toLocaleDateString(undefined, { day: "numeric", month: "short" });
