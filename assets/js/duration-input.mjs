export function durationSeconds(hoursValue, minutesValue, secondsValue = 0) {
  const hours = Number(hoursValue || 0), minutes = Number(minutesValue || 0), seconds = Number(secondsValue || 0);
  if (![hours, minutes, seconds].every(Number.isSafeInteger) || hours < 0 || minutes < 0 || seconds < 0 || seconds > 59) {
    throw new Error("Enter nonnegative whole hours and minutes, with seconds between 0 and 59.");
  }
  const total = hours * 3600 + minutes * 60 + seconds;
  if (!Number.isSafeInteger(total) || total <= 0 || total > 86_400) throw new Error("Enter a duration between one second and 24 hours.");
  return total;
}
