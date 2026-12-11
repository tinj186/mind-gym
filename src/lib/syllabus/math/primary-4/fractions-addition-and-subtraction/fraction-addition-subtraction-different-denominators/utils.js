import {
  getRandomInt,
  getGCF
} from '../../whole-numbers-factors-and-multiples/common-factors/utils.js';

export const getLCM = (a, b) => (a * b) / getGCF(a, b);

export const simplifyFrac = (num, den) => {
  if (num === 0) return { num: 0, den: 1 };
  const g = getGCF(Math.abs(num), Math.abs(den));
  return { num: num / g, den: den / g };
};

export const formatMixed = (totalNum, den) => {
  if (totalNum === 0) return '0';
  const s = simplifyFrac(totalNum, den);
  const w = Math.floor(s.num / s.den);
  const r = s.num % s.den;
  if (r === 0) return String(w);
  if (w === 0) return `${r}/${s.den}`;
  return `${w} ${r}/${s.den}`;
};

export const formatUnreducedMixed = (totalNum, den) => {
  if (totalNum === 0) return '0';
  const w = Math.floor(totalNum / den);
  const r = totalNum % den;
  if (r === 0) return String(w);
  if (w === 0) return `${r}/${den}`;
  return `${w} ${r}/${den}`;
};

// Pairs of different denominators <= 12 whose LCM <= 12 (ideal for P4 MOE syllabus)
export const P4_DENOM_PAIRS_LCM12 = [
  [2, 4], [2, 6], [2, 8], [2, 10], [2, 12],
  [3, 4], [3, 6], [3, 9], [3, 12],
  [4, 6], [4, 8], [4, 12],
  [5, 10], [6, 12]
];

export const pickDenomPair = (pairs = P4_DENOM_PAIRS_LCM12) => {
  const [a, b] = pairs[getRandomInt(0, pairs.length - 1)];
  return Math.random() > 0.5 ? [a, b] : [b, a];
};

export const pickProperFracForDen = (den, maxNum = den - 1) => {
  const candidates = [];
  for (let n = 1; n <= maxNum; n++) {
    if (getGCF(n, den) === 1) candidates.push(n);
  }
  return candidates.length > 0 ? candidates[getRandomInt(0, candidates.length - 1)] : 1;
};

export const makeFracAddEq = (aStr, bStr, resStr, altResStr = null) => {
  const resList = altResStr ? [resStr, altResStr] : [resStr];
  const out = [];
  for (const r of resList) {
    out.push(`${aStr} + ${bStr} = ${r}`, `${aStr}+${bStr}=${r}`, `${bStr} + ${aStr} = ${r}`, `${bStr}+${aStr}=${r}`);
  }
  return [...new Set(out)];
};

export const makeFracSubEq = (aStr, bStr, resStr, altResStr = null) => {
  const resList = altResStr ? [resStr, altResStr] : [resStr];
  const out = [];
  for (const r of resList) {
    out.push(`${aStr} - ${bStr} = ${r}`, `${aStr}-${bStr}=${r}`);
  }
  return [...new Set(out)];
};
