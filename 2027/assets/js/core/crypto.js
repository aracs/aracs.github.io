import { ALGORITHM_VERSION, DEFAULT_DRAND_CONFIG, PARTICIPATION_PREFIX } from '../config.js';

const encoder = new TextEncoder();
const MAX_UINT64 = 1n << 64n;
export const GENESIS_AUDIT_HASH = '0'.repeat(64);

function bytesToHex(bytes) {
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, '0')).join('');
}

function hexToBytes(hex) {
  const clean = String(hex).replace(/^0x/i, '');
  if (clean.length % 2) throw new Error('INVALID_HEX');
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  return out;
}

export async function sha256Hex(input) {
  const data = typeof input === 'string' ? encoder.encode(input) : input;
  const digest = await crypto.subtle.digest('SHA-256', data);
  return bytesToHex(digest);
}

export function compareCanonicalIds(a, b) {
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}

export async function buildCanonicalEligibleList(rawIds) {
  const trimmed = (rawIds || []).map((id) => String(id).trim()).filter(Boolean);
  const unique = new Set(trimmed);
  if (unique.size !== trimmed.length) throw new Error('DUPLICATE_PARTICIPATION_ID_IN_ELIGIBLE_LIST');
  const ids = Array.from(unique).sort(compareCanonicalIds);
  const canonicalJson = JSON.stringify(ids);
  return { ids, count: ids.length, canonicalJson, sha256: await sha256Hex(canonicalJson) };
}

export function generateParticipationId(prefix = PARTICIPATION_PREFIX, length = 6) {
  const alphabet = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
  const bytes = new Uint8Array(length * 2);
  crypto.getRandomValues(bytes);
  let code = '';
  let cursor = 0;
  const maxByte = Math.floor(256 / alphabet.length) * alphabet.length;
  while (code.length < length) {
    if (cursor >= bytes.length) { crypto.getRandomValues(bytes); cursor = 0; }
    const b = bytes[cursor++];
    if (b < maxByte) code += alphabet[b % alphabet.length];
  }
  return `${prefix}-${code}`;
}

export function estimateDrandRound(targetUnixSeconds, cfg = DEFAULT_DRAND_CONFIG) {
  if (targetUnixSeconds <= cfg.genesisTime) return 1;
  return Math.ceil((targetUnixSeconds - cfg.genesisTime) / cfg.periodSeconds) + 1;
}

export function drandRoundToUnixSeconds(round, cfg = DEFAULT_DRAND_CONFIG) {
  return cfg.genesisTime + (round - 1) * cfg.periodSeconds;
}

export async function buildDrandUnchainedMessage(round) {
  const buf = new Uint8Array(8);
  let r = BigInt(round);
  for (let i = 7; i >= 0; i--) {
    buf[i] = Number(r & 0xffn);
    r >>= 8n;
  }
  return hexToBytes(await sha256Hex(buf));
}

let nobleCurvePromise;
async function loadBls() {
  if (!nobleCurvePromise) {
    nobleCurvePromise = import('https://cdn.jsdelivr.net/npm/@noble/curves@1.9.7/bls12-381.js')
      .catch(() => import('https://esm.sh/@noble/curves@1.9.7/bls12-381'));
  }
  return nobleCurvePromise;
}

export async function verifyDrandBeaconSignature(beacon, publicKeyHex, schemeId = DEFAULT_DRAND_CONFIG.schemeId) {
  try {
    if (!Number.isInteger(beacon.round) || beacon.round < 1) return { valid: false, reason: 'INVALID_ROUND' };
    if (!/^[0-9a-f]{64}$/i.test(beacon.randomness)) return { valid: false, reason: 'INVALID_RANDOMNESS_FORMAT' };
    if (!/^[0-9a-f]+$/i.test(beacon.signature)) return { valid: false, reason: 'INVALID_SIGNATURE_FORMAT' };

    const sigBytes = hexToBytes(beacon.signature);
    const computed = await sha256Hex(sigBytes);
    if (computed.toLowerCase() !== beacon.randomness.toLowerCase()) {
      return { valid: false, reason: 'RANDOMNESS_SIGNATURE_MISMATCH' };
    }
    if (schemeId !== 'bls-unchained-g1-rfc9380') return { valid: false, reason: 'UNSUPPORTED_SCHEME_ID' };

    const { bls12_381 } = await loadBls();
    const msg = await buildDrandUnchainedMessage(beacon.round);
    const pkBytes = hexToBytes(publicKeyHex);
    const isValid = bls12_381.verifyShortSignature(sigBytes, msg, pkBytes);
    return isValid ? { valid: true } : { valid: false, reason: 'BLS_SIGNATURE_INVALID' };
  } catch (err) {
    return { valid: false, reason: err?.message === 'VERIFICATION_EXCEPTION' ? 'VERIFICATION_EXCEPTION' : 'VERIFICATION_EXCEPTION' };
  }
}

