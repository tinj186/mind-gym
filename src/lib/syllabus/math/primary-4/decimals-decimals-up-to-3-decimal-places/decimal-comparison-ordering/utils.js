import {
  ALL_MODEL_OPTIONS,
  getRandomInt,
  fmtDec,
  makeDecimalAddEq,
  makeDecimalSubEq,
  buildFourUniqueOptions,
  buildDecimalPromptPayload
} from '../decimal-place-values/utils.js';

export {
  ALL_MODEL_OPTIONS,
  getRandomInt,
  fmtDec,
  makeDecimalAddEq,
  makeDecimalSubEq,
  buildFourUniqueOptions
};

export const buildComparisonPromptPayload = (params) => {
  const payload = buildDecimalPromptPayload(params);
  payload.aiPrompt = payload.aiPrompt.replace('for Decimal Place Values.', 'for Decimal Comparison and Ordering.');
  return payload;
};

export const listVariants = (arr) => {
  const withSpaces = arr.join(', ');
  const noSpaces = arr.join(',');
  return [withSpaces, noSpaces];
};
