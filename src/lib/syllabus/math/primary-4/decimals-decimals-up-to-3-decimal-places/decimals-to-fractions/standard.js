import { getRandomNames, getPackingAndShoppingItems, getRandomLocations } from '../../../../../utils/variable-bank.js';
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
  buildDecToFracPromptPayload,
  makeSimplifyPairAccepted
} from './utils.js';

export const standardLogic = (
  activeVariant,
  difficulty,
  type,
  isMCQ,
  isShort,
  isStructure,
  zodType,
  zodDiff,
  level,
  topic,
  getFormatInstructions
) => {
  const variant = !activeVariant || activeVariant === 'standard_default'
    ? 'standard_measurement_to_fraction'
    : activeVariant;

  const names = getRandomNames(1);
  const items = getPackingAndShoppingItems(1);
  const item = items[0].item;
  const setting = getRandomLocations(1)[0];

  let askText = '';
  let answer = '';
  let acceptedAnswers = [];
  let mcqData = null;
  let solutionSteps = '';
  let hint = '';
  let visualEngineObj = { componentToRender: 'NONE', componentData: { hideVisual: true } };
  let inputRequirementObj = null;

  if (variant === 'standard_measurement_to_fraction') {
    const unit = ['m', 'kg', 'L'][getRandomInt(0, 2)];
    const startDec = Number((getRandomInt(2, 4) + [15, 35, 65, 85][getRandomInt(0, 3)] / 100).toFixed(2));
    const cutDec = Number(([0.4, 0.6, 0.8][getRandomInt(0, 2)]).toFixed(1));
    const remDec = Number((startDec - cutDec).toFixed(2));
    const remWhole = Math.floor(remDec);
    const remHundredths = Math.round((remDec - remWhole) * 100);
    const remMixed = formatMixed(remWhole, remHundredths, 100);

    if (isStructure) {
      answer = remMixed;
      acceptedAnswers = [remMixed, `${remMixed} ${unit}`];
      askText = `STORY: Character: ${names[0]}, Setting: ${setting}, Context item: ${item}. Measurement: ${startDec} ${unit}, removed ${cutDec} ${unit}. Invent a creative story where ${names[0]} starts with ${startDec} ${unit}, removes ${cutDec} ${unit}, and expresses the remaining amount as a mixed number in simplest form. CRITICAL: You MUST end questionText with this exact final question sentence: "Express the remaining amount as a mixed number in its simplest form."`;
      solutionSteps = `Step 1: Remaining = ${startDec} - ${cutDec} = ${remDec} ${unit}.\\nStep 2: ${remDec} = ${remMixed} ${unit}.`;
      hint = `Subtract ${cutDec} from ${startDec} first, then convert the decimal part over 100 and simplify.`;

      const steps = [
        { label: 'Write the equation to find the remaining amount as a decimal:', expectedAnswer: `${startDec} - ${cutDec} = ${remDec}`, acceptedAnswers: makeDecimalSubEq(startDec, cutDec, remDec) },
        { label: 'Express the remaining decimal as a mixed number in simplest form:', expectedAnswer: remMixed, acceptedAnswers: acceptedAnswers }
      ];
      inputRequirementObj = {
        inputType: 'INTERACTIVE_BAR_BUILDER',
        barBuilderConfig: {
          problemType: 'PART_WHOLE_DECIMAL_TO_FRACTION',
          correctModelType: 'PART_WHOLE',
          modelOptions: ALL_MODEL_OPTIONS,
          parts: [
            { name: 'Removed', value: String(cutDec), displayValue: String(cutDec) },
            { name: 'Remaining', value: '?', displayValue: '?' }
          ],
          whole: { label: `Total (${unit})`, value: String(startDec), displayValue: String(startDec), isTarget: false },
          target: { type: 'PART', label: 'Remaining' },
          steps
        },
        steps
      };
    } else {
      const mWhole = getRandomInt(1, 3);
      const mFrac = [125, 375, 450, 750][getRandomInt(0, 3)];
      const mDecStr = fmtDec(mWhole + mFrac / 1000, 3);
      const mMixed = formatMixed(mWhole, mFrac, 1000);
      answer = mMixed;
      acceptedAnswers = [mMixed, `${mMixed} ${unit}`];
      askText = `Express ${mDecStr} ${unit} as a mixed number in its simplest form.`;
      solutionSteps = `Step 1: ${mDecStr} = ${mWhole} ${mFrac}/1000.\\nStep 2: Simplify: ${mMixed} ${unit}.`;
      hint = `Keep the whole number ${mWhole} and simplify the fractional part.`;
      if (isMCQ) {
        mcqData = buildFourUniqueOptions(mMixed, [
          { value: `${mWhole} ${mFrac}/1000`, defect: 'NOT_SIMPLIFIED' },
          { value: `${mWhole} ${mFrac / 10}/100`, defect: 'DECIMAL_PLACE_SHIFT' },
          { value: `${formatMixed(0, mFrac, 1000)}`, defect: 'DROPPED_WHOLE_NUMBER' }
        ]);
      }
    }
  } else if (variant === 'standard_sum_diff_as_fraction') {
    const isAdd = getRandomInt(0, 1) === 0;
    let a, b, resVal;
    if (isAdd) {
      a = [0.85, 0.75, 0.65, 1.35][getRandomInt(0, 3)];
      b = [0.4, 0.5, 0.6][getRandomInt(0, 2)];
      resVal = Number((a + b).toFixed(2));
    } else {
      a = [1.5, 1.75, 2.25][getRandomInt(0, 2)];
      b = [0.375, 0.625, 0.125][getRandomInt(0, 2)];
      resVal = Number((a - b).toFixed(3));
    }
    const resStr = String(resVal);
    const w = Math.floor(resVal);
    const decTh = Math.round((resVal - w) * 1000);
    const den = decTh % 10 === 0 ? 100 : 1000;
    const unsimpNum = den === 100 ? decTh / 10 : decTh;
    const simp = simplifyFrac(unsimpNum, den);
    const mixedAns = formatMixed(w, unsimpNum, den);
    const simpFracOnly = `${simp.num}/${simp.den}`;

    answer = mixedAns;
    acceptedAnswers = [mixedAns];

    if (isStructure) {
      askText = `STORY: Character: ${names[0]}, Setting: ${setting}, Context item: ${item}. Operation: ${a} ${isAdd ? '+' : '-'} ${b}. Invent a creative story where ${names[0]} ${isAdd ? 'combines' : 'finds the difference between'} ${a} and ${b}, then expresses the result as a mixed number in simplest form. CRITICAL: You MUST end questionText with this exact final question sentence: "Express the result as a mixed number in its simplest form."`;
      solutionSteps = `Step 1: ${a} ${isAdd ? '+' : '-'} ${b} = ${resStr}.\\nStep 2: ${unsimpNum}/${den} = ${simpFracOnly}.\\nStep 3: Mixed number = ${mixedAns}.`;
      hint = `Compute the decimal result first, then convert its decimal part into a fraction in simplest form.`;

      inputRequirementObj = {
        inputType: 'MULTI_STEP_INPUT',
        steps: [
          { label: 'Write the equation to find the decimal result:', expectedAnswer: `${a} ${isAdd ? '+' : '-'} ${b} = ${resStr}`, acceptedAnswers: isAdd ? makeDecimalAddEq(a, b, resStr) : makeDecimalSubEq(a, b, resStr) },
          { label: `Write the decimal part as a fraction over ${den} and simplify:`, expectedAnswer: `${unsimpNum}/${den} = ${simpFracOnly}`, acceptedAnswers: [`${unsimpNum}/${den} = ${simpFracOnly}`, `${unsimpNum}/${den}=${simpFracOnly}`, simpFracOnly] },
          { label: 'Final Answer (Mixed number in simplest form):', expectedAnswer: mixedAns, acceptedAnswers: [mixedAns] }
        ]
      };
    } else {
      askText = `Calculate ${a} ${isAdd ? '+' : '-'} ${b} and express your answer as a mixed number in its simplest form.`;
      solutionSteps = `Step 1: ${a} ${isAdd ? '+' : '-'} ${b} = ${resStr}.\\nStep 2: ${resStr} = ${mixedAns}.`;
      hint = `Solve the decimal ${isAdd ? 'addition' : 'subtraction'} first, then simplify the fractional part.`;
      if (isMCQ) {
        mcqData = buildFourUniqueOptions(mixedAns, [
          { value: `${w} ${unsimpNum}/${den}`, defect: 'NOT_SIMPLIFIED' },
          { value: `${w} ${simp.num}/${simp.den * 2}`, defect: 'SIMPLIFICATION_ERROR' },
          { value: resStr, defect: 'LEFT_AS_DECIMAL' }
        ]);
      }
    }
  } else if (variant === 'standard_matching_equivalent_fraction') {
    const pools = [
      { decStr: '0.64', num: 64, den: 100, targetNum: 16, targetDen: 25, div: 4 },
      { decStr: '0.36', num: 36, den: 100, targetNum: 18, targetDen: 50, div: 2 },
      { decStr: '0.84', num: 84, den: 100, targetNum: 21, targetDen: 25, div: 4 },
      { decStr: '0.125', num: 125, den: 1000, targetNum: 5, targetDen: 40, div: 25 },
      { decStr: '0.24', num: 24, den: 100, targetNum: 12, targetDen: 50, div: 2 }
    ];
    const picked = pools[getRandomInt(0, pools.length - 1)];
    const targetFrac = `${picked.targetNum}/${picked.targetDen}`;
    const needed = picked.targetDen - picked.targetNum;

    if (isStructure) {
      answer = String(needed);
      acceptedAnswers = [answer];
      askText = `STORY: Character: ${names[0]}, Setting: ${setting}, Context item: ${item}. Value: ${picked.decStr}, target denominator ${picked.targetDen}. Invent a creative story where ${names[0]} expresses ${picked.decStr} with a denominator of ${picked.targetDen}, then finds how many more 1/${picked.targetDen}s are needed to make 1 whole. CRITICAL: You MUST end questionText with this exact final question sentence: "How many more 1/${picked.targetDen}s are needed to make 1 whole?"`;
      solutionSteps = `Step 1: ${picked.decStr} = ${picked.num}/${picked.den}.\\nStep 2: Divide top and bottom by ${picked.div}: ${picked.targetNum}/${picked.targetDen}.\\nStep 3: Needed to make 1 whole: ${picked.targetDen} - ${picked.targetNum} = ${needed}.`;
      hint = `Convert ${picked.decStr} to ${picked.targetDen}ths first, then subtract from ${picked.targetDen}/${picked.targetDen}.`;

      inputRequirementObj = {
        inputType: 'MULTI_STEP_INPUT',
        steps: [
          { label: `Express the decimal as a fraction over ${picked.den}:`, expectedAnswer: `${picked.num}/${picked.den}`, acceptedAnswers: [`${picked.num}/${picked.den}`] },
          { label: `Write the equation to convert it to a denominator of ${picked.targetDen}:`, expectedAnswer: `${picked.num} / ${picked.div} = ${picked.targetNum}, ${picked.den} / ${picked.div} = ${picked.targetDen}`, acceptedAnswers: makeSimplifyPairAccepted(picked.num, picked.den, picked.div, picked.targetNum, picked.targetDen) },
          { label: `Write the equation to find how many more 1/${picked.targetDen}s are needed to make 1 whole:`, expectedAnswer: `${picked.targetDen} - ${picked.targetNum} = ${needed}`, acceptedAnswers: makeDecimalSubEq(picked.targetDen, picked.targetNum, needed) }
        ]
      };
    } else {
      answer = targetFrac;
      acceptedAnswers = [targetFrac];
      askText = `Express ${picked.decStr} as an equivalent fraction with a denominator of ${picked.targetDen}.`;
      solutionSteps = `Step 1: ${picked.decStr} = ${picked.num}/${picked.den}.\\nStep 2: Divide numerator and denominator by ${picked.div}: ${targetFrac}.`;
      hint = `Divide ${picked.den} by ${picked.targetDen} to find what to divide ${picked.num} by.`;
      visualEngineObj = {
        componentToRender: 'DECIMAL_TO_FRACTION_BRIDGE',
        componentData: {
          wholePart: 0,
          decimalStr: picked.decStr,
          unsimplifiedNum: picked.num,
          unsimplifiedDen: picked.den,
          simplifiedNum: picked.targetNum,
          simplifiedDen: picked.targetDen,
          divisor: picked.div,
          hiddenStages: ['simplifiedNum']
        }
      };
      if (isMCQ) {
        mcqData = buildFourUniqueOptions(targetFrac, [
          { value: `${picked.targetNum + 2}/${picked.targetDen}`, defect: 'CARELESS_CALCULATION' },
          { value: `${needed}/${picked.targetDen}`, defect: 'FOUND_COMPLEMENT_INSTEAD' },
          { value: `${picked.targetNum}/${picked.den}`, defect: 'FORGOT_TO_DIVIDE_DENOMINATOR' }
        ]);
      }
    }
  } else if (variant === 'standard_fraction_of_whole') {
    const startWhole = [1, 2][getRandomInt(0, 1)];
    const usedDec = [0.375, 0.625, 0.125, 0.45, 0.65][getRandomInt(0, 4)];
    const unit = ['kg', 'L', 'm'][getRandomInt(0, 2)];
    const remDec = Number((startWhole - usedDec).toFixed(3));
    const remWhole = Math.floor(remDec);
    const remTh = Math.round((remDec - remWhole) * 1000);
    const den = remTh % 10 === 0 ? 100 : 1000;
    const unsimpNum = den === 100 ? remTh / 10 : remTh;
    const remMixed = formatMixed(remWhole, unsimpNum, den);
    const simpFrac = simplifyFrac(unsimpNum, den);
    const simpFracStr = `${simpFrac.num}/${simpFrac.den}`;

    answer = remMixed;
    acceptedAnswers = [remMixed, `${remMixed} ${unit}`];

    if (isStructure) {
      askText = `STORY: Character: ${names[0]}, Setting: ${setting}, Context item: ${item}. Container holds ${startWhole} ${unit}, used ${usedDec} ${unit}. Invent a creative story where ${names[0]} uses ${usedDec} ${unit} from ${startWhole} ${unit} and wants the remaining amount as a ${remWhole === 0 ? 'fraction' : 'mixed number'} in simplest form. CRITICAL: You MUST end questionText with this exact final question sentence: "Express the remaining amount as a ${remWhole === 0 ? 'fraction' : 'mixed number'} in its simplest form."`;
      solutionSteps = `Step 1: Remaining = ${startWhole} - ${usedDec} = ${remDec} ${unit}.\\nStep 2: ${remDec} = ${remMixed} ${unit}.`;
      hint = `Subtract ${usedDec} from ${startWhole}, then convert the decimal part into simplest form.`;

      const steps = [
        { label: 'Write the equation to find the remaining amount as a decimal:', expectedAnswer: `${startWhole} - ${usedDec} = ${remDec}`, acceptedAnswers: makeDecimalSubEq(startWhole, usedDec, remDec) },
        { label: `Express the decimal part over ${den} and simplify:`, expectedAnswer: `${unsimpNum}/${den} = ${simpFracStr}`, acceptedAnswers: [`${unsimpNum}/${den} = ${simpFracStr}`, `${unsimpNum}/${den}=${simpFracStr}`, remMixed] }
      ];
      inputRequirementObj = {
        inputType: 'INTERACTIVE_BAR_BUILDER',
        barBuilderConfig: {
          problemType: 'PART_WHOLE_REMAINING_FRACTION',
          correctModelType: 'PART_WHOLE',
          modelOptions: ALL_MODEL_OPTIONS,
          parts: [
            { name: 'Used', value: String(usedDec), displayValue: String(usedDec) },
            { name: 'Remaining', value: '?', displayValue: '?' }
          ],
          whole: { label: `Total (${unit})`, value: String(startWhole), displayValue: String(startWhole), isTarget: false },
          target: { type: 'PART', label: 'Remaining' },
          steps
        },
        steps
      };
    } else {
      askText = `From ${startWhole}, subtract ${usedDec} and express the result as a ${remWhole === 0 ? 'fraction' : 'mixed number'} in its simplest form.`;
      solutionSteps = `Step 1: ${startWhole} - ${usedDec} = ${remDec}.\\nStep 2: ${remDec} = ${remMixed}.`;
      hint = `Subtract first, then convert the decimal to simplest fraction form.`;
      if (isMCQ) {
        mcqData = buildFourUniqueOptions(remMixed, [
          { value: `${remWhole > 0 ? `${remWhole} ` : ''}${unsimpNum}/${den}`, defect: 'NOT_SIMPLIFIED' },
          { value: formatMixed(0, Math.round(usedDec * 1000), 1000), defect: 'GAVE_USED_INSTEAD_OF_REMAINING' },
          { value: String(remDec), defect: 'LEFT_AS_DECIMAL' }
        ]);
      }
    }
  } else {
    // standard_improper_fraction_from_mixed
    const whole = getRandomInt(1, 5);
    const partPools = [
      { dec: '0.4', num: 2, den: 5, unsimpNum: 4, unsimpDen: 10 },
      { dec: '0.6', num: 3, den: 5, unsimpNum: 6, unsimpDen: 10 },
      { dec: '0.25', num: 1, den: 4, unsimpNum: 25, unsimpDen: 100 },
      { dec: '0.75', num: 3, den: 4, unsimpNum: 75, unsimpDen: 100 },
      { dec: '0.125', num: 1, den: 8, unsimpNum: 125, unsimpDen: 1000 },
      { dec: '0.375', num: 3, den: 8, unsimpNum: 375, unsimpDen: 1000 }
    ];
    const picked = partPools[getRandomInt(0, partPools.length - 1)];
    const decStr = `${whole}.${picked.dec.split('.')[1]}`;
    const mixedStr = `${whole} ${picked.num}/${picked.den}`;
    const impNum = whole * picked.den + picked.num;
    const impStr = `${impNum}/${picked.den}`;
    const wholeScaled = whole * picked.den;

    answer = impStr;
    acceptedAnswers = [impStr];

    if (isStructure) {
      askText = `STORY: Character: ${names[0]}, Setting: ${setting}, Context item: ${item}. Value: ${decStr}. Invent a creative story where ${names[0]} needs to express ${decStr} as an improper fraction in simplest form. CRITICAL: You MUST end questionText with this exact final question sentence: "Express ${decStr} as an improper fraction in its simplest form."`;
      solutionSteps = `Step 1: ${decStr} = ${mixedStr}.\\nStep 2: ${whole} wholes = ${whole} x ${picked.den} = ${wholeScaled} parts.\\nStep 3: Total numerator = ${wholeScaled} + ${picked.num} = ${impNum}, giving ${impStr}.`;
      hint = `Convert ${decStr} to a mixed number in simplest form first, then convert to an improper fraction.`;

      inputRequirementObj = {
        inputType: 'MULTI_STEP_INPUT',
        steps: [
          { label: 'Express the decimal as a mixed number in simplest form:', expectedAnswer: mixedStr, acceptedAnswers: [mixedStr] },
          { label: 'Write the equation to find how many fractional parts are in the whole number:', expectedAnswer: `${whole} * ${picked.den} = ${wholeScaled}`, acceptedAnswers: makeDecimalMulEq(whole, picked.den, wholeScaled) },
          { label: 'Write the equation to find the improper numerator:', expectedAnswer: `${wholeScaled} + ${picked.num} = ${impNum}`, acceptedAnswers: makeDecimalAddEq(wholeScaled, picked.num, impNum) },
          { label: 'Final Answer (Improper fraction):', expectedAnswer: impStr, acceptedAnswers: [impStr] }
        ]
      };
    } else {
      askText = `Express ${decStr} as an improper fraction in its simplest form.`;
      solutionSteps = `Step 1: ${decStr} = ${mixedStr}.\\nStep 2: (${whole} x ${picked.den}) + ${picked.num} = ${impNum}, so ${impStr}.`;
      hint = `Convert ${decStr} to a mixed number in simplest form, then multiply the whole by the denominator and add the numerator.`;
      visualEngineObj = {
        componentToRender: 'DECIMAL_TO_FRACTION_BRIDGE',
        componentData: {
          wholePart: whole,
          decimalStr: decStr,
          unsimplifiedNum: picked.unsimpNum,
          unsimplifiedDen: picked.unsimpDen,
          simplifiedNum: picked.num,
          simplifiedDen: picked.den,
          divisor: getGCF(picked.unsimpNum, picked.unsimpDen),
          hiddenStages: ['simplified']
        }
      };
      if (isMCQ) {
        mcqData = buildFourUniqueOptions(impStr, [
          { value: mixedStr, defect: 'LEFT_AS_MIXED_NUMBER' },
          { value: `${whole + picked.num}/${picked.den}`, defect: 'ADDED_WHOLE_TO_NUMERATOR' },
          { value: `${impNum + 1}/${picked.den}`, defect: 'CARELESS_CALCULATION' }
        ]);
      }
    }
  }

  return buildDecToFracPromptPayload({
    difficulty,
    isMCQ,
    isShort,
    isStructure,
    getFormatInstructions,
    askText,
    answer,
    acceptedAnswers,
    mcqData,
    solutionSteps,
    hint,
    visualEngineObj,
    inputRequirementObj,
    variantKey: variant
  });
};