export async function fetchDrandBeacon(round, cfg = DEFAULT_DRAND_CONFIG) {
  const res = await fetch(`${cfg.relayUrl}/${cfg.chainHash}/public/${round}`);
  if (!res.ok) throw new Error('RANDOMNESS_NOT_READY');
  const json = await res.json();
  return {
    round: json.round,
    randomness: json.randomness,
    signature: json.signature,
    source: 'DRAND_LIVE',
    fetchedAt: new Date().toISOString(),
  };
}

export async function calculateDeterministicWinner(input) {
  const algorithmVersion = input.algorithmVersion || ALGORITHM_VERSION;
  const canonicalList = await buildCanonicalEligibleList(input.eligibleIds);
  if (canonicalList.count === 0) throw new Error('NO_ELIGIBLE_ENTRIES');
  if (canonicalList.sha256.toLowerCase() !== String(input.listHash).toLowerCase()) {
    throw new Error('LIST_HASH_MISMATCH');
  }
  const N = BigInt(canonicalList.count);
  const threshold = (MAX_UINT64 / N) * N;
  const normalizedRandomness = String(input.beaconRandomness).trim().toLowerCase();
  const normalizedHash = canonicalList.sha256.toLowerCase();

  for (let counter = 0; counter < 10000; counter++) {
    const canonicalInput = [
      'ARACS-FAIRDRAW',
      algorithmVersion,
      input.competitionId,
      normalizedHash,
      normalizedRandomness,
      String(counter),
    ].join('|');
    const digestHex = await sha256Hex(canonicalInput);
    const digestBytes = hexToBytes(digestHex);
    let sample = 0n;
    for (let i = 0; i < 8; i++) sample = (sample << 8n) | BigInt(digestBytes[i]);
    if (sample < threshold) {
      const winningIndex = Number(sample % N);
      return {
        winnerParticipationId: canonicalList.ids[winningIndex],
        winningIndex,
        eligibleCount: canonicalList.count,
        selectionDigest: digestHex,
        rejectionCounter: counter,
        canonicalInput,
        listHash: canonicalList.sha256,
      };
    }
  }
  throw new Error('REJECTION_SAMPLING_LIMIT_EXCEEDED');
}

