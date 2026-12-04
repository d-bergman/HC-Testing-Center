export const DEFAULT_PROFILE_ICON = 'clipboard';
export const PROFILE_ICONS = {
  clipboard: { label: 'Test Clipboard', icon: 'clipboard-check' },
  checklist: { label: 'Exam Checklist', icon: 'clipboard-list' },
  calculator: { label: 'Calculator', icon: 'calculator' },
  graduation: { label: 'Graduation Cap', icon: 'graduation-cap' },
  timer: { label: 'Test Timer', icon: 'timer' },
  alarm: { label: 'Alarm Clock', icon: 'alarm-clock' },
  workstation: { label: 'Testing Workstation', icon: 'monitor' },
  notebook: { label: 'Exam Notes', icon: 'notebook-pen' },
  study: { label: 'Study Guide', icon: 'book-open-check' },
  pencil: { label: 'Pencil and Ruler', icon: 'pencil-ruler' },
  security: { label: 'Test Security', icon: 'shield-check' },
  team: { label: 'Testing Team', icon: 'users-round' },
  snowflake: { label: 'Snowflake', icon: 'snowflake' },
  book: { label: 'Book', icon: 'book-open' },
  coffee: { label: 'Coffee', icon: 'coffee' },
  star: { label: 'Star', icon: 'star' },
  flower: { label: 'Flower', icon: 'flower-2' },
  cat: { label: 'Cat Face', icon: 'cat' }
};
export function normalizeProfileIcon(value) {
  return Object.hasOwn(PROFILE_ICONS, value) ? value : DEFAULT_PROFILE_ICON;
}
