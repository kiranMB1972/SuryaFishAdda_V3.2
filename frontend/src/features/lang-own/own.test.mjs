import test from 'node:test';
import assert from 'node:assert/strict';
import { t, LANGS } from '../../lib/i18n.js';

test('owner bug Dec 11: Konkani chosen said "Kannada selected" - now it names Konkani (and Tulu names Tulu, Sanskrit names Sanskrit)', () => {
  assert.ok(t('kok', 'langSwitched').indexOf('ಕೊಂಕಣಿ') === 0);
  assert.ok(t('tcy', 'langSwitched').indexOf('ತುಳು') === 0);
  assert.ok(t('sa', 'langSwitched').indexOf('संस्कृतम्') === 0);
  assert.ok(t('kok', 'langSwitched').indexOf('ಕನ್ನಡ') < 0 && t('tcy', 'langSwitched').indexOf('ಕನ್ನಡ') < 0);
});
test('every language names ITSELF in its "selected" message', () => {
  LANGS.forEach((l) => assert.ok(t(l.code, 'langSwitched').indexOf(l.label) >= 0, l.code + ': ' + t(l.code, 'langSwitched')));
  assert.equal(t('en', 'langSwitched'), 'English selected.');
});
test('the borrowed words still work for the sharing languages (only the own-name words differ)', () => {
  assert.equal(t('kok', 'placeOrder'), t('kn', 'placeOrder'));
  assert.equal(t('sa', 'placeOrder'), t('hi', 'placeOrder'));
});
test('V3.0 words exist in every language', () => {
  ['recTabVoice', 'recTickSystem', 'recMuted', 'radioMute', 'radioUnmute', 'radioMove', 'radioDock', 'radioDev', 'radioAll', 'radioWorld', 'radioStation', 'voiceMuted']
    .forEach((k) => LANGS.forEach((l) => assert.notEqual(t(l.code, k), k, l.code + ' ' + k)));
});
