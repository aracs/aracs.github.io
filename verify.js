// ARACS-2027 v1. All proof hashes use SHA-256. Indexing starts at 0.
const quicknetKey =
  '83cf0f2896adee7eb8b5f01fcad3912212c437e0073e911fb90022d3e760183c8c4b450b6a0a6c3ac6a5776a2d1064510d1fec758c921cc22b0e17e63aaf4bcb5ed66304de9cf809bd274ca73bab4af5a6e9c76a4bc09e76eae8991ef5ece45a';
async function hash(bytes) {
  if (typeof bytes === 'string') bytes = new TextEncoder().encode(bytes);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), (x) => x.toString(16).padStart(2, '0')).join('');
}
async function verifyProof(p, commitment) {
  function ensure(ok) {
    if (!ok) throw Error('Proof mismatch');
  }
  ensure(p.contest === 'ARACS-2027' && p.algorithm === 'v1' && p.source === 'drand-quicknet');
  ensure(Array.isArray(p.ids) && p.ids.length === p.count && p.count > 0);
  ensure(
    p.ids.every(
      (id, i) =>
        typeof id === 'string' && /^ARACS-2027-[A-F0-9]{10}$/.test(id) && (!i || p.ids[i - 1] < id),
    ),
  );
  ensure((await hash(p.ids.join('\n'))) === p.list_hash);
  ensure(Number.isSafeInteger(p.round) && p.round > 0 && /^[0-9a-f]{96}$/.test(p.signature));
  const at = 1692803367 + 3 * (p.round - 1);
  ensure(
    Number.isSafeInteger(p.locked_at) &&
      Number.isSafeInteger(p.drawn_at) &&
      p.locked_at + 600 <= at &&
      at <= p.drawn_at,
  );
  if (commitment) {
    ensure(
      commitment.list_hash === p.list_hash &&
        commitment.round === p.round &&
        Math.floor(Date.parse(commitment.locked_at) / 1000) === p.locked_at,
    );
    if (commitment.proof) ensure(commitment.proof.result_hash === p.result_hash);
  }
  const round = new DataView(new ArrayBuffer(8));
  round.setBigUint64(0, BigInt(p.round));
  ensure(verifySignature(p.signature, await hash(round), quicknetKey));
  ensure(
    (await hash(Uint8Array.from(p.signature.match(/../g), (x) => parseInt(x, 16)))) === p.randomness,
  );
  const seed = 'ARACS-2027|v1|' + p.list_hash + '|' + p.round + '|' + p.randomness + '|';
  let x,
    counter = 0;
  do {
    x = parseInt((await hash(seed + counter++)).slice(0, 8), 16);
  } while (x >= Math.floor(2 ** 32 / p.count) * p.count);
  ensure(x % p.count === p.index && p.ids[p.index] === p.winner);
  ensure((await hash(seed + [p.index, p.winner, p.locked_at, p.drawn_at].join('|'))) === p.result_hash);
  return true;
}
