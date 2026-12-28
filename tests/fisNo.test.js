import test from 'node:test';
import assert from 'node:assert/strict';
import { fisNoUret, fisNoGecerli } from '../src/fisNo.js';

test('fisNoUret yerel tarihe göre YYMMDD ve geçerli kod üretir', () => {
  const tarih1 = new Date(2026, 11, 28, 23, 45, 0);
  const no1 = fisNoUret(tarih1, () => 0);
  assert.equal(no1, 'NCD-261228-2222');
  assert.equal(fisNoGecerli(no1), true);

  const tarih2 = new Date(2026, 0, 5, 0, 15, 0);
  const no2 = fisNoUret(tarih2, () => 0.999999);
  assert.equal(no2, 'NCD-260105-ZZZZ');
  assert.equal(fisNoGecerli(no2), true);

  const no3 = fisNoUret(tarih1, () => 0.5, 'ABC');
  assert.ok(no3.startsWith('ABC-261228-'));
  assert.equal(fisNoGecerli(no3), true);
});

test('fisNoUret karışan karakterleri (0, 1, I, L, O) hiç üretmez', () => {
  const tarih = new Date(2026, 5, 15);
  for (let i = 0; i < 200; i += 1) {
    const no = fisNoUret(tarih);
    assert.equal(fisNoGecerli(no), true);
    const son = no.split('-')[2];
    assert.equal(/[01ILO]/.test(son), false);
  }
});

test('fisNoGecerli geçerli ve geçersiz fiş numaralarını ayırt eder', () => {
  assert.equal(fisNoGecerli('NCD-261228-K7QF'), true);
  assert.equal(fisNoGecerli('AB-000101-2345'), true);
  assert.equal(fisNoGecerli('ABCDE-991231-ZZZZ'), true);

  assert.equal(fisNoGecerli('NCD-261228-0ABC'), false);
  assert.equal(fisNoGecerli('NCD-261228-1ABC'), false);
  assert.equal(fisNoGecerli('NCD-261228-IABC'), false);
  assert.equal(fisNoGecerli('NCD-261228-LABC'), false);
  assert.equal(fisNoGecerli('NCD-261228-OABC'), false);
  assert.equal(fisNoGecerli('ncd-261228-K7QF'), false);
  assert.equal(fisNoGecerli('A-261228-K7QF'), false);
  assert.equal(fisNoGecerli('ABCDEF-261228-K7QF'), false);
  assert.equal(fisNoGecerli('NCD-26122-K7QF'), false);
  assert.equal(fisNoGecerli('NCD-261228-K7Q'), false);
  assert.equal(fisNoGecerli(''), false);
  assert.equal(fisNoGecerli(null), false);
  assert.equal(fisNoGecerli(undefined), false);
});
