// lib/wallet-lock.js — mutex antrean untuk operasi wallet read-modify-write.
// Penulisan database/wallet.json dijalankan bergantian supaya pesan paralel
// tidak saling menimpa saldo.
//
// Semantik timeout: timeout hanya membatalkan PEMANGGIL yang menunggu, bukan
// task yang sudah jalan. Lock tetap dipegang sampai task selesai (atau throw),
// jadi dua task tidak pernah overlap walau pemanggil pertama sudah timeout.
// (Versi lama memakai Promise.race atas task itu sendiri: setelah timeout,
// lock lepas padahal task lama masih jalan dan lanjut mutasi — race saldo.)

const DEFAULT_TIMEOUT_MS = 5000;

let tail = Promise.resolve();

function withWalletLock(scope, fn) {
  const label = typeof scope === 'string' && scope ? scope : 'wallet';
  const task = typeof scope === 'function' ? scope : fn;
  if (typeof task !== 'function') return Promise.reject(new TypeError('withWalletLock butuh fungsi'));

  // Task berikutnya menunggu task ini SELESAI PENUH, apa pun hasil/timeout-nya.
  const run = tail.then(() => task());
  tail = run.catch(() => {});

  // Timeout untuk pemanggil: bila antrean+eksekusi terlalu lama, pemanggil
  // ditolak, tapi `run` tetap berjalan sampai selesai demi mutex yang benar.
  let timer = null;
  const guard = new Promise((_, reject) => {
    timer = setTimeout(
      () => reject(new Error(`wallet-lock timeout (${label})`)),
      DEFAULT_TIMEOUT_MS
    );
  });
  return Promise.race([run, guard]).finally(() => clearTimeout(timer));
}

module.exports = { withWalletLock, DEFAULT_TIMEOUT_MS };
