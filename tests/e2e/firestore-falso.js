// Firestore de mentira para los tests: guarda cada documento en localStorage
// y avisa a las demás pestañas con BroadcastChannel, como haría onSnapshot.
const K = 'firestore-falso:';
const canal = new BroadcastChannel('firestore-falso');
const subs = new Set();
const avisar = ruta => subs.forEach(s => s.ruta === ruta && s.f());
canal.onmessage = e => avisar(e.data);

export const getFirestore = () => ({});
export const doc = (_db, col, id) => ({ ruta: col + '/' + id });
export const arrayUnion = (...v) => ({ op: 'union', v });
export const arrayRemove = (...v) => ({ op: 'remove', v });

function mezclar(a, b) {
  for (const [k, v] of Object.entries(b)) {
    if (v && v.op) {
      const l = Array.isArray(a[k]) ? a[k] : [];
      a[k] = v.op === 'union' ? [...new Set([...l, ...v.v])] : l.filter(x => !v.v.includes(x));
    } else if (v && typeof v === 'object') a[k] = mezclar(a[k] && typeof a[k] === 'object' ? a[k] : {}, v);
    else a[k] = v;
  }
  return a;
}
export async function setDoc(ref, datos) {
  const actual = JSON.parse(localStorage.getItem(K + ref.ruta) || '{}');
  localStorage.setItem(K + ref.ruta, JSON.stringify(mezclar(actual, datos)));
  avisar(ref.ruta); canal.postMessage(ref.ruta);
}
export function onSnapshot(ref, siguiente) {
  const s = { ruta: ref.ruta, f: () => {
    const t = localStorage.getItem(K + ref.ruta);
    siguiente({ data: () => t ? JSON.parse(t) : undefined });
  } };
  subs.add(s); setTimeout(s.f);
  return () => subs.delete(s);
}
