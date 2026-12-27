import { getRandomNames, getPackingAndShoppingItems, getRandomLocations } from '../../../../../utils/variable-bank.js';
import {
  getRandomInt,
  getGCF,
  fmtDec,
  simplifyFrac,
  makeDecimalSubEq,
  buildFourUniqueOptions,
  buildDecToFracPromptPayload,
  makeSimplifyPairAccepted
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
    ? 'foundation_direct_decimal_to_simplest'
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

  if (variant === 'foundation_direct_decimal_to_simplest') {
    const pools = [
      { decStr: '0.6', num: 6, den: 10 },
      { decStr: '0.8', num: 8, den: 10 },
      { decStr: '0.35', num: 35, den: 100 },
      { decStr: '0.45', num: 45, den: 100 },
      { decStr: '0.65', num: 65, den: 100 },
      { decStr: '0.125', num: 125, den: 1000 },
      { decStr: '0.375', num: 375, den: 1000 },
      { decStr: '0.625', num: 625, den: 1000 },
      { decStr: '0.048', num: 48, den: 1000 },
      { decStr: '0.075', num: 75, den: 1000 }
    ];
    const picked = pools[getRandomInt(0, pools.length - 1)];
    const divisor = getGCF(picked.num, picked.den);
    const simp = simplifyFrac(picked.num, picked.den);
    const simpStr = `${simp.num}/${simp.den}`;
    const unsimpStr = `${picked.num}/${picked.den}`;

    if (isStructure) {
      answer = simpStr;
      acceptedAnswers = [simpStr];
      askText = `STORY: Character: ${names[0]}, Setting: ${setting}, Context item: ${item}. Value: ${picked.decStr}. Invent a creative story where ${names[0]} records ${picked.decStr} and needs to convert it into a fraction in its simplest form. CRITICAL: You MUST end questionText with this exact final question sentence: "Express ${picked.decStr} as a fraction in its simplest form."`;
      solutionSteps = `Step 1: Write ${picked.decStr} over ${picked.den}: ${unsimpStr}.\\nStep 2: Divide numerator and denominator by ${divisor}: ${picked.num} / ${divisor} = ${simp.num}, ${picked.den} / ${divisor} = ${simp.den}.\\nStep 3: Simplest form = ${simpStr}.`;
      hint = `Write the decimal over ${picked.den}, then divide both numerator and denominator by their common factor.`;

      inputRequirementObj = {
        inputType: 'MULTI_STEP_INPUT',
        steps: [
          { label: `Express the decimal as a fraction over ${picked.den}:`, expectedAnswer: unsimpStr, acceptedAnswers: [unsimpStr] },
          { label: 'Write the working equation to simplify the fraction to lowest terms:', expectedAnswer: `${picked.num} / ${divisor} = ${simp.num}, ${picked.den} / ${divisor} = ${simp.den}`, acceptedAnswers: makeSimplifyPairAccepted(picked.num, picked.den, divisor, simp.num, simp.den) },
          { label: 'Final Answer (Simplest form):', expectedAnswer: simpStr, acceptedAnswers: [simpStr] }
        ]
      };
    } else {
      const maskMode = getRandomInt(0, 2); // 0: simplified, 1: divisor, 2: unsimplified
      if (maskMode === 0) {
        answer = simpStr;
        acceptedAnswers = [simpStr];
        askText = `Express ${picked.decStr} as a fraction in its simplest form.`;
        solutionSteps = `Step 1: ${picked.decStr} = ${unsimpStr}.\\nStep 2: Divide top and bottom by ${divisor}: ${simpStr}.`;
        hint = `Divide ${picked.num} and ${picked.den} by ${divisor}.`;
        visualEngineObj = {
          componentToRender: 'DECIMAL_TO_FRACTION_BRIDGE',
          componentData: { wholePart: 0, decimalStr: picked.decStr, unsimplifiedNum: picked.num, unsimplifiedDen: picked.den, simplifiedNum: simp.num, simplifiedDen: simp.den, divisor, hiddenStages: ['simplified'] }
        };
        if (isMCQ) {
          mcqData = buildFourUniqueOptions(simpStr, [
            { value: unsimpStr, defect: 'NOT_SIMPLIFIED' },
            { value: `${simp.num}/${simp.den * 2}`, defect: 'SIMPLIFICATION_ERROR' },
            { value: `${simp.num + 1}/${simp.den}`, defect: 'CARELESS_CALCULATION' }
          ]);
        }
      } else if (maskMode === 1) {
        answer = String(divisor);
        acceptedAnswers = [answer];
        askText = `To simplify ${picked.decStr} = ${unsimpStr} to ${simpStr} in one step, what common factor "?" do you divide both numerator and denominator by?`;
        solutionSteps = `Step 1: ${picked.num} ÷ ${simp.num} = ${divisor} (and ${picked.den} ÷ ${simp.den} = ${divisor}).\\nStep 2: The common factor is ${divisor}.`;
        hint = `Divide ${picked.den} by ${simp.den} to find the common divisor.`;
        visualEngineObj = {
          componentToRender: 'DECIMAL_TO_FRACTION_BRIDGE',
          componentData: { wholePart: 0, decimalStr: picked.decStr, unsimplifiedNum: picked.num, unsimplifiedDen: picked.den, simplifiedNum: simp.num, simplifiedDen: simp.den, divisor, hiddenStages: ['divisor'] }
        };
        if (isMCQ) {
          mcqData = buildFourUniqueOptions(answer, [
            { value: String(divisor * 2), defect: 'WRONG_DIVISOR' },
            { value: String(Math.max(2, Math.floor(divisor / 2))), defect: 'PARTIAL_DIVISOR' },
            { value: String(simp.den), defect: 'CONFUSED_WITH_DENOMINATOR' }
          ]);
        }
      } else {
        answer = unsimpStr;
        acceptedAnswers = [unsimpStr];
        askText = `Write ${picked.decStr} as an unsimplified fraction over 10, 100, or 1000.`;
        solutionSteps = `Step 1: ${picked.decStr} has ${picked.decStr.split('.')[1].length} decimal place(s), so the denominator is ${picked.den}: ${unsimpStr}.`;
        hint = `Count the decimal places: 1 d.p. → 10, 2 d.p. → 100, 3 d.p. → 1000.`;
        visualEngineObj = {
          componentToRender: 'DECIMAL_TO_FRACTION_BRIDGE',
          componentData: { wholePart: 0, decimalStr: picked.decStr, unsimplifiedNum: picked.num, unsimplifiedDen: picked.den, simplifiedNum: simp.num, simplifiedDen: simp.den, divisor, hiddenStages: ['unsimplified'] }
        };
        if (isMCQ) {
          mcqData = buildFourUniqueOptions(unsimpStr, [
            { value: `${picked.num}/${picked.den === 1000 ? 100 : 1000}`, defect: 'WRONG_DENOMINATOR_POWER' },
            { value: `${picked.num}/10`, defect: 'WRONG_DENOMINATOR_POWER' },
            { value: simpStr, defect: 'SIMPLIFIED_INSTEAD_OF_UNSIMPLIFIED' }
          ]);
        }
      }
    }
  } else if (variant === 'foundation_mixed_decimal_to_mixed') {
    const whole = getRandomInt(1, 11);
    const partPools = [
      { fracDec: '0.04', num: 4, den: 100 },
      { fracDec: '0.08', num: 8, den: 100 },
      { fracDec: '0.15', num: 15, den: 100 },
      { fracDec: '0.075', num: 75, den: 1000 },
      { fracDec: '0.025', num: 25, den: 1000 },
      { fracDec: '0.35', num: 35, den: 100 },
      { fracDec: '0.125', num: 125, den: 1000 }
    ];
    const picked = partPools[getRandomInt(0, partPools.length - 1)];
    const decStr = `${whole}.${picked.fracDec.split('.')[1]}`;
    const divisor = getGCF(picked.num, picked.den);
    const simp = simplifyFrac(picked.num, picked.den);
    const unsimpStr = `${picked.num}/${picked.den}`;
    const mixedSimp = `${whole} ${simp.num}/${simp.den}`;

    answer = mixedSimp;
    acceptedAnswers = [mixedSimp];

    if (isStructure) {
      askText = `STORY: Character: ${names[0]}, Setting: ${setting}, Context item: ${item}. Value: ${decStr}. Invent a creative story where ${names[0]} measures ${decStr} and needs to express it as a mixed number in simplest form. CRITICAL: You MUST end questionText with this exact final question sentence: "Express ${decStr} as a mixed number in its simplest form."`;
      solutionSteps = `Step 1: Write the decimal part (${picked.fracDec}) as a fraction over ${picked.den}: ${unsimpStr}.\\nStep 2: Simplify: ${picked.num} / ${divisor} = ${simp.num}, ${picked.den} / ${divisor} = ${simp.den}.\\nStep 3: Combine with whole number ${whole}: ${mixedSimp}.`;
      hint = `Keep the whole number ${whole} separate, convert ${picked.fracDec} over ${picked.den}, then simplify.`;

      inputRequirementObj = {
        inputType: 'MULTI_STEP_INPUT',
        steps: [
          { label: `Write the decimal part as a fraction over ${picked.den}:`, expectedAnswer: unsimpStr, acceptedAnswers: [unsimpStr] },
          { label: 'Write the working equation to simplify the fraction:', expectedAnswer: `${picked.num} / ${divisor} = ${simp.num}, ${picked.den} / ${divisor} = ${simp.den}`, acceptedAnswers: makeSimplifyPairAccepted(picked.num, picked.den, divisor, simp.num, simp.den) },
          { label: 'Final Answer (Mixed number in simplest form):', expectedAnswer: mixedSimp, acceptedAnswers: [mixedSimp] }
        ]
      };
    } else {
      askText = `Express ${decStr} as a mixed number in its simplest form.`;
      solutionSteps = `Step 1: ${decStr} = ${whole} ${unsimpStr}.\\nStep 2: Divide numerator and denominator by ${divisor}: ${mixedSimp}.`;
      hint = `Keep ${whole} as the whole number and simplify ${unsimpStr}.`;
      visualEngineObj = {
        componentToRender: 'DECIMAL_TO_FRACTION_BRIDGE',
        componentData: { wholePart: whole, decimalStr: decStr, unsimplifiedNum: picked.num, unsimplifiedDen: picked.den, simplifiedNum: simp.num, simplifiedDen: simp.den, divisor, hiddenStages: ['simplified'] }
      };
      if (isMCQ) {
        mcqData = buildFourUniqueOptions(mixedSimp, [
          { value: `${whole} ${unsimpStr}`, defect: 'NOT_SIMPLIFIED' },
          { value: `${whole} ${simp.num}/${simp.den * 2}`, defect: 'SIMPLIFICATION_ERROR' },
          { value: `${simp.num}/${simp.den}`, defect: 'DROPPED_WHOLE_NUMBER' }
        ]);
      }
    }
  } else if (variant === 'foundation_shaded_grid_to_fraction') {
    const shadedTenths = getRandomInt(2, 7);
    const shadedHundredths = [0, 5][getRandomInt(0, 1)];
    const shadedThousandths = 0;
    const shadedDecVal = Number((shadedTenths * 0.1 + shadedHundredths * 0.01).toFixed(2));
    const unshadedDecVal = Number((1 - shadedDecVal).toFixed(2));
    const shadedNum = Math.round(shadedDecVal * 100);
    const unshadedNum = 100 - shadedNum;
    const askUnshaded = isStructure || getRandomInt(0, 1) === 1;
    const targetNum = askUnshaded ? unshadedNum : shadedNum;
    const simp = simplifyFrac(targetNum, 100);
    const simpStr = `${simp.num}/${simp.den}`;
    const unsimpStr = `${targetNum}/100`;

    answer = simpStr;
    acceptedAnswers = [simpStr];

    if (isStructure) {
      askText = `STORY: Character: ${names[0]}, Setting: ${setting}, Context item: ${item}. A 10x10 grid has ${shadedDecVal} shaded. Invent a creative story where ${names[0]} finds the unshaded decimal and expresses the unshaded part as a fraction in simplest form. CRITICAL: You MUST end questionText with this exact final question sentence: "Express the unshaded part as a fraction in its simplest form."`;
      solutionSteps = `Step 1: Unshaded decimal = 1 - ${shadedDecVal} = ${unshadedDecVal}.\\nStep 2: Simplify ${unshadedNum}/100 = ${simpStr}.`;
      hint = `Subtract ${shadedDecVal} from 1 first, then write the decimal over 100 and simplify.`;

      inputRequirementObj = {
        inputType: 'MULTI_STEP_INPUT',
        steps: [
          { label: 'Write the equation to find the unshaded decimal:', expectedAnswer: `1 - ${shadedDecVal} = ${unshadedDecVal}`, acceptedAnswers: makeDecimalSubEq(1, shadedDecVal, unshadedDecVal) },
          { label: 'Write the unshaded decimal as a fraction over 100 and simplify:', expectedAnswer: `${unsimpStr} = ${simpStr}`, acceptedAnswers: [`${unsimpStr} = ${simpStr}`, `${unsimpStr}=${simpStr}`, simpStr] }
        ]
      };
    } else {
      askText = `The grid shows ${shadedDecVal} shaded. Express the ${askUnshaded ? 'unshaded' : 'shaded'} part as a fraction in its simplest form.`;
      solutionSteps = `Step 1: ${askUnshaded ? `Unshaded = 1 - ${shadedDecVal} = ${unshadedDecVal}` : `Shaded = ${shadedDecVal}`} = ${unsimpStr}.\\nStep 2: Simplify ${unsimpStr} = ${simpStr}.`;
      hint = `Count the ${askUnshaded ? 'unshaded' : 'shaded'} squares out of 100, then simplify.`;
      visualEngineObj = {
        componentToRender: 'THOUSANDTHS_GRID_10X10',
        componentData: { wholeCount: 0, shadedTenths, shadedHundredths, shadedThousandths, viewMode: 'grid' }
      };
      if (isMCQ) {
        const oppSimp = simplifyFrac(askUnshaded ? shadedNum : unshadedNum, 100);
        mcqData = buildFourUniqueOptions(simpStr, [
          { value: `${oppSimp.num}/${oppSimp.den}`, defect: 'ASKED_OPPOSITE_PART' },
          { value: unsimpStr, defect: 'NOT_SIMPLIFIED' },
          { value: `${simp.num}/${simp.den + 5}`, defect: 'CARELESS_CALCULATION' }
        ]);
      }
    }
  } else if (variant === 'foundation_number_line_pin_to_fraction') {
    const whole = getRandomInt(0, 4);
    const divisions = 10;
    const targetIdx = [2, 4, 5, 6, 8][getRandomInt(0, 4)];
    const decVal = Number((whole + targetIdx * 0.1).toFixed(1));
    const decStr = String(decVal);
    const simp = simplifyFrac(targetIdx, 10);
    const fracStr = whole === 0 ? `${simp.num}/${simp.den}` : `${whole} ${simp.num}/${simp.den}`;

    answer = fracStr;
    acceptedAnswers = [fracStr];

    if (isStructure) {
      const visualMode = getRandomInt(0, 2); // 0: MASS_SCALE, 1: VOLUME_BEAKER, 2: DECIMAL_NUMBER_LINE
      if (visualMode === 0) {
        const scaleVal = Number((getRandomInt(1, 4) + [2, 4, 5, 6, 8][getRandomInt(0, 4)] * 0.1).toFixed(1));
        const sw = Math.floor(scaleVal);
        const st = Math.round((scaleVal - sw) * 10);
        const sSimp = simplifyFrac(st, 10);
        const sFrac = `${sw} ${sSimp.num}/${sSimp.den}`;
        answer = sFrac;
        acceptedAnswers = [sFrac, `${sFrac} kg`];
        askText = `STORY: Character: ${names[0]}, Setting: ${setting}, Context item: ${item}. A weighing scale diagram shows the mass of ${item} in kg (with 0.2 kg small intervals). Invent a creative story where ${names[0]} reads the mass from the scale (DO NOT reveal the number ${scaleVal} in the story) and expresses it as a mixed number in simplest form. CRITICAL: You MUST end questionText with this exact final question sentence: "Read the mass from the weighing scale and express it as a mixed number in its simplest form."`;
        solutionSteps = `Step 1: Read the weighing scale: each small interval is 0.2 kg, so the pointer shows ${scaleVal} kg.\\nStep 2: ${scaleVal} = ${sw} ${st}/10 = ${sFrac} kg.`;
        hint = `Count the 0.2 kg tick marks past ${sw} kg first, then simplify the fraction.`;
        visualEngineObj = {
          componentToRender: 'MASS_SCALE',
          componentData: { value: scaleVal, maxScale: 5, unit: 'kg', intervals: 0.2, labelInterval: 1, objectEmoji: items[0].icon || '📦' }
        };
        inputRequirementObj = {
          inputType: 'MULTI_STEP_INPUT',
          steps: [
            { label: 'Write the decimal reading shown on the weighing scale (in kg):', expectedAnswer: String(scaleVal), acceptedAnswers: [String(scaleVal), `${scaleVal} kg`] },
            { label: 'Express the decimal reading as a mixed number in simplest form:', expectedAnswer: sFrac, acceptedAnswers: acceptedAnswers }
          ]
        };
      } else if (visualMode === 1) {
        const volVal = Number((getRandomInt(1, 4) + [2, 4, 6, 8][getRandomInt(0, 3)] * 0.1).toFixed(1));
        const vw = Math.floor(volVal);
        const vt = Math.round((volVal - vw) * 10);
        const vSimp = simplifyFrac(vt, 10);
        const vFrac = `${vw} ${vSimp.num}/${vSimp.den}`;
        answer = vFrac;
        acceptedAnswers = [vFrac, `${vFrac} L`];
        askText = `STORY: Character: ${names[0]}, Setting: ${setting}, Context item: ${item}. A measuring beaker diagram shows a volume of liquid in litres (with 0.2 L small intervals). Invent a creative story where ${names[0]} reads the volume from the beaker (DO NOT reveal the number ${volVal} in the story) and expresses it as a mixed number in simplest form. CRITICAL: You MUST end questionText with this exact final question sentence: "Read the volume from the measuring beaker and express it as a mixed number in its simplest form."`;
        solutionSteps = `Step 1: Read the measuring beaker: each small mark is 0.2 L, so the liquid level is at ${volVal} L.\\nStep 2: ${volVal} = ${vw} ${vt}/10 = ${vFrac} L.`;
        hint = `Count the 0.2 L tick marks above ${vw} L first, then simplify the fraction.`;
        visualEngineObj = {
          componentToRender: 'VOLUME_BEAKER',
          componentData: { value: volVal, maxScale: 5, unit: 'L', intervals: 0.2, labelInterval: 1, label: item }
        };
        inputRequirementObj = {
          inputType: 'MULTI_STEP_INPUT',
          steps: [
            { label: 'Write the decimal reading shown on the measuring beaker (in L):', expectedAnswer: String(volVal), acceptedAnswers: [String(volVal), `${volVal} L`] },
            { label: 'Express the decimal reading as a mixed number in simplest form:', expectedAnswer: vFrac, acceptedAnswers: acceptedAnswers }
          ]
        };
      } else {
        askText = `STORY: Character: ${names[0]}, Setting: ${setting}, Context item: ${item}. A number line diagram from ${whole} to ${whole + 1} has a "?" pin. Invent a creative story where ${names[0]} reads the position of the "?" pin on the number line (DO NOT reveal ${decStr} in the story) and expresses it as a ${whole === 0 ? 'fraction' : 'mixed number'} in simplest form. CRITICAL: You MUST end questionText with this exact final question sentence: "Express the value of the pin as a ${whole === 0 ? 'fraction' : 'mixed number'} in its simplest form."`;
        solutionSteps = `Step 1: Pin value as a decimal = ${decStr}.\\nStep 2: ${decStr} = ${whole > 0 ? `${whole} ` : ''}${targetIdx}/10 = ${fracStr}.`;
        hint = `Read the decimal at "?" on the number line first, then simplify ${targetIdx}/10.`;
        visualEngineObj = {
          componentToRender: 'DECIMAL_NUMBER_LINE',
          componentData: { startVal: whole, endVal: whole + 1, divisions, targetIndex: targetIdx, highlightedTicks: [targetIdx] }
        };
        inputRequirementObj = {
          inputType: 'MULTI_STEP_INPUT',
          steps: [
            { label: 'Write the decimal value shown by the pin:', expectedAnswer: decStr, acceptedAnswers: [decStr] },
            { label: `Express the decimal value as a ${whole === 0 ? 'fraction' : 'mixed number'} in simplest form:`, expectedAnswer: fracStr, acceptedAnswers: [fracStr] }
          ]
        };
      }
    } else {
      askText = `What is the value marked by "?" on the number line, expressed as a ${whole === 0 ? 'fraction' : 'mixed number'} in its simplest form?`;
      solutionSteps = `Step 1: The pin is at ${decStr}.\\nStep 2: ${decStr} = ${fracStr}.`;
      hint = `Read the decimal value at "?" first, then convert tenths to simplest form.`;
      visualEngineObj = {
        componentToRender: 'DECIMAL_NUMBER_LINE',
        componentData: { startVal: whole, endVal: whole + 1, divisions, targetIndex: targetIdx, highlightedTicks: [targetIdx] }
      };
      if (isMCQ) {
        mcqData = buildFourUniqueOptions(fracStr, [
          { value: whole === 0 ? `${targetIdx}/10` : `${whole} ${targetIdx}/10`, defect: 'NOT_SIMPLIFIED' },
          { value: whole === 0 ? `${simp.num}/${simp.den * 2}` : `${whole} ${simp.num}/${simp.den * 2}`, defect: 'SIMPLIFICATION_ERROR' },
          { value: decStr, defect: 'LEFT_AS_DECIMAL' }
        ]);
      }
    }
  } else {
    // foundation_missing_component_equivalence
    const pools = [
      { decStr: '0.35', num: 35, den: 100, simpNum: 7, simpDen: 20 },
      { decStr: '0.45', num: 45, den: 100, simpNum: 9, simpDen: 20 },
      { decStr: '0.65', num: 65, den: 100, simpNum: 13, simpDen: 20 },
      { decStr: '0.625', num: 625, den: 1000, simpNum: 5, simpDen: 8 },
      { decStr: '0.375', num: 375, den: 1000, simpNum: 3, simpDen: 8 },
      { decStr: '0.875', num: 875, den: 1000, simpNum: 7, simpDen: 8 },
      { decStr: '0.16', num: 16, den: 100, simpNum: 4, simpDen: 25 }
    ];
    const picked = pools[getRandomInt(0, pools.length - 1)];
    const divisor = getGCF(picked.num, picked.den);
    const unsimpStr = `${picked.num}/${picked.den}`;

    if (isStructure) {
      answer = String(picked.simpNum);
      acceptedAnswers = [answer];
      askText = `STORY: Character: ${names[0]}, Setting: ${setting}, Context item: ${item}. Equivalence: ${picked.decStr} = ? / ${picked.simpDen}. Invent a creative story where ${names[0]} finds the missing numerator. CRITICAL: You MUST end questionText with this exact final question sentence: "What is the missing numerator?"`;
      solutionSteps = `Step 1: ${picked.decStr} = ${unsimpStr}.\\nStep 2: Since ${picked.den} ÷ ${divisor} = ${picked.simpDen}, divide numerator by ${divisor}: ${picked.num} / ${divisor} = ${picked.simpNum}.`;
      hint = `Convert ${picked.decStr} to a fraction over ${picked.den} first, then scale to denominator ${picked.simpDen}.`;

      inputRequirementObj = {
        inputType: 'MULTI_STEP_INPUT',
        steps: [
          { label: `Express the decimal as a fraction over ${picked.den}:`, expectedAnswer: unsimpStr, acceptedAnswers: [unsimpStr] },
          { label: 'Write the equation to find the missing numerator:', expectedAnswer: `${picked.num} / ${divisor} = ${picked.simpNum}`, acceptedAnswers: [`${picked.num} / ${divisor} = ${picked.simpNum}`, `${picked.num}/${divisor}=${picked.simpNum}`, String(picked.simpNum)] }
        ]
      };
    } else {
      const hideNum = getRandomInt(0, 1) === 0;
      answer = hideNum ? String(picked.simpNum) : String(picked.simpDen);
      acceptedAnswers = [answer];
      askText = hideNum
        ? `Find the missing number "?": ${picked.decStr} = ? / ${picked.simpDen}`
        : `Find the missing number "?": ${picked.decStr} = ${picked.simpNum} / ?`;
      solutionSteps = `Step 1: ${picked.decStr} = ${unsimpStr}.\\nStep 2: Divide numerator and denominator by ${divisor}: ${picked.simpNum}/${picked.simpDen}, so "?" = ${answer}.`;
      hint = `Write ${picked.decStr} over ${picked.den} and simplify.`;
      visualEngineObj = {
        componentToRender: 'DECIMAL_TO_FRACTION_BRIDGE',
        componentData: {
          wholePart: 0,
          decimalStr: picked.decStr,
          unsimplifiedNum: picked.num,
          unsimplifiedDen: picked.den,
          simplifiedNum: picked.simpNum,
          simplifiedDen: picked.simpDen,
          divisor,
          hiddenStages: [hideNum ? 'simplifiedNum' : 'simplifiedDen']
        }
      };
      if (isMCQ) {
        mcqData = buildFourUniqueOptions(answer, [
          { value: hideNum ? String(picked.simpDen) : String(picked.simpNum), defect: 'SWAPPED_NUM_DEN' },
          { value: String(Number(answer) + 2), defect: 'CARELESS_CALCULATION' },
          { value: String(divisor), defect: 'CONFUSED_WITH_DIVISOR' }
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
