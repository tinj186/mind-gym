import {
  ALL_MODEL_OPTIONS,
  getRandomInt,
  getGCF,
  buildFourUniqueOptions,
  buildPromptPayload
} from '../../whole-numbers-factors-and-multiples/common-factors/utils.js';

export { ALL_MODEL_OPTIONS, getRandomInt, getGCF, buildFourUniqueOptions };

export const fmtDec = (val, maxPlaces = 3) => {
  const num = Number(Number(val).toFixed(maxPlaces));
  return String(num);
};

export const fmtFixedDec = (val, places = 3) => Number(val).toFixed(places);

export const simplifyFrac = (num, den) => {
  if (num === 0) return { num: 0, den: 1 };
  const g = getGCF(Math.abs(num), Math.abs(den));
  return { num: num / g, den: den / g };
};

export const formatMixed = (whole, num, den) => {
  if (num === 0) return String(whole);
  const s = simplifyFrac(num, den);
  if (whole === 0) return `${s.num}/${s.den}`;
  return `${whole} ${s.num}/${s.den}`;
};

export const splitDecimalParts = (ones, tenths, hundredths, thousandths) => {
  const value = Number((ones + tenths * 0.1 + hundredths * 0.01 + thousandths * 0.001).toFixed(3));
  const fixedStr = `${ones}.${tenths}${hundredths}${thousandths}`;
  return { ones, tenths, hundredths, thousandths, value, fixedStr };
};

export const makeDecimalEq = (lhs, rhs) => {
  const cleanLhs = String(lhs).replace(/\s+/g, '');
  return [
    `${lhs} = ${rhs}`,
    `${cleanLhs}=${rhs}`,
    String(rhs)
  ];
};

export const makeDecimalAddEq = (a, b, res) => [
  `${a} + ${b} = ${res}`,
  `${a}+${b}=${res}`,
  `${b} + ${a} = ${res}`,
  `${b}+${a}=${res}`,
  String(res)
];

export const makeDecimalSubEq = (a, b, res) => [
  `${a} - ${b} = ${res}`,
  `${a}-${b}=${res}`,
  String(res)
];

export const makeDecimalMulEq = (a, b, res) => [
  `${a} * ${b} = ${res}`,
  `${a}*${b}=${res}`,
  `${a} x ${b} = ${res}`,
  `${a}x${b}=${res}`,
  `${b} * ${a} = ${res}`,
  `${b}*${a}=${res}`,
  `${b} x ${a} = ${res}`,
  `${b}x${a}=${res}`,
  String(res)
];

export const buildDecimalPromptPayload = (params) => {
  const payload = buildPromptPayload(params);
  payload.aiPrompt = payload.aiPrompt
    .replace('for Common Factors.', 'for Decimal Place Values.')
    .replace(
      'Rewrite the STORY template into a natural Singaporean Primary 4 math word problem. Preserve ALL exact numbers and entities. NEVER add extra unrequested questions. Keep the final question sentence as instructed. DO NOT include the word "STORY:" in questionText.',
      'Use the abstract STORY brief below to INVENT a creative, original Singaporean Primary 4 math word problem from scratch (do NOT copy the brief verbatim; vary the real-world activity, phrasing, and narrative). You MUST strictly:\n   a) Preserve ALL exact mathematical values and operations.\n   b) NEVER add extra unrequested questions.\n   c) Keep the final question asking for the exact same target.\n   d) NEVER include "STORY:" or any instructional prefix in questionText.'
    );
  return payload;
};
