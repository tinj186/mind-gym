import { getRandomNames, getPackingAndShoppingItems, getRandomLengthItems, getRandomLocations } from '../../../../../utils/variable-bank.js';
import {
  ALL_MODEL_OPTIONS,
  getRandomInt,
  fmtDec,
  simplifyFrac,
  formatMixed,
  splitDecimalParts,
  makeDecimalEq,
  makeDecimalAddEq,
  makeDecimalSubEq,
  makeDecimalMulEq,
  buildFourUniqueOptions,
  buildDecimalPromptPayload
} from './utils.js';

export const foundationLogic = (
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
  const variant = !activeVariant || activeVariant === 'foundation_default'
    ? 'foundation_place_value_deduction'
    : activeVariant;

  const names = getRandomNames(1);
  const items = getPackingAndShoppingItems(1);
  const item = items[0].item;
  const lengthItem = getRandomLengthItems(1)[0];
  const setting = getRandomLocations(1)[0];

  let askText = '';
  let answer = '';
  let acceptedAnswers = [];
  let mcqData = null;
  let solutionSteps = '';
  let hint = '';
  let visualEngineObj = { componentToRender: 'NONE', componentData: { hideVisual: true } };
  let inputRequirementObj = null;

  if (variant === 'foundation_place_value_deduction') {
    const ones = getRandomInt(1, 9);
    const digits = [getRandomInt(0, 9), getRandomInt(0, 9), getRandomInt(0, 9)];
    // Ensure at least two non-zero decimal digits and distinct places
    if (digits[0] === 0 && digits[1] === 0) digits[0] = getRandomInt(1, 9);
    if (digits[2] === 0) digits[2] = getRandomInt(1, 9);
    const [tenths, hundredths, thousandths] = digits;
    const decStr = `${ones}.${tenths}${hundredths}${thousandths}`;

    const places = [
      { key: 'tenths', label: 'tenths', digit: tenths, unitVal: 0.1, valStr: fmtDec(tenths * 0.1, 1) },
      { key: 'hundredths', label: 'hundredths', digit: hundredths, unitVal: 0.01, valStr: fmtDec(hundredths * 0.01, 2) },
      { key: 'thousandths', label: 'thousandths', digit: thousandths, unitVal: 0.001, valStr: fmtDec(thousandths * 0.001, 3) }
    ];
    const target = places[getRandomInt(0, 2)];
    const askMode = isStructure ? 1 : getRandomInt(0, 2); // 0: digit, 1: value, 2: missing digit on grid

    if (isStructure) {
      const mult = getRandomInt(2, 9);
      const unitValue = Number((thousandths * 0.001).toFixed(3));
      const prodVal = fmtDec(unitValue * mult, 3);
      answer = prodVal;
      acceptedAnswers = [prodVal];

      askText = `STORY: Character: ${names[0]}, Setting: ${setting}, Context item: ${item}. Values: decimal ${decStr}, multiplier ${mult}. Invent a creative story where ${names[0]} works with ${decStr} (e.g. score, reading, recipe, or measurement), needs the value of the digit in the thousandths place, and scales it by ${mult}. Final question: What is the total value of the ${mult} thousandths components?`;
      solutionSteps = `Step 1: The digit in the thousandths place of ${decStr} is ${thousandths}, which has a value of ${fmtDec(unitValue, 3)}.\\nStep 2: Multiply by ${mult}: ${fmtDec(unitValue, 3)} x ${mult} = ${prodVal}.`;
      hint = `Look at the 3rd decimal place to find the thousandths value, then multiply by ${mult}.`;

      inputRequirementObj = {
        inputType: 'MULTI_STEP_INPUT',
        steps: [
          { label: 'Find the value of the digit in the thousandths place:', expectedAnswer: fmtDec(unitValue, 3), acceptedAnswers: [fmtDec(unitValue, 3)] },
          { label: 'Write the equation to find the total value of the repeated thousandths components:', expectedAnswer: `${fmtDec(unitValue, 3)} * ${mult} = ${prodVal}`, acceptedAnswers: makeDecimalMulEq(fmtDec(unitValue, 3), mult, prodVal) },
          { label: 'Final Answer:', expectedAnswer: prodVal, acceptedAnswers: [prodVal] }
        ]
      };
    } else if (askMode === 0) {
      answer = String(target.digit);
      acceptedAnswers = [answer];
      askText = `What digit is in the ${target.label} place of ${decStr}?`;
      solutionSteps = `Step 1: Read the place values after the decimal point in ${decStr}: tenths = ${tenths}, hundredths = ${hundredths}, thousandths = ${thousandths}.\\nStep 2: The digit in the ${target.label} place is ${target.digit}.`;
      hint = `Count the places to the right of the decimal point: 1st is tenths, 2nd is hundredths, 3rd is thousandths.`;
      visualEngineObj = {
        componentToRender: 'PLACE_VALUE_DISK_GRID',
        componentData: { ones, tenths, hundredths, thousandths, showDecimals: true, showFractions: true }
      };
      if (isMCQ) {
        const otherDigits = [ones, tenths, hundredths, thousandths].filter(d => d !== target.digit);
        mcqData = buildFourUniqueOptions(answer, [
          { value: String(otherDigits[0] ?? (target.digit + 1) % 10), defect: 'WRONG_PLACE_VALUE' },
          { value: String(otherDigits[1] ?? (target.digit + 2) % 10), defect: 'WRONG_PLACE_VALUE' },
          { value: target.valStr, defect: 'CONFUSED_DIGIT_WITH_VALUE' }
        ]);
      }
    } else if (askMode === 1) {
      const targetDigit = target.digit === 0 ? thousandths : target.digit;
      const actualTarget = target.digit === 0 ? places[2] : target;
      answer = actualTarget.valStr;
      acceptedAnswers = [answer];
      askText = `What is the value of the digit in the ${actualTarget.label} place of ${decStr}?`;
      solutionSteps = `Step 1: In ${decStr}, the digit in the ${actualTarget.label} place is ${actualTarget.digit}.\\nStep 2: ${actualTarget.digit} ${actualTarget.label} = ${actualTarget.valStr}.`;
      hint = `Multiply the digit by ${actualTarget.unitVal} (its place value).`;
      visualEngineObj = {
        componentToRender: 'PLACE_VALUE_DISK_GRID',
        componentData: { ones, tenths, hundredths, thousandths, showDecimals: true, showFractions: true }
      };
      if (isMCQ) {
        const wrong1 = fmtDec(actualTarget.digit * (actualTarget.unitVal === 0.001 ? 0.01 : 0.001), 3);
        const wrong2 = fmtDec(actualTarget.digit * (actualTarget.unitVal === 0.1 ? 0.01 : 0.1), 3);
        mcqData = buildFourUniqueOptions(answer, [
          { value: String(actualTarget.digit), defect: 'CONFUSED_VALUE_WITH_DIGIT' },
          { value: wrong1, defect: 'DECIMAL_PLACE_SHIFT' },
          { value: wrong2, defect: 'DECIMAL_PLACE_SHIFT' }
        ]);
      }
    } else {
      const hideTarget = places[2].digit > 0 ? places[2] : places[0];
      answer = String(hideTarget.digit);
      acceptedAnswers = [answer];
      askText = `The place-value chart shows ${decStr}, with one column hidden as "?". How many discs belong in the ${hideTarget.label} column?`;
      solutionSteps = `Step 1: In ${decStr}, the ${hideTarget.label} digit is ${hideTarget.digit}.\\nStep 2: Therefore, ${hideTarget.digit} discs belong in the ${hideTarget.label} column.`;
      hint = `Match each digit of ${decStr} to Ones, Tenths, Hundredths, and Thousandths.`;
      visualEngineObj = {
        componentToRender: 'PLACE_VALUE_DISK_GRID',
        componentData: {
          ones,
          tenths: hideTarget.key === 'tenths' ? '?' : tenths,
          hundredths: hideTarget.key === 'hundredths' ? '?' : hundredths,
          thousandths: hideTarget.key === 'thousandths' ? '?' : thousandths,
          showDecimals: true,
          showFractions: true,
          totalLabel: decStr
        }
      };
      if (isMCQ) {
        mcqData = buildFourUniqueOptions(answer, [
          { value: String((hideTarget.digit + 1) % 10), defect: 'COUNTING_ERROR' },
          { value: String(ones), defect: 'WRONG_PLACE_VALUE' },
          { value: hideTarget.valStr, defect: 'CONFUSED_DIGIT_WITH_VALUE' }
        ]);
      }
    }
  } else if (variant === 'foundation_decimal_fraction_conversion') {
    const whole = getRandomInt(0, 3);
    const tenths = getRandomInt(0, 4);
    const hundredths = getRandomInt(0, 9);
    const thousandths = [2, 4, 5, 6, 8][getRandomInt(0, 4)];
    const decPartThousandths = tenths * 100 + hundredths * 10 + thousandths;
    const decStr = `${whole}.${tenths}${hundredths}${thousandths}`;
    const simp = simplifyFrac(decPartThousandths, 1000);
    const mixedSimp = formatMixed(whole, decPartThousandths, 1000);
    const totalThousandths = whole * 1000 + decPartThousandths;

    if (isStructure) {
      const stWhole = getRandomInt(1, 4);
      const stThousandths = [25, 40, 50, 75, 125][getRandomInt(0, 4)];
      const stDecStr = `${stWhole}.${String(stThousandths).padStart(3, '0')}`;
      const stDecTrimmed = fmtDec(Number(stDecStr), 3);
      const stDecPartTrimmed = fmtDec(stThousandths / 1000, 3);
      const stSimp = simplifyFrac(stThousandths, 1000);
      const stFracSimp = `${stSimp.num}/${stSimp.den}`;
      const stMixedSimp = `${stWhole} ${stFracSimp}`;
      const stUnreduced = `${stThousandths}/1000`;
      const decToFrac = getRandomInt(0, 1) === 0;

      if (decToFrac) {
        answer = stMixedSimp;
        acceptedAnswers = [stMixedSimp, `${stWhole} ${stUnreduced}`];

        askText = `STORY: Character: ${names[0]}, Setting: ${setting}, Context item: ${item}. Value: ${stDecStr}. Invent an original story where ${names[0]} records ${stDecStr} and needs to convert it into a mixed number in simplest form. Final question: Express ${stDecStr} as a mixed number in its simplest form.`;
        solutionSteps = `Step 1: Write the decimal part as a fraction over 1000: ${stDecPartTrimmed} = ${stUnreduced}.\\nStep 2: Simplify ${stUnreduced} by dividing top and bottom by ${stThousandths / stSimp.num}: ${stFracSimp}.\\nStep 3: Combine with the whole number: ${stMixedSimp}.`;
        hint = `Write the decimal part over 1000 first, simplify the fraction, then combine it with the whole number ${stWhole}.`;

        inputRequirementObj = {
          inputType: 'MULTI_STEP_INPUT',
          steps: [
            { label: 'Write the decimal part as an unsimplified fraction over 1000:', expectedAnswer: stUnreduced, acceptedAnswers: [stUnreduced] },
            { label: 'Simplify the fraction to its simplest form:', expectedAnswer: stFracSimp, acceptedAnswers: [stFracSimp] },
            { label: 'Final Answer (Mixed number in simplest form):', expectedAnswer: stMixedSimp, acceptedAnswers: acceptedAnswers }
          ]
        };
      } else {
        answer = stDecTrimmed;
        acceptedAnswers = [stDecTrimmed, stDecStr];

        askText = `STORY: Character: ${names[0]}, Setting: ${setting}, Context item: ${item}. Value: ${stWhole} ${stUnreduced}. Invent an original story where ${names[0]} measures ${stWhole} ${stUnreduced} and needs to write it as a decimal. Final question: Express ${stWhole} ${stUnreduced} as a decimal.`;
        solutionSteps = `Step 1: Convert the fractional part to a decimal: ${stUnreduced} = ${stDecPartTrimmed}.\\nStep 2: Combine with the whole number: ${stWhole} + ${stDecPartTrimmed} = ${stDecTrimmed}.`;
        hint = `Convert ${stUnreduced} to thousandths (3 decimal places), then add it to ${stWhole}.`;

        inputRequirementObj = {
          inputType: 'MULTI_STEP_INPUT',
          steps: [
            { label: 'Convert the fractional part into a decimal:', expectedAnswer: stDecPartTrimmed, acceptedAnswers: [stDecPartTrimmed, `0.${String(stThousandths).padStart(3, '0')}`] },
            { label: 'Write the equation to combine the whole number and decimal part:', expectedAnswer: `${stWhole} + ${stDecPartTrimmed} = ${stDecTrimmed}`, acceptedAnswers: makeDecimalAddEq(stWhole, stDecPartTrimmed, stDecTrimmed) },
            { label: 'Final Answer (Decimal):', expectedAnswer: stDecTrimmed, acceptedAnswers: acceptedAnswers }
          ]
        };
      }
    } else {
      const decToFrac = getRandomInt(0, 1) === 0;
      visualEngineObj = {
        componentToRender: 'THOUSANDTHS_GRID_10X10',
        componentData: {
          wholeCount: whole,
          shadedTenths: tenths,
          shadedHundredths: hundredths,
          shadedThousandths: thousandths,
          viewMode: 'grid'
        }
      };

      if (decToFrac) {
        answer = mixedSimp;
        acceptedAnswers = [mixedSimp, whole === 0 ? `${decPartThousandths}/1000` : `${whole} ${decPartThousandths}/1000`];
        askText = `Express ${decStr} as a ${whole === 0 ? 'fraction' : 'mixed number'} in its simplest form.`;
        solutionSteps = `Step 1: ${decStr} = ${whole > 0 ? `${whole} ` : ''}${decPartThousandths}/1000.\\nStep 2: Simplify by dividing by ${decPartThousandths / simp.num}: ${mixedSimp}.`;
        hint = `Write the decimal part over 1000 first, then divide top and bottom by common factors.`;
        if (isMCQ) {
          const w1 = whole === 0 ? `${decPartThousandths}/100` : `${whole} ${decPartThousandths}/100`;
          const w2 = whole === 0 ? `${simp.num}/${simp.den * 2}` : `${whole} ${simp.num}/${simp.den * 2}`;
          const w3 = whole === 0 ? `${simp.num + 1}/${simp.den}` : `${whole} ${simp.num + 1}/${simp.den}`;
          mcqData = buildFourUniqueOptions(answer, [
            { value: w1, defect: 'WRONG_DENOMINATOR_POWER' },
            { value: w2, defect: 'SIMPLIFICATION_ERROR' },
            { value: w3, defect: 'CARELESS_CALCULATION' }
          ]);
        }
      } else {
        answer = decStr;
        acceptedAnswers = [decStr];
        const fracDisplay = whole === 0 ? `${decPartThousandths}/1000` : `${whole} ${decPartThousandths}/1000`;
        askText = `Express ${fracDisplay} as a decimal.`;
        solutionSteps = `Step 1: ${decPartThousandths}/1000 = 0.${String(decPartThousandths).padStart(3, '0')}.\\nStep 2: Combine with ${whole}: ${decStr}.`;
        hint = `Thousandths occupy 3 decimal places after the decimal point.`;
        if (isMCQ) {
          const w1 = `${whole}.${decPartThousandths}`;
          const w2 = `${whole}.0${decPartThousandths}`.slice(0, 6);
          const w3 = `${whole}.${String(Math.min(999, decPartThousandths + 10)).padStart(3, '0')}`;
          mcqData = buildFourUniqueOptions(answer, [
            { value: w1 === decStr ? `${whole}.0${tenths}${hundredths}${thousandths}` : w1, defect: 'MISSING_ZERO_PLACEHOLDER' },
            { value: w2 === decStr ? `${whole}.${thousandths}${hundredths}${tenths}` : w2, defect: 'DECIMAL_PLACE_SHIFT' },
            { value: w3, defect: 'CARELESS_CALCULATION' }
          ]);
        }
      }
    }
  } else if (variant === 'foundation_expanded_form_missing') {
    const whole = getRandomInt(2, 12);
    const t = getRandomInt(1, 9);
    const h = getRandomInt(0, 9);
    const th = getRandomInt(1, 9);
    const decStr = `${whole}.${t}${h}${th}`;

    if (isStructure) {
      const extraH = getRandomInt(1, 5);
      const tVal = fmtDec(t * 0.1, 1);
      const hVal = fmtDec(extraH * 0.01, 2);
      const combined = fmtDec(t * 0.1 + extraH * 0.01, 2);
      answer = combined;
      acceptedAnswers = [combined];

      askText = `STORY: Character: ${names[0]}, Setting: ${setting}, Context item: ${item}. Values: ${whole}.${t}0${th} = ${whole} + ? + ${fmtDec(th * 0.001, 3)}, plus ${hVal}. Invent a creative story where ${names[0]} finds the missing tenths value and combines it with ${hVal}. Final question: What is the resulting decimal?`;
      solutionSteps = `Step 1: The missing tenths value in ${whole}.${t}0${th} is ${tVal}.\\nStep 2: Combine with ${hVal}: ${tVal} + ${hVal} = ${combined}.`;
      hint = `Identify the tenths place value first, then add the hundredths value.`;

      inputRequirementObj = {
        inputType: 'MULTI_STEP_INPUT',
        steps: [
          { label: 'Find the missing value in the expanded form:', expectedAnswer: tVal, acceptedAnswers: [tVal] },
          { label: 'Write the equation to combine the missing value with the additional decimal:', expectedAnswer: `${tVal} + ${hVal} = ${combined}`, acceptedAnswers: makeDecimalAddEq(tVal, hVal, combined) },
          { label: 'Final Answer:', expectedAnswer: combined, acceptedAnswers: [combined] }
        ]
      };
    } else {
      const missingChoice = getRandomInt(0, 2); // 0: tenths, 1: thousandths, 2: combined
      const tTerm = Math.random() > 0.5 ? fmtDec(t * 0.1, 1) : `${t}/10`;
      const thTerm = Math.random() > 0.5 ? fmtDec(th * 0.001, 3) : `${th}/1000`;
      const hPart = h > 0 ? ` + ${fmtDec(h * 0.01, 2)}` : '';

      if (missingChoice === 0) {
        answer = fmtDec(t * 0.1, 1);
        acceptedAnswers = [answer, `${t}/10`];
        askText = `Find the missing value: ${decStr} = ${whole} + ?${hPart} + ${thTerm}`;
        solutionSteps = `Step 1: The tenths digit in ${decStr} is ${t}.\\nStep 2: Its value is ${answer}.`;
        hint = `Look at the first digit after the decimal point.`;
        visualEngineObj = {
          componentToRender: 'PLACE_VALUE_DISK_GRID',
          componentData: { ones: whole <= 9 ? whole : 9, tenths: '?', hundredths: h, thousandths: th, showDecimals: true, showFractions: true, totalLabel: decStr }
        };
      } else if (missingChoice === 1) {
        answer = fmtDec(th * 0.001, 3);
        acceptedAnswers = [answer, `${th}/1000`];
        askText = `Find the missing value: ${decStr} = ${whole} + ${tTerm}${hPart} + ?`;
        solutionSteps = `Step 1: The thousandths digit in ${decStr} is ${th}.\\nStep 2: Its value is ${answer}.`;
        hint = `Look at the third digit after the decimal point.`;
        visualEngineObj = {
          componentToRender: 'PLACE_VALUE_DISK_GRID',
          componentData: { ones: whole <= 9 ? whole : 9, tenths: t, hundredths: h, thousandths: '?', showDecimals: true, showFractions: true, totalLabel: decStr }
        };
      } else {
        answer = decStr;
        acceptedAnswers = [decStr];
        askText = `What decimal is equal to ${whole} + ${tTerm}${hPart} + ${thTerm}?`;
        solutionSteps = `Step 1: Convert any fractions to decimals: ${whole} + ${fmtDec(t * 0.1, 1)}${hPart} + ${fmtDec(th * 0.001, 3)}.\\nStep 2: Combine: ${decStr}.`;
        hint = `Align the decimal places: ones, tenths, hundredths, thousandths.`;
        visualEngineObj = {
          componentToRender: 'PLACE_VALUE_DISK_GRID',
          componentData: { ones: whole <= 9 ? whole : 9, tenths: t, hundredths: h, thousandths: th, showDecimals: true, showFractions: true }
        };
      }

      if (isMCQ) {
        mcqData = buildFourUniqueOptions(answer, [
          { value: fmtDec(Number(answer) * 10, 3), defect: 'DECIMAL_PLACE_SHIFT' },
          { value: fmtDec(Number(answer) / 10, 4), defect: 'DECIMAL_PLACE_SHIFT' },
          { value: String(t), defect: 'CONFUSED_DIGIT_WITH_VALUE' }
        ]);
      }
    }
  } else if (variant === 'foundation_zoomed_number_line') {
    const isThousandthsScale = getRandomInt(0, 1) === 1 || isStructure;
    const targetIdx = getRandomInt(2, 8);
    let startVal, endVal, stepVal, targetVal;

    if (isThousandthsScale) {
      const baseWhole = getRandomInt(0, 4);
      const baseT = getRandomInt(1, 8);
      const baseH = getRandomInt(1, 8);
      startVal = Number((baseWhole + baseT * 0.1 + baseH * 0.01).toFixed(2));
      endVal = Number((startVal + 0.01).toFixed(2));
      stepVal = 0.001;
      targetVal = Number((startVal + targetIdx * stepVal).toFixed(3));
    } else {
      const baseWhole = getRandomInt(1, 6);
      const baseT = getRandomInt(1, 8);
      startVal = Number((baseWhole + baseT * 0.1).toFixed(1));
      endVal = Number((startVal + 0.1).toFixed(1));
      stepVal = 0.01;
      targetVal = Number((startVal + targetIdx * stepVal).toFixed(2));
    }

    const targetStr = String(targetVal);
    answer = targetStr;
    acceptedAnswers = [targetStr];

    if (isStructure) {
      const rangeStr = fmtDec(endVal - startVal, 3);
      const offsetStr = fmtDec(targetIdx * stepVal, 3);
      askText = `STORY: Character: ${names[0]}, Setting: ${setting}, Context item: ${lengthItem}. Scale: ${startVal} to ${endVal} split into 10 equal intervals, target at mark ${targetIdx}. Invent a creative story around reading this scale. Final question: What is the value at the ${targetIdx}th mark after ${startVal}?`;
      solutionSteps = `Step 1: Find the total range: ${endVal} - ${startVal} = ${rangeStr}.\\nStep 2: 1 small interval = ${rangeStr} / 10 = ${stepVal}.\\nStep 3: Value at mark ${targetIdx}: ${startVal} + ${offsetStr} = ${targetStr}.`;
      hint = `Subtract ${startVal} from ${endVal} first, then divide by 10 to find each small step.`;

      inputRequirementObj = {
        inputType: 'MULTI_STEP_INPUT',
        steps: [
          { label: 'Write the equation to find the total range between the two endpoints:', expectedAnswer: `${endVal} - ${startVal} = ${rangeStr}`, acceptedAnswers: makeDecimalSubEq(endVal, startVal, rangeStr) },
          { label: 'Write the equation to find the value of 1 small interval:', expectedAnswer: `${rangeStr} / 10 = ${stepVal}`, acceptedAnswers: [`${rangeStr} / 10 = ${stepVal}`, `${rangeStr}/10=${stepVal}`, String(stepVal)] },
          { label: 'Write the equation to find the value at the target mark:', expectedAnswer: `${startVal} + ${offsetStr} = ${targetStr}`, acceptedAnswers: makeDecimalAddEq(startVal, offsetStr, targetStr) },
          { label: 'Final Answer:', expectedAnswer: targetStr, acceptedAnswers: [targetStr] }
        ]
      };
    } else {
      askText = `What decimal is marked by "?" on the number line between ${startVal} and ${endVal}?`;
      solutionSteps = `Step 1: There are 10 equal intervals between ${startVal} and ${endVal}, so each interval is ${stepVal}.\\nStep 2: Counting ${targetIdx} intervals from ${startVal} gives ${targetStr}.`;
      hint = `Each small tick increases by ${stepVal}.`;
      visualEngineObj = {
        componentToRender: 'DECIMAL_NUMBER_LINE',
        componentData: {
          startVal,
          endVal,
          divisions: 10,
          targetIndex: targetIdx,
          highlightedTicks: [targetIdx]
        }
      };
      if (isMCQ) {
        mcqData = buildFourUniqueOptions(targetStr, [
          { value: String(Number((startVal + (targetIdx - 1) * stepVal).toFixed(3))), defect: 'COUNTING_ERROR' },
          { value: String(Number((startVal + (targetIdx + 1) * stepVal).toFixed(3))), defect: 'COUNTING_ERROR' },
          { value: String(Number((startVal + targetIdx * stepVal * 10).toFixed(3))), defect: 'DECIMAL_PLACE_SHIFT' }
        ]);
      }
    }
  } else {
    // foundation_measurement_partition
    const whole = getRandomInt(2, 8);
    const t = getRandomInt(1, 9);
    const h = getRandomInt(1, 9);
    const th = getRandomInt(1, 9);
    const decPartThousandths = t * 100 + h * 10 + th;
    const decPartStr = `0.${t}${h}${th}`;
    const totalStr = `${whole}.${t}${h}${th}`;
    const unit = ['kg', 'm', 'L'][getRandomInt(0, 2)];

    if (isStructure) {
      const fracThousandths = `${decPartThousandths}/1000`;
      answer = fracThousandths;
      acceptedAnswers = [fracThousandths, formatMixed(0, decPartThousandths, 1000)];
      askText = `STORY: Character: ${names[0]}, Setting: ${setting}, Context item: ${item}. Measurement: ${totalStr} ${unit} (whole ${whole} ${unit} + decimal part). Invent an original story where ${names[0]} separates the decimal part from the whole-${unit} part. Final question: Express the decimal part as a fraction of 1 ${unit} in thousandths.`;
      solutionSteps = `Step 1: Separate the decimal part: ${totalStr} - ${whole} = ${decPartStr}.\\nStep 2: Express ${decPartStr} in thousandths: ${fracThousandths}.`;
      hint = `Subtract the whole number ${whole} first, then write the 3-decimal-place value over 1000.`;

      visualEngineObj = { componentToRender: 'NONE', componentData: { hideVisual: true } };
      const steps = [
        { label: 'Write the equation to separate the decimal part:', expectedAnswer: `${totalStr} - ${whole} = ${decPartStr}`, acceptedAnswers: makeDecimalSubEq(totalStr, whole, decPartStr) },
        { label: 'Express the decimal part as a fraction in thousandths:', expectedAnswer: fracThousandths, acceptedAnswers: acceptedAnswers }
      ];
      inputRequirementObj = {
        inputType: 'INTERACTIVE_BAR_BUILDER',
        barBuilderConfig: {
          problemType: 'PART_WHOLE_DECIMAL_PARTITION',
          correctModelType: 'PART_WHOLE',
          modelOptions: ALL_MODEL_OPTIONS,
          parts: [
            { name: 'Whole Part', value: String(whole), displayValue: String(whole) },
            { name: 'Decimal Part', value: '?', displayValue: '?' }
          ],
          whole: { label: `Total (${unit})`, value: totalStr, displayValue: totalStr, isTarget: false },
          target: { type: 'PART', label: 'Decimal Part' },
          steps
        },
        steps
      };
    } else {
      answer = decPartStr;
      acceptedAnswers = [decPartStr];
      askText = `Partition ${totalStr} ${unit} into ${whole} ${unit} and ____ ${unit}.`;
      solutionSteps = `Step 1: Subtract the whole number part: ${totalStr} - ${whole} = ${decPartStr}.`;
      hint = `Remove the whole number before the decimal point.`;
      visualEngineObj = {
        componentToRender: 'PLACE_VALUE_DISK_GRID',
        componentData: { ones: whole, tenths: t, hundredths: h, thousandths: th, showDecimals: true, showFractions: false }
      };
      if (isMCQ) {
        mcqData = buildFourUniqueOptions(decPartStr, [
          { value: `0.0${t}${h}`, defect: 'DECIMAL_PLACE_SHIFT' },
          { value: `${t}${h}${th}`, defect: 'FORGOT_DECIMAL_POINT' },
          { value: `0.${th}${h}${t}`, defect: 'REVERSED_DIGITS' }
        ]);
      }
    }
  }

  return buildDecimalPromptPayload({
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
