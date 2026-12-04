export function seatBadgeLabel(value) {
  const label = String(value ?? '');
  return label.replace(/^([BC])(\d)$/i, (_, lab, number) => `${lab.toUpperCase()}0${number}`);
}
