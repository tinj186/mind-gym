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
  buildDecToFracPromptPayload
} from './utils.js';

export const advancedLogic = (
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
  const variant = !activeVariant || activeVariant === 'advanced_default'
    ? 'advanced_two_changes_remaining'
    : activeVariant;

  const names = getRandomNames(2);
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

  if (variant === 'advanced_two_changes_remaining') {
    const startWhole = [1, 2][getRandomInt(0, 1)];
    const pairPools = [
      { a: 0.2, b: 0.175 },
      { a: 0.15, b: 0.225 },
      { a: 0.3, b: 0.325 },
      { a: 0.25, b: 0.125 }
    ];
    const picked = pairPools[getRandomInt(0, pairPools.length - 1)];
    const totalUsed = Number((picked.a + picked.b).toFixed(3));
    const remDec = Number((startWhole - totalUsed).toFixed(3));
    const w = Math.floor(remDec);
    const remTh = Math.round((remDec - w) * 1000);
    const remMixed = formatMixed(w, remTh, 1000);
    const unit = ['L', 'kg', 'm'][getRandomInt(0, 2)];

    answer = remMixed;
    acceptedAnswers = [remMixed, `${remMixed} ${unit}`];

    if (isStructure) {
      askText = `STORY: Character: ${names[0]}, Setting: ${setting}, Context item: ${item}. Starting amount: ${startWhole} ${unit}; removed ${picked.a} ${unit} and ${picked.b} ${unit}. Invent a creative story where ${names[0]} removes both amounts and expresses the remaining amount as a ${w === 0 ? 'fraction' : 'mixed number'} in simplest form. CRITICAL: You MUST end questionText with this exact final question sentence: "Express the remaining amount as a ${w === 0 ? 'fraction' : 'mixed number'} in its simplest form."`;
      solutionSteps = `Step 1: Total removed = ${picked.a} + ${picked.b} = ${totalUsed} ${unit}.\\nStep 2: Remaining = ${startWhole} - ${totalUsed} = ${remDec} ${unit}.\\nStep 3: Simplest form = ${remMixed}.`;
      hint = `Add the two removed amounts first, subtract from ${startWhole}, then convert to simplest fraction form.`;

      const steps = [
        { label: 'Write the equation to find the total decimal amount removed:', expectedAnswer: `${picked.a} + ${picked.b} = ${totalUsed}`, acceptedAnswers: makeDecimalAddEq(picked.a, picked.b, totalUsed) },
        { label: 'Write the equation to find the remaining amount as a decimal:', expectedAnswer: `${startWhole} - ${totalUsed} = ${remDec}`, acceptedAnswers: makeDecimalSubEq(startWhole, totalUsed, remDec) },
        { label: `Express the remaining amount as a ${w === 0 ? 'fraction' : 'mixed number'} in simplest form:`, expectedAnswer: remMixed, acceptedAnswers: acceptedAnswers }
      ];
      inputRequirementObj = {
        inputType: 'INTERACTIVE_BAR_BUILDER',
        barBuilderConfig: {
          problemType: 'PART_WHOLE_TWO_REMOVALS_FRACTION',
          correctModelType: 'PART_WHOLE',
          modelOptions: ALL_MODEL_OPTIONS,
          parts: [
            { name: 'First Used', value: String(picked.a), displayValue: String(picked.a) },
            { name: 'Second Used', value: String(picked.b), displayValue: String(picked.b) },
            { name: 'Remaining', value: '?', displayValue: '?' }
          ],
          whole: { label: `Total (${unit})`, value: String(startWhole), displayValue: String(startWhole), isTarget: false },
          target: { type: 'PART', label: 'Remaining' },
          steps
        },
        steps
      };
    } else {
      askText = `From ${startWhole}, subtract ${picked.a} and ${picked.b}. Express the remaining value as a ${w === 0 ? 'fraction' : 'mixed number'} in its simplest form.`;
      solutionSteps = `Step 1: ${picked.a} + ${picked.b} = ${totalUsed}.\\nStep 2: ${startWhole} - ${totalUsed} = ${remDec} = ${remMixed}.`;
      hint = `Find the total subtracted first, then subtract from ${startWhole} and simplify.`;
      if (isMCQ) {
        mcqData = buildFourUniqueOptions(remMixed, [
          { value: formatMixed(0, Math.round(totalUsed * 1000), 1000), defect: 'GAVE_USED_INSTEAD_OF_REMAINING' },
          { value: `${w > 0 ? `${w} ` : ''}${remTh}/1000`, defect: 'NOT_SIMPLIFIED' },
          { value: String(remDec), defect: 'LEFT_AS_DECIMAL' }
        ]);
      }
    }
  } else if (variant === 'advanced_sum_frac_decimal') {
    const isAdd = getRandomInt(0, 1) === 0;
    const decPools = [0.45, 0.35, 0.65, 0.85];
    const fracPools = [
      { num: 3, den: 20, eq100: 15 },
      { num: 7, den: 20, eq100: 35 },
      { num: 1, den: 4, eq100: 25 },
      { num: 2, den: 5, eq100: 40 }
    ];
    const decVal = decPools[getRandomInt(0, decPools.length - 1)];
    const frac = fracPools[getRandomInt(0, fracPools.length - 1)];
    const decNum100 = Math.round(decVal * 100);
    const resNum100 = isAdd ? decNum100 + frac.eq100 : Math.abs(decNum100 - frac.eq100);
    const w = Math.floor(resNum100 / 100);
    const rem100 = resNum100 % 100;
    const simp = simplifyFrac(rem100, 100);
    const ansMixed = formatMixed(w, rem100, 100);
    const big100 = Math.max(decNum100, frac.eq100);
    const small100 = Math.min(decNum100, frac.eq100);
    const exprText = isAdd
      ? `${decVal} + ${frac.num}/${frac.den}`
      : (decNum100 >= frac.eq100 ? `${decVal} - ${frac.num}/${frac.den}` : `${frac.num}/${frac.den} - ${decVal}`);

    answer = ansMixed;
    acceptedAnswers = [ansMixed];

    if (isStructure) {
      askText = `STORY: Character: ${names[0]}, Setting: ${setting}, Context item: ${item}. Expression: ${exprText}. Invent a creative story where ${names[0]} combines or compares these two quantities and expresses the result in simplest fractional form. CRITICAL: You MUST end questionText with this exact final question sentence: "Calculate ${exprText} and express your answer in its simplest form."`;
      solutionSteps = `Step 1: ${decVal} = ${decNum100}/100 and ${frac.num}/${frac.den} = ${frac.eq100}/100.\\nStep 2: ${isAdd ? `${decNum100}/100 + ${frac.eq100}/100` : `${big100}/100 - ${small100}/100`} = ${resNum100}/100 = ${ansMixed}.`;
      hint = `Convert both the decimal and the fraction to equivalent fractions with a denominator of 100.`;

      inputRequirementObj = {
        inputType: 'MULTI_STEP_INPUT',
        steps: [
          { label: 'Express the decimal as a fraction over 100:', expectedAnswer: `${decNum100}/100`, acceptedAnswers: [`${decNum100}/100`] },
          { label: 'Convert the given fraction to an equivalent fraction over 100:', expectedAnswer: `${frac.eq100}/100`, acceptedAnswers: [`${frac.eq100}/100`] },
          { label: `Write the equation to ${isAdd ? 'add' : 'subtract'} them over 100:`, expectedAnswer: `${isAdd ? `${decNum100}/100 + ${frac.eq100}/100` : `${big100}/100 - ${small100}/100`} = ${resNum100}/100`, acceptedAnswers: [`${isAdd ? `${decNum100}/100 + ${frac.eq100}/100` : `${big100}/100 - ${small100}/100`} = ${resNum100}/100`, `${resNum100}/100`] },
          { label: 'Final Answer (Simplest form):', expectedAnswer: ansMixed, acceptedAnswers: [ansMixed] }
        ]
      };
    } else {
      askText = `Calculate ${exprText} and express your answer in its simplest form.`;
      solutionSteps = `Step 1: ${decVal} = ${decNum100}/100, ${frac.num}/${frac.den} = ${frac.eq100}/100.\\nStep 2: Result = ${resNum100}/100 = ${ansMixed}.`;
      hint = `Convert both to hundredths first!`;
      if (isMCQ) {
        mcqData = buildFourUniqueOptions(ansMixed, [
          { value: `${resNum100}/100`, defect: 'NOT_SIMPLIFIED' },
          { value: `${simp.num}/${simp.den + 2}`, defect: 'SIMPLIFICATION_ERROR' },
          { value: fmtDec(resNum100 / 100, 2), defect: 'LEFT_AS_DECIMAL' }
        ]);
      }
    }
  } else if (variant === 'advanced_reverse_deduction_fraction') {
    const pools = [
      { num: 3, den: 8, scale: 125, decPart: 0.375, thNum: 375 },
      { num: 5, den: 8, scale: 125, decPart: 0.625, thNum: 625 },
      { num: 7, den: 8, scale: 125, decPart: 0.875, thNum: 875 },
      { num: 13, den: 40, scale: 25, decPart: 0.325, thNum: 325 },
      { num: 7, den: 20, scale: 50, decPart: 0.35, thNum: 350 }
    ];
    const picked = pools[getRandomInt(0, pools.length - 1)];
    const whole = getRandomInt(1, 4);
    const targetDec = fmtDec(whole + picked.decPart, 3);
    const nextWhole = whole + 1;
    const diffToNext = fmtDec(nextWhole - Number(targetDec), 3);

    if (isStructure) {
      answer = diffToNext;
      acceptedAnswers = [diffToNext];
      askText = `STORY: Character: ${names[0]}, Setting: ${setting}, Context item: ${item}. Clue: a number between ${whole} and ${nextWhole} has a fractional part equal to ${picked.num}/${picked.den}. Invent a creative puzzle story where ${names[0]} converts ${picked.num}/${picked.den} to thousandths, writes the number as a decimal, and finds how much less it is than ${nextWhole}. CRITICAL: You MUST end questionText with this exact final question sentence: "How much less is the number than ${nextWhole}?"`;
      solutionSteps = `Step 1: ${picked.num} x ${picked.scale} = ${picked.thNum}, so ${picked.num}/${picked.den} = ${picked.thNum}/1000 = ${picked.decPart}.\\nStep 2: Number = ${targetDec}.\\nStep 3: ${nextWhole} - ${targetDec} = ${diffToNext}.`;
      hint = `Multiply ${picked.num} and ${picked.den} by ${picked.scale} to convert to thousandths first.`;

      inputRequirementObj = {
        inputType: 'MULTI_STEP_INPUT',
        steps: [
          { label: 'Write the equation to scale the numerator to thousandths:', expectedAnswer: `${picked.num} * ${picked.scale} = ${picked.thNum}`, acceptedAnswers: [...makeDecimalMulEq(picked.num, picked.scale, picked.thNum), `${picked.thNum}/1000`] },
          { label: 'Write the number as a decimal:', expectedAnswer: targetDec, acceptedAnswers: [targetDec] },
          { label: `Write the equation to find how much less it is than ${nextWhole}:`, expectedAnswer: `${nextWhole} - ${targetDec} = ${diffToNext}`, acceptedAnswers: makeDecimalSubEq(nextWhole, targetDec, diffToNext) },
          { label: 'Final Answer:', expectedAnswer: diffToNext, acceptedAnswers: [diffToNext] }
        ]
      };
    } else {
      answer = `${picked.thNum}/1000`;
      acceptedAnswers = [answer, targetDec];
      askText = `A decimal between ${whole} and ${nextWhole} has a fractional part that simplifies to ${picked.num}/${picked.den}. What is its fractional part written over 1000?`;
      solutionSteps = `Step 1: Scale ${picked.num}/${picked.den} by ${picked.scale}: ${picked.thNum}/1000.`;
      hint = `Multiply numerator and denominator by ${picked.scale}.`;
      visualEngineObj = {
        componentToRender: 'DECIMAL_TO_FRACTION_BRIDGE',
        componentData: {
          wholePart: whole,
          decimalStr: targetDec,
          unsimplifiedNum: picked.thNum,
          unsimplifiedDen: 1000,
          simplifiedNum: picked.num,
          simplifiedDen: picked.den,
          divisor: picked.scale,
          hiddenStages: ['unsimplified']
        }
      };
      if (isMCQ) {
        mcqData = buildFourUniqueOptions(answer, [
          { value: `${picked.num}/1000`, defect: 'DID_NOT_SCALE_NUMERATOR' },
          { value: `${1000 - picked.thNum}/1000`, defect: 'FOUND_COMPLEMENT' },
          { value: `${picked.thNum}/100`, defect: 'WRONG_DENOMINATOR_POWER' }
        ]);
      }
    }
  } else if (variant === 'advanced_comparison_diff_fraction') {
    const unit = ['m', 'kg', 'L'][getRandomInt(0, 2)];
    const valB = Number((getRandomInt(2, 5) + [0.25, 0.5, 0.125][getRandomInt(0, 2)]).toFixed(3));
    const diffDec = [0.375, 0.625, 0.125, 0.25][getRandomInt(0, 3)];
    const valA = Number((valB + diffDec).toFixed(3));
    const diffTh = Math.round(diffDec * 1000);
    const simp = simplifyFrac(diffTh, 1000);
    const fracAns = `${simp.num}/${simp.den}`;

    answer = fracAns;
    acceptedAnswers = [fracAns, `${fracAns} ${unit}`];

    if (isStructure) {
      askText = `STORY: Characters: ${names.join(' and ')}, Setting: ${setting}, Context item: ${item}. ${names[0]} has ${valA} ${unit} and ${names[1]} has ${valB} ${unit}. Invent a creative comparison story where they find the difference between their amounts and express it as a fraction in simplest form. CRITICAL: You MUST end questionText with this exact final question sentence: "Express the difference between their amounts as a fraction in its simplest form."`;
      solutionSteps = `Step 1: Difference = ${valA} - ${valB} = ${diffDec} ${unit}.\\nStep 2: ${diffTh}/1000 = ${fracAns}.`;
      hint = `Subtract ${valB} from ${valA} first, then convert the decimal difference over 1000 and simplify.`;

      const steps = [
        { label: 'Write the equation to find the difference as a decimal:', expectedAnswer: `${valA} - ${valB} = ${diffDec}`, acceptedAnswers: makeDecimalSubEq(valA, valB, diffDec) },
        { label: 'Express the difference as a fraction over 1000 and simplify:', expectedAnswer: `${diffTh}/1000 = ${fracAns}`, acceptedAnswers: [`${diffTh}/1000 = ${fracAns}`, `${diffTh}/1000=${fracAns}`, fracAns] }
      ];
      inputRequirementObj = {
        inputType: 'INTERACTIVE_BAR_BUILDER',
        barBuilderConfig: {
          problemType: 'COMPARISON_DIFF_TO_FRACTION',
          correctModelType: 'COMPARISON',
          modelOptions: ALL_MODEL_OPTIONS,
          entities: [
            { id: 'A', name: names[0], value: String(valA), displayValue: String(valA), relation: 'BASE', difference: '?' },
            { id: 'B', name: names[1], value: String(valB), displayValue: String(valB), relativeTo: names[0], relation: 'FEWER' }
          ],
          target: { type: 'DIFFERENCE', label: `Difference (${unit})` },
          steps
        },
        steps
      };
    } else {
      askText = `Find the difference between ${valA} and ${valB}, and express it as a fraction in its simplest form.`;
      solutionSteps = `Step 1: ${valA} - ${valB} = ${diffDec}.\\nStep 2: ${diffTh}/1000 = ${fracAns}.`;
      hint = `Subtract the two decimals, then simplify.`;
      if (isMCQ) {
        mcqData = buildFourUniqueOptions(fracAns, [
          { value: `${diffTh}/1000`, defect: 'NOT_SIMPLIFIED' },
          { value: `${simp.num}/${simp.den * 2}`, defect: 'SIMPLIFICATION_ERROR' },
          { value: String(diffDec), defect: 'LEFT_AS_DECIMAL' }
        ]);
      }
    }
  } else {
    // advanced_constrained_digit_to_fraction
    const pools = [
      { cards: [0, 2, 5, 7, '.'], targetDec: '0.25', num: 25, den: 100, simp: '1/4', rule: 'smallest 2-decimal-place number less than 1 ending in 5' },
      { cards: [0, 3, 5, 8, '.'], targetDec: '0.35', num: 35, den: 100, simp: '7/20', rule: 'smallest 2-decimal-place number less than 1 ending in 5' },
      { cards: [0, 4, 5, 9, '.'], targetDec: '0.45', num: 45, den: 100, simp: '9/20', rule: 'smallest 2-decimal-place number less than 1 ending in 5' },
      { cards: [0, 1, 2, 5, '.'], targetDec: '0.125', num: 125, den: 1000, simp: '1/8', rule: 'smallest 3-decimal-place number less than 1 ending in 5' }
    ];
    const picked = pools[getRandomInt(0, pools.length - 1)];
    answer = picked.simp;
    acceptedAnswers = [picked.simp];

    if (isStructure) {
      askText = `STORY: Character: ${names[0]}, Setting: ${setting}, Context item: ${item}. Digit cards: ${picked.cards.slice(0, 4).join(', ')} and ".". Rule: form the ${picked.rule}, then express it as a fraction in simplest form. Invent a creative puzzle story. CRITICAL: You MUST end questionText with this exact final question sentence: "Express the resulting decimal as a fraction in its simplest form."`;
      solutionSteps = `Step 1: Decimal formed = ${picked.targetDec}.\\nStep 2: ${picked.num}/${picked.den} = ${picked.simp}.`;
      hint = `Place 0 in the ones place and 5 at the end, then arrange the remaining smallest digits in between.`;

      inputRequirementObj = {
        inputType: 'MULTI_STEP_INPUT',
        steps: [
          { label: 'Write the decimal formed from the digits:', expectedAnswer: picked.targetDec, acceptedAnswers: [picked.targetDec] },
          { label: `Write the decimal as a fraction over ${picked.den} and simplify:`, expectedAnswer: `${picked.num}/${picked.den} = ${picked.simp}`, acceptedAnswers: [`${picked.num}/${picked.den} = ${picked.simp}`, `${picked.num}/${picked.den}=${picked.simp}`, picked.simp] }
        ]
      };
    } else {
      askText = `Using the digit cards ${picked.cards.slice(0, 4).join(', ')} and "." once each, form the ${picked.rule}, and express it as a fraction in its simplest form.`;
      solutionSteps = `Step 1: Smallest decimal = ${picked.targetDec}.\\nStep 2: ${picked.num}/${picked.den} = ${picked.simp}.`;
      hint = `Form the constrained decimal first, then simplify.`;
      visualEngineObj = {
        componentToRender: 'DIGIT_CARD_SORTER',
        componentData: { cards: picked.cards, condition: picked.rule }
      };
      if (isMCQ) {
        mcqData = buildFourUniqueOptions(picked.simp, [
          { value: `${picked.num}/${picked.den}`, defect: 'NOT_SIMPLIFIED' },
          { value: picked.targetDec, defect: 'LEFT_AS_DECIMAL' },
          { value: `1/${picked.den / 10}`, defect: 'CARELESS_CALCULATION' }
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
