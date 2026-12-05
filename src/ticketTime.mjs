export function formatTicketTime(input) {
  const digits = input.replace(/\D/g, "").slice(0, 4);
  return digits.length > 2 ? `${digits.slice(0, 2)}:${digits.slice(2)}` : digits;
}

export function isTicketTimeValid(time) {
  return time === "" || /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time);
}
