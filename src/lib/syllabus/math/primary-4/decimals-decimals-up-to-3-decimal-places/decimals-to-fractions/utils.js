import {
  ALL_MODEL_OPTIONS,
  getRandomInt,
  getGCF,
  fmtDec,
  simplifyFrac,
  formatMixed,
  makeDecimalAddEq,
  makeDecimalSubEq,
  makeDecimalMulEq,
  buildFourUniqueOptions,
  buildDecimalPromptPayload
} from '../decimal-place-values/utils.js';

export {
  ALL_MODEL_OPTIONS,
  getRandomInt,
  getGCF,
  fmtDec,
  simplifyFrac,
  formatMixed,
  makeDecimalAddEq,
  makeDecimalSubEq,
  makeDecimalMulEq,
  buildFourUniqueOptions
};

export const buildDecToFracPromptPayload = (params) => {
  const payload = buildDecimalPromptPayload(params);
  payload.aiPrompt = payload.aiPrompt.replace('for Decimal Place Values.', 'for Decimals to Fractions.');
  return payload;
};

export const makeSimplifyPairAccepted = (unsimpNum, unsimpDen, divisor, simpNum, simpDen) => [
  `${unsimpNum} / ${divisor} = ${simpNum}, ${unsimpDen} / ${divisor} = ${simpDen}`,
  `${unsimpNum}/${divisor}=${simpNum}, ${unsimpDen}/${divisor}=${simpDen}`,
  `${unsimpNum}/${unsimpDen} = ${simpNum}/${simpDen}`,
  `${unsimpNum}/${unsimpDen}=${simpNum}/${simpDen}`,
  `${simpNum}/${simpDen}`
];
