import test from 'node:test';
import assert from 'node:assert/strict';
import { birKez } from '../src/tembel.js';

test('birKez eşzamanlı ve ardışık çağrılarda tek kez yükler', async () => {
  let sayac = 0;
  const kur = birKez(async () => (sayac += 1));
  assert.deepEqual(await Promise.all([kur(), kur()]), [1, 1]);
  assert.equal(await kur(), 1);
});

test('birKez hatadan sonra yeniden dener', async () => {
  let sayac = 0;
  const kur = birKez(() => {
    sayac += 1;
    if (sayac === 1) throw new Error('ağ');
    return 'tamam';
  });
  await assert.rejects(kur(), /ağ/);
  assert.equal(await kur(), 'tamam');
});
