import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { PROFILE_ICONS, normalizeProfileIcon } from '../functions/profile-icons.mjs';
const require = createRequire(import.meta.url);
const { icons } = require('lucide');
test('profile catalog defaults legacy initials to clipboard and retains other choices', () => {
  assert.equal(normalizeProfileIcon('initials'), 'clipboard');
  assert.equal(normalizeProfileIcon(undefined), 'clipboard');
  assert.equal(normalizeProfileIcon('coffee'), 'coffee');
  assert.ok(!Object.hasOwn(PROFILE_ICONS, 'initials'));
  for (const item of Object.values(PROFILE_ICONS)) {
    const key = item.icon.split('-').map(part => part[0].toUpperCase() + part.slice(1)).join('');
    assert.ok(icons[key], `Missing Lucide icon: ${key}`);
  }
});