export async function verifyDrawProof(proof) {
  const checks = {
    listIntegrity: { passed: false, status: 'FAILED', detailKey: 'verification.checks.listIntegrity.failed' },
    publicCommitment: { passed: false, status: 'FAILED', detailKey: 'verification.checks.publicCommitment.failed' },
    randomnessAuthenticity: { passed: false, status: 'FAILED', detailKey: 'verification.checks.randomnessAuthenticity.failed' },
    winnerCalculation: { passed: false, status: 'FAILED', detailKey: 'verification.checks.winnerCalculation.failed' },
    resultConsistency: { passed: false, status: 'FAILED', detailKey: 'verification.checks.resultConsistency.failed' },
  };
  let computedListHash, computedWinnerId, computedWinningIndex, computedDigest, computedCounter;

  try {
    const rebuilt = await buildCanonicalEligibleList(proof.eligibleList.ids);
    computedListHash = rebuilt.sha256;
    const matches =
      rebuilt.sha256.toLowerCase() === String(proof.eligibleList.sha256).toLowerCase() &&
      rebuilt.canonicalJson === proof.eligibleList.canonicalJson &&
      rebuilt.count === proof.eligibleList.count;
    checks.listIntegrity = matches
      ? { passed: true, status: 'VERIFIED', expected: proof.eligibleList.sha256, actual: rebuilt.sha256, detailKey: 'verification.checks.listIntegrity.verified' }
      : { passed: false, status: 'FAILED', expected: proof.eligibleList.sha256, actual: rebuilt.sha256, detailKey: 'verification.checks.listIntegrity.mismatch' };
  } catch {
    checks.listIntegrity = { passed: false, status: 'FAILED', detailKey: 'verification.checks.listIntegrity.invalidList' };
  }

  const commitTime = Date.parse(proof.commitment.committedAt);
  const expectedRoundTime = Date.parse(proof.commitment.expectedRoundTime);
  const commitHashMatches = String(proof.commitment.listHash).toLowerCase() === String(proof.eligibleList.sha256).toLowerCase();
  const roundMatches = proof.commitment.beaconRound === proof.beacon.round;
  const committedBeforeRound = !Number.isNaN(commitTime) && !Number.isNaN(expectedRoundTime) && commitTime <= expectedRoundTime;
  const hasWitness = Boolean(proof.commitment.independentWitnessReceipt);

  if (commitHashMatches && roundMatches && committedBeforeRound) {
    checks.publicCommitment = hasWitness
      ? { passed: true, status: 'VERIFIED', expected: proof.commitment.listHash, actual: proof.eligibleList.sha256, detailKey: 'verification.checks.publicCommitment.verified' }
      : { passed: false, status: 'MISSING_EVIDENCE', expected: proof.commitment.listHash, actual: proof.eligibleList.sha256, detailKey: 'verification.checks.publicCommitment.missingWitness' };
  } else {
    checks.publicCommitment = { passed: false, status: 'FAILED', expected: proof.commitment.listHash, actual: proof.eligibleList.sha256, detailKey: 'verification.checks.publicCommitment.mismatch' };
  }

  if (proof.mode === 'DEMO' || proof.beacon.source === 'DEMO_TEST_BEACON') {
    checks.randomnessAuthenticity = /^[0-9a-f]{64}$/i.test(proof.beacon.randomness)
      ? { passed: false, status: 'DEMO_ONLY', actual: proof.beacon.randomness, detailKey: 'verification.checks.randomnessAuthenticity.demoOnly' }
      : { passed: false, status: 'FAILED', detailKey: 'verification.checks.randomnessAuthenticity.failed' };
  } else {
    const sig = await verifyDrandBeaconSignature(
      { round: proof.beacon.round, randomness: proof.beacon.randomness, signature: proof.beacon.signature },
      proof.commitment.beaconPublicKey,
      proof.commitment.beaconSchemeId
    );
    checks.randomnessAuthenticity = sig.valid
      ? { passed: true, status: 'VERIFIED', actual: `${proof.beacon.signature.slice(0, 24)}...`, detailKey: 'verification.checks.randomnessAuthenticity.verified' }
      : { passed: false, status: 'FAILED', detailKey: 'verification.checks.randomnessAuthenticity.invalidSignature' };
  }

  if (computedListHash) {
    try {
      const calc = await calculateDeterministicWinner({
        competitionId: proof.competitionId,
        algorithmVersion: proof.algorithmVersion,
        listHash: computedListHash,
        beaconRandomness: proof.beacon.randomness,
        eligibleIds: proof.eligibleList.ids,
      });
      computedWinnerId = calc.winnerParticipationId;
      computedWinningIndex = calc.winningIndex;
      computedDigest = calc.selectionDigest;
      computedCounter = calc.rejectionCounter;
      const matches =
        calc.winnerParticipationId === proof.result.winnerParticipationId &&
        calc.winningIndex === proof.result.winningIndex &&
        calc.selectionDigest === proof.result.selectionDigest &&
        calc.rejectionCounter === proof.result.rejectionCounter;
      checks.winnerCalculation = matches
        ? { passed: true, status: 'VERIFIED', expected: proof.result.winnerParticipationId, actual: calc.winnerParticipationId, detailKey: 'verification.checks.winnerCalculation.verified' }
        : { passed: false, status: 'FAILED', expected: proof.result.winnerParticipationId, actual: calc.winnerParticipationId, detailKey: 'verification.checks.winnerCalculation.mismatch' };
    } catch {
      checks.winnerCalculation = { passed: false, status: 'FAILED', detailKey: 'verification.checks.winnerCalculation.failed' };
    }
  }

  const consistent =
    checks.listIntegrity.passed &&
    checks.winnerCalculation.passed &&
    proof.result.eligibleCount === proof.eligibleList.count &&
    proof.commitment.algorithmVersion === proof.algorithmVersion &&
    proof.eligibleList.ids[proof.result.winningIndex] === proof.result.winnerParticipationId;
  checks.resultConsistency = consistent
    ? { passed: true, status: 'VERIFIED', detailKey: 'verification.checks.resultConsistency.verified' }
    : { passed: false, status: 'FAILED', detailKey: 'verification.checks.resultConsistency.failed' };

  const overallValid = Object.values(checks).every((c) => c.passed);
  return { overallValid, mode: proof.mode, verifiedAt: new Date().toISOString(), checks, computedWinnerId, computedWinningIndex, computedListHash, computedDigest, computedCounter };
}

export async function computeAuditEntryHash(entry) {
  const canonical = [
    entry.previousHash,
    String(entry.sequenceNumber),
    entry.eventType,
    entry.actorId ?? 'SYSTEM',
    entry.competitionId ?? 'GLOBAL',
    entry.entityType,
    entry.entityId ?? 'NONE',
    entry.timestampIso,
    entry.metadataJson,
  ].join('|');
  return sha256Hex(canonical);
}

export async function verifyAuditChain(entries) {
  let expectedPrev = GENESIS_AUDIT_HASH;
  for (const entry of entries) {
    if (entry.previousHash !== expectedPrev) return { valid: false, brokenAtSequence: entry.sequenceNumber };
    const computed = await computeAuditEntryHash(entry);
    if (computed !== entry.entryHash) return { valid: false, brokenAtSequence: entry.sequenceNumber };
    expectedPrev = entry.entryHash;
  }
  return { valid: true };
}
