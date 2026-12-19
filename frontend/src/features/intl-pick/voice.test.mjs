import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.window = { }; globalThis.localStorage = { getItem: () => null, setItem() {} };
const { voiceFits } = await import('../../lib/voice.js');   // moved from intl-links (V2.4)
const v = (name, lang) => ({ name, lang });

test('Spanish is read only by a voice of SPAIN, French only by a voice of FRANCE', () => {
  assert.equal(voiceFits(v('Microsoft Elvira Online (Natural) - Spanish (Spain)', 'es-ES'), 'es'), true);
  assert.equal(voiceFits(v('Dalia', 'es-MX'), 'es'), false); assert.equal(voiceFits(v('Elena', 'es-AR'), 'es'), false); assert.equal(voiceFits(v('Jenny', 'es-US'), 'es'), false);
  assert.equal(voiceFits(v('Denise Online (Natural)', 'fr-FR'), 'fr'), true);
  assert.equal(voiceFits(v('Sylvie', 'fr-CA'), 'fr'), false); assert.equal(voiceFits(v('Charline', 'fr-BE'), 'fr'), false); assert.equal(voiceFits(v('Ariane', 'fr-CH'), 'fr'), false);
});
test('an Indian voice never reads Spanish or French, and a Spain / France voice never reads an Indian language', () => {
  assert.equal(voiceFits(v('Neerja', 'en-IN'), 'es'), false); assert.equal(voiceFits(v('Swara', 'hi-IN'), 'fr'), false);
  assert.equal(voiceFits(v('Elvira', 'es-ES'), 'hi'), false); assert.equal(voiceFits(v('Denise', 'fr-FR'), 'en'), false);
});
test('the Indian rules are unchanged', () => {
  assert.equal(voiceFits(v('Sapna', 'kn-IN'), 'kn'), true); assert.equal(voiceFits(v('Sapna', 'kn-IN'), 'tcy'), true);
  assert.equal(voiceFits(v('Neerja', 'en-IN'), 'en'), true); assert.equal(voiceFits(v('Jenny', 'en-US'), 'en'), false);
  assert.equal(voiceFits(v('Microsoft Sobhana Online (Natural) - Malayalam (India)', 'ml-IN'), 'en'), true);   // V6.1: the host voice reads English by default
});
test('V2.4: Italian only by a voice of ITALY, Portuguese only by a voice of BRAZIL', () => {
  assert.equal(voiceFits(v('Microsoft Elsa Online (Natural) - Italian (Italy)', 'it-IT'), 'it'), true);
  assert.equal(voiceFits(v('Lino', 'it-CH'), 'it'), false);
  assert.equal(voiceFits(v('Microsoft Francisca Online (Natural) - Portuguese (Brazil)', 'pt-BR'), 'pt'), true);
  assert.equal(voiceFits(v('Raquel', 'pt-PT'), 'pt'), false);
  assert.equal(voiceFits(v('Elsa', 'it-IT'), 'kn'), false); assert.equal(voiceFits(v('Neerja', 'en-IN'), 'it'), false);
});
