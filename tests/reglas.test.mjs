// Reglas de Firestore contra el emulador (nunca la base real).
// Se lanza con `npm run test:reglas`, que arranca el emulador alrededor.
import { test, before, after, beforeEach } from 'node:test';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, deleteDoc, collection, getDocs, arrayRemove } from 'firebase/firestore';

const ID = '0123456789abcdef0123456789abcdef';
const GRUPO = { m: { maria: { n: 'Maria', c: '#7a1f2b' } }, s: { 'la-espabila': ['maria'] } };
let entorno, db;

before(async () => {
  entorno = await initializeTestEnvironment({
    projectId: 'demo-pasaporte',
    firestore: { rules: readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8') },
  });
  db = entorno.unauthenticatedContext().firestore();
});
after(() => entorno.cleanup());
beforeEach(async () => {
  await entorno.clearFirestore();
  await entorno.withSecurityRulesDisabled(c => setDoc(doc(c.firestore(), 'grupos', ID), GRUPO));
});

test('se puede leer un grupo por su hash', () => assertSucceeds(getDoc(doc(db, 'grupos', ID))));
test('no se puede leer con un id que no es un hash', () => assertFails(getDoc(doc(db, 'grupos', 'crew'))));
test('no se pueden listar los grupos', () => assertFails(getDocs(collection(db, 'grupos'))));
test('no se puede borrar un grupo', () => assertFails(deleteDoc(doc(db, 'grupos', ID))));

test('se puede crear un grupo válido', () =>
  assertSucceeds(setDoc(doc(db, 'grupos', 'f'.repeat(32)), GRUPO)));
test('no se puede crear con campos de más', () =>
  assertFails(setDoc(doc(db, 'grupos', 'f'.repeat(32)), { ...GRUPO, x: 1 })));
test('no se puede crear con un id que no es un hash', () =>
  assertFails(setDoc(doc(db, 'grupos', 'crew'), GRUPO)));
test('no caben más de 50 personas', () => {
  const m = Object.fromEntries(Array.from({ length: 51 }, (_, i) => ['p' + i, { n: 'P' + i, c: '#7a1f2b' }]));
  return assertFails(setDoc(doc(db, 'grupos', 'f'.repeat(32)), { m, s: {} }));
});

test('sellar y quitar el sello se puede', async () => {
  const ref = doc(db, 'grupos', ID);
  await assertSucceeds(setDoc(ref, { m: { lucia: { n: 'Lucia', c: '#1f5c4d' } }, s: { 'casa-baina': ['lucia'] } }, { merge: true }));
  await assertSucceeds(setDoc(ref, { s: { 'la-espabila': arrayRemove('maria') } }, { merge: true }));
});
test('no se puede quitar a una persona del grupo', () =>
  assertFails(setDoc(doc(db, 'grupos', ID), { m: {}, s: {} })));
