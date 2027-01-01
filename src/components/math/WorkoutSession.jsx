"use client";

import { useState, useEffect, useTransition, useMemo, useCallback } from 'react';
import React from 'react';
import { motion, AnimatePresence, useDragControls } from 'framer-motion';
import { finalizeWorkoutAction, updateWorkoutProgressAction, saveAttemptAction } from '@/app/actions/workoutActions';
import { normalizeQuestionData, deriveVisualProps } from '@/lib/intelligence/workout-utils';
import VisualRenderer, { ESSENTIAL_VISUALS } from '@/components/math/VisualRenderer';
import GroupingWorkspace from '@/components/tools/GroupingWorkspace'; // Import the interactive tool
import BarModelWorkspace from '@/components/tools/BarModelWorkspace';
import MultiStepInput from '@/components/math/MultiStepInput'; // Multi-Step Input
import InteractiveBarBuilder, { ModelSolutionBarModel } from '@/components/math/InteractiveBarBuilder'; // Interactive Bar Builder
import MathInput from '@/components/math/MathInput'; // Advanced Math Input
import FractionText from '@/components/math/FractionText';
import confetti from 'canvas-confetti';

import ExamReviewBoard from '@/components/math/ExamReviewBoard';
import ScratchpadDrawer from '@/components/math/ScratchpadDrawer';

export default function WorkoutSession({ studentId, level, initialQuestions = [], initialIndex = 0, initialLog = [], title = "Daily Training Sequence", mode = "daily", subtopicId, isSandbox = false }) {
  const dragControls = useDragControls();
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [answersLog, setAnswersLog] = useState(initialLog);
  const [lastSubmittedAnswer, setLastSubmittedAnswer] = useState("");
  const [startTime, setStartTime] = useState(Date.now());
  const [attempts, setAttempts] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const [showSolution, setShowSolution] = useState(false);
  const [showBarModel, setShowBarModel] = useState(false);
  const [isToolOpen, setIsToolOpen] = useState(false);
  const [toolState, setToolState] = useState({});
  const [hasAutoOpened, setHasAutoOpened] = useState(false);
  const [feedback, setFeedback] = useState(null); // 'correct' | 'wrong'
  const [isPending, startTransition] = useTransition();
  const [summary, setSummary] = useState(null);
  const [singleInputAnswer, setSingleInputAnswer] = useState("");
  const [focusedOptionIndex, setFocusedOptionIndex] = useState(-1);
  const [isQuestionCompact, setIsQuestionCompact] = useState(false);
  const [isQuestionCollapsed, setIsQuestionCollapsed] = useState(false);
  const [isFinalizing, setIsFinalizing] = useState(false);
  const questionBlockRef = React.useRef(null);
  const handleAnswerRef = React.useRef(null);

  const isP1 = level === "Primary 1";
  
  const normalizedQuestion = useMemo(() => 
    normalizeQuestionData(initialQuestions[currentIndex]), 
  [currentIndex, initialQuestions]);

  const currentVisual = normalizedQuestion?.visualEngine?.componentToRender;
  
  const visualProps = useMemo(() => 
    deriveVisualProps(normalizedQuestion), 
  [normalizedQuestion]);

  const isTextAnswer = /[a-zA-Z]/.test(String(normalizedQuestion?.finalAnswer || ''));
  const isInteractiveBar = normalizedQuestion?.inputRequirement?.inputType === 'INTERACTIVE_BAR_BUILDER';

  // 🛡️ Universal Content Guard: Validates based on the presence of DATA, not component names.
  const hasVisualContent = useMemo(() => {
    if (
      !currentVisual || 
      currentVisual === "NONE" || 
      isInteractiveBar ||
      normalizedQuestion?.visualEngine?.hideVisual || 
      normalizedQuestion?.visualEngine?.componentData?.hideVisual || 
      normalizedQuestion?.modelData?.hideVisual
    ) return false;

    // 1. MODERN VISUALS (Picture Graphs, Ordinal Lines, etc.)
    const componentData = normalizedQuestion?.visualEngine?.componentData;
    if (componentData && Object.keys(componentData).length > 0) return true;

    // 2. STATIC VISUALS (Clocks, Shapes, Number Bonds)
    const modelData = normalizedQuestion?.modelData;
    if (modelData && Object.keys(modelData).length > 0) return true;

    // 3. LEGACY VISUALS (Counting Objects)
    if (visualProps && visualProps.totalItems > 0) return true;

    // If no data payloads exist, the AI hallucinated an empty visual.
    return false; 
  }, [currentVisual, visualProps, normalizedQuestion]);

  // 🛡️ Universal Essential Guard: Data-driven display timing.
  // Assumes visuals are essential parts of the question unless the database explicitly flags them as a scaffold/hint.
  const isEssential = (
    normalizedQuestion?.visualEngine?.isEssential !== false &&
    normalizedQuestion?.metadata?.isScaffold !== true
  ) && hasVisualContent;

  const hasValidatedToken = React.useRef(false);

  // 🛡️ Forward-Button & Deep-Link Guard
  useEffect(() => {
    if (hasValidatedToken.current) return;
    if (isSandbox) {
      hasValidatedToken.current = true;
      return;
    }
    
    if (sessionStorage.getItem('allow_workout') !== 'true') {
      console.warn("Unauthorized/Stale entry detected. Redirecting to dashboard.");
      window.location.replace('/math');
      return;
    }
    hasValidatedToken.current = true;
    // Consume the token immediately so a refresh/forward action kicks them out
    sessionStorage.removeItem('allow_workout');
  }, [isSandbox]);

  // Injecting Console Debugger
  useEffect(() => {
    if (!normalizedQuestion) return;
    console.group(`🔍 [WorkoutSession] Question ${currentIndex + 1} Logic Trace`);
    console.log("Question ID:", normalizedQuestion?.id);
    console.log("Topic:", normalizedQuestion?.topic);
    console.log("Subtopic:", normalizedQuestion?.subtopic);
    console.log("Difficulty:", normalizedQuestion?.difficulty);
    console.log("Type:", normalizedQuestion?.type);
    console.log("Visual Context:", visualProps);
    
    // Troubleshooting common failure points
    if (isNaN(visualProps.totalItems)) console.error("❌ ERROR: totalItems is NaN.");
    if (visualProps.totalItems === 10) console.warn("💡 INFO: totalItems is 10 (Standard or Fallback).");
    
    if (!currentVisual && isEssential) console.error("❌ ERROR: componentToRender is missing for an Essential Visual!");
    
    console.groupEnd();
  }, [currentIndex, normalizedQuestion, visualProps, currentVisual, isEssential]);

  // (Local storage resume logic removed: backend is now the source of truth)

  // Handle Rank Up Celebration
  useEffect(() => {
    if (summary && summary.rankUps?.length > 0) {
      confetti({
        particleCount: 150,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#3b82f6', '#10b981', '#f59e0b']
      });
    }
  }, [summary]);
  // --------------------------------------------------

  // --- TOOL AUTO-OPEN LOGIC ---
  useEffect(() => {
    // Reset for the new question
    setHasAutoOpened(false);
    setIsToolOpen(false);
  }, [currentIndex]);

  // --------------------------------------------------

  const moveToNext = useCallback((result) => {
    const nextIndex = currentIndex + 1;
    const newLog = [...answersLog, result];
    setAnswersLog(newLog);
    setAttempts(0);
    setStartTime(Date.now());
    setShowHint(false);
    setShowSolution(false);
    setShowBarModel(false);
    setFeedback(null);
    setHasAutoOpened(false);
    setToolState({});
    setSingleInputAnswer("");
    setFocusedOptionIndex(-1);

    // Part 2: Real-Time Saving & Persistence
    if (!isSandbox) {
      if (nextIndex < initialQuestions.length) {
        startTransition(async () => {
          try {
            await saveAttemptAction(studentId, result);
            await updateWorkoutProgressAction(studentId, { currentIndex: nextIndex, answersLog: newLog });
          } catch (e) { console.error("Real-time save failed:", e); }
        });
        setCurrentIndex(nextIndex);
      } else {
        // It's the last question, we must await the save BEFORE finalization
        setIsFinalizing(true);
        (async () => {
          let summaryData = null;
          try {
            await saveAttemptAction(studentId, result);
            const userTimeZone = typeof Intl !== 'undefined' ? Intl.DateTimeFormat().resolvedOptions().timeZone : 'Asia/Singapore';
            summaryData = await finalizeWorkoutAction(studentId, newLog, userTimeZone);
            await updateWorkoutProgressAction(studentId, null);
          } catch (e) {
            console.error("Finalization failed:", e);
          } finally {
            setTimeout(() => {
              setSummary(summaryData || { averageGrowth: 0, rankUps: [] });
              setIsFinalizing(false);
            }, 150);
          }
        })();
      }
    } else {
      if (nextIndex < initialQuestions.length) {
        setCurrentIndex(nextIndex);
      } else {
        setSummary({ averageGrowth: 0, rankUps: [] });
      }
    }
  }, [currentIndex, answersLog, initialQuestions.length, studentId]);

  const handleAnswer = async (submittedAnswer) => {
    try {
      if (window.mathVirtualKeyboard) {
        try { window.mathVirtualKeyboard.hide(); } catch(e) {}
      }
    } catch(e) {}
    
    // SAFARI CRASH PREVENTION (THE 150ms LIFE-SUPPORT YIELD):
    // If we process the state update immediately, React destroys the mathfield 
    // while Safari is still processing the blur event. MathLive crashes trying to 
    // run cleanup on a detached node. We force React to wait 150ms before updating 
    // the state, giving Safari and MathLive a safe, healthy DOM to finish tearing down!
    setTimeout(async () => {
      let isCorrect = false;

      const cleanString = (str) => {
      let s = String(str || '')
        .replace(/\\\s/g, ' ') // MathLive escaped spaces
        .replace(/\\quad/g, ' ') // MathLive quad space
        .replace(/\\qquad/g, ' ') // MathLive qquad space
        .replace(/\\[,;:!]/g, ' ') // MathLive thin/thick spaces
        .replace(/~/g, ' ') // MathLive tie/non-breaking space
        .replace(/\\displaystyle/g, '') // Strip display style
        .replace(/\\textstyle/g, '') // Strip text style
        .replace(/\\left/g, '') // Strip left
        .replace(/(?:(\d+)\s*)?\\[dt]?frac\s*(?:\{([^{}]+)\}|([a-zA-Z0-9]))\s*(?:\{([^{}]+)\}|([a-zA-Z0-9]))/g, (m, int, n1, n2, d1, d2) => {
          const num = (n1 || n2 || '').trim();
          const den = (d1 || d2 || '').trim();
          return int ? `${int} ${num}/${den}` : `${num}/${den}`;
        }) // Convert MathLive fractions (frac, dfrac, tfrac), including mixed numbers and single-token fractions
        .replace(/\\operatorname\{\\mathrm\{([^}]*)\}\}/g, '$1') // MathLive text wrappers
        .replace(/\\operatorname\{([^}]*)\}/g, '$1')
        .replace(/\\mathrm\{([^}]*)\}/g, '$1')
        .replace(/\\text(?:bf|it)?\{([^}]*)\}/g, '$1') // MathLive text wrappers (e.g. \text{cm})
        .replace(/\\mathbf\{([^}]*)\}/g, '$1')
        .replace(/\\mathit\{([^}]*)\}/g, '$1')
        .replace(/\^\{\\circ\}|\^\\circ|\\circ/g, '°') // Degrees
        .replace(/\^\{?2\}?/g, '²') // Powers of 2 (e.g. ^2, ^{2})
        .replace(/\^\{?3\}?/g, '³') // Powers of 3 (e.g. ^3, ^{3})
        .replace(/[{}]/g, '') // Strip remaining LaTeX grouping braces
        .replace(/\\times/g, '*') // Normalize multiplication
        .replace(/×/g, '*') // Normalize unicode cross
        .replace(/\\div/g, '/') // Normalize division
        .replace(/÷/g, '/') // Normalize unicode divide
        .replace(/\\cdot/g, '*') // Normalize multiplication dot
        .replace(/(?<=\d)\s*[xX]\s*(?=\d)/g, '*') // Normalize letter x used as multiplication between numbers
        .replace(/^\s*[xX]\s*$/g, '*') // Normalize standalone x as multiplication symbol
        .replace(/\\colon/g, ':') // Normalize MathLive colon (used for time/ratios)
        .replace(/[\u200B-\u200D\uFEFF]/g, '') // Strip zero-width invisible characters
        .replace(/’/g, "'") // Normalize typographic apostrophes from MathInput bypass
        .replace(/\\ell\b/g, 'l') // Normalize LaTeX cursive ell for litres
        .replace(/\\/g, '') // Any remaining latex slashes
        .toLowerCase();

      // 1. Protect and standardize place values, money, and conjunctions first
      s = s.replace(/\band\b/g, '');
      s = s.replace(/,/g, '');
      s = s.replace(/(\d)\s*ten(?=[^a-z]|$)/gi, '$1tens');
      s = s.replace(/\bten\b/g, 'tens');
      s = s.replace(/(\d)\s*one(?=[^a-z]|$)/gi, '$1ones');
      s = s.replace(/\bone\b/g, 'ones');

      // Money normalization
      s = s.replace(/\bdollars?\b/g, '$');
      s = s.replace(/\bcents?\b/g, 'c');
      s = s.replace(/¢/g, 'c');
      s = s.replace(/(\d+)\s*\$/g, '$$$1'); // e.g. 2$ -> $2

      // Length, Mass, Volume & Unit Normalization
      s = s.replace(/ℓ/g, 'l');
      s = s.replace(/\b(?:litres?|liters?)\b/g, 'l');
      s = s.replace(/\b(?:millilitres?|milliliters?)\b/g, 'ml');
      s = s.replace(/\b(?:kilometres?|kilometers?)\b/g, 'km');
      s = s.replace(/\b(?:centimetres?|centimeters?)\b/g, 'cm');
      s = s.replace(/\b(?:millimetres?|millimeters?)\b/g, 'mm');
      s = s.replace(/\b(?:metres?|meters?)\b/g, 'm');
      s = s.replace(/\b(?:kilograms?)\b/g, 'kg');
      s = s.replace(/\b(?:grams?)\b/g, 'g');

      // Area & Volume Unit Normalization
      s = s.replace(/\b(?:sq\.?\s*cm|square\s*(?:cm|centimet(?:er|re)s?))\b/g, 'cm²');
      s = s.replace(/cm\s*2\b/g, 'cm²');
      s = s.replace(/cm2\b/g, 'cm²');
      s = s.replace(/cm\s*²/g, 'cm²');

      s = s.replace(/\b(?:sq\.?\s*m|square\s*(?:m|met(?:er|re)s?))\b/g, 'm²');
      s = s.replace(/m\s*2\b/g, 'm²');
      s = s.replace(/m2\b/g, 'm²');
      s = s.replace(/m\s*²/g, 'm²');

      s = s.replace(/\b(?:sq\.?\s*km|square\s*(?:km|kilomet(?:er|re)s?))\b/g, 'km²');
      s = s.replace(/km\s*2\b/g, 'km²');
      s = s.replace(/km2\b/g, 'km²');
      s = s.replace(/km\s*²/g, 'km²');

      s = s.replace(/\b(?:sq\.?\s*mm|square\s*(?:mm|millimet(?:er|re)s?))\b/g, 'mm²');
      s = s.replace(/mm\s*2\b/g, 'mm²');
      s = s.replace(/mm2\b/g, 'mm²');
      s = s.replace(/mm\s*²/g, 'mm²');

      s = s.replace(/\b(?:cu\.?\s*cm|cubic\s*(?:cm|centimet(?:er|re)s?))\b/g, 'cm³');
      s = s.replace(/cm\s*3\b/g, 'cm³');
      s = s.replace(/cm3\b/g, 'cm³');
      s = s.replace(/cm\s*³/g, 'cm³');

      s = s.replace(/\b(?:cu\.?\s*m|cubic\s*(?:m|met(?:er|re)s?))\b/g, 'm³');
      s = s.replace(/m\s*3\b/g, 'm³');
      s = s.replace(/m3\b/g, 'm³');
      s = s.replace(/m\s*³/g, 'm³');

      // 2. Map English word numbers to digits for robust grading (e.g. fourth -> 4th)
      const wordMap = {
        'first': '1st', 'second': '2nd', 'third': '3rd', 'fourth': '4th',
        'fifth': '5th', 'sixth': '6th', 'seventh': '7th', 'eighth': '8th',
        'ninth': '9th', 'tenth': '10th', 'eleventh': '11th', 'twelfth': '12th',
        // Note: 'one' and 'ten' are intentionally omitted to protect "ones" and "tens" place values
        'two': '2', 'three': '3', 'four': '4', 'five': '5',
        'six': '6', 'seven': '7', 'eight': '8', 'nine': '9',
        'eleven': '11', 'twelve': '12'
      };

      Object.keys(wordMap).forEach(key => {
        s = s.replace(new RegExp(`\\b${key}\\b`, 'g'), wordMap[key]);
      });

      const finalStr = s.replace(/\s+/g, ''); // Finally, strip ALL spaces for resilient math grading
      console.log(`[cleanString] input: "${str}" -> output: "${finalStr}"`);
      return finalStr;
    };

    // Handle array of answers from MultiStepInput
    if (typeof submittedAnswer === 'object' && submittedAnswer !== null && !Array.isArray(submittedAnswer)) {
      const steps = normalizedQuestion.inputRequirement?.steps || [];
      const altSteps = normalizedQuestion.inputRequirement?.alternativeSteps || 
        normalizedQuestion.inputRequirement?.barBuilderConfig?.comparisonSteps || [];

      const checkMatch = (targetSteps) => {
        if (!targetSteps || targetSteps.length === 0) return false;
        let allMatch = true;
        for (let i = 0; i < targetSteps.length; i++) {
          const studentVal = cleanString(submittedAnswer[i]);
          const expectedVal = cleanString(targetSteps[i].expectedAnswer);
          const acceptedVals = targetSteps[i].acceptedAnswers ? targetSteps[i].acceptedAnswers.map(a => cleanString(a)) : [];
          if (studentVal !== expectedVal && !acceptedVals.includes(studentVal)) {
            allMatch = false;
            break;
          }
        }
        if (allMatch) return true;

        // Permutation check for intermediate steps (e.g. step 0 and step 1 swapped)
        if (targetSteps.length >= 3) {
          const finalIndex = targetSteps.length - 1;
          const studentFinal = cleanString(submittedAnswer[finalIndex]);
          const expFinal = cleanString(targetSteps[finalIndex].expectedAnswer);
          const accFinal = targetSteps[finalIndex].acceptedAnswers ? targetSteps[finalIndex].acceptedAnswers.map(a => cleanString(a)) : [];
          if (studentFinal === expFinal || accFinal.includes(studentFinal)) {
            if (targetSteps.length === 4) {
              const s0 = cleanString(submittedAnswer[0]);
              const s1 = cleanString(submittedAnswer[1]);
              const s2 = cleanString(submittedAnswer[2]);

              const matchStep = (sVal, stepObj) => {
                const exp = cleanString(stepObj.expectedAnswer);
                const acc = (stepObj.acceptedAnswers || []).map(a => cleanString(a));
                return sVal === exp || acc.includes(sVal);
              };

              if (matchStep(s0, targetSteps[1]) && matchStep(s1, targetSteps[0]) && matchStep(s2, targetSteps[2])) {
                return true;
              }
            }
          }
        }
        return false;
      };

      isCorrect = checkMatch(steps) || checkMatch(altSteps);

      // If fast-path fails, call AI multi-step grader
      if (!isCorrect) {
        try {
          const res = await fetch('/api/grade-multi-step', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              studentAnswers: submittedAnswer,
              expectedSteps: steps,
              questionText: normalizedQuestion.question,
              level: normalizedQuestion.level || level || 'Primary 4',
              finalAnswer: normalizedQuestion.finalAnswer
            })
          });
          if (res.ok) {
            const data = await res.json();
            isCorrect = data.isCorrect;
          }
        } catch (e) {
          console.error("Multi-step AI grading failed", e);
        }
      }



      // Serialize answer for logs
      submittedAnswer = JSON.stringify(submittedAnswer);
    } else {
      let studentAns = cleanString(submittedAnswer);
      let realAns = cleanString(normalizedQuestion.finalAnswer);
      let accepted = (normalizedQuestion.inputRequirement?.acceptedAnswers || normalizedQuestion.acceptedAnswers || []).map(a => cleanString(a));
      
      // Custom grader for Grid Lines to handle swapped points or reordered lines
      if (normalizedQuestion.inputRequirement?.inputType === 'INTERACTIVE_GRID') {
        const normalizeLines = (linesString) => {
          try {
            const lines = JSON.parse(linesString);
            if (!Array.isArray(lines)) return linesString;
            const normalized = lines.map(line => {
              if (!line.start || !line.end) return line;
              const [x1, y1] = line.start;
              const [x2, y2] = line.end;
              if (x1 > x2 || (x1 === x2 && y1 > y2)) {
                return { start: [x2, y2], end: [x1, y1] };
              }
              return { start: [x1, y1], end: [x2, y2] };
            });
            normalized.sort((a, b) => {
              if (a.start[0] !== b.start[0]) return a.start[0] - b.start[0];
              if (a.start[1] !== b.start[1]) return a.start[1] - b.start[1];
              if (a.end[0] !== b.end[0]) return a.end[0] - b.end[0];
              return a.end[1] - b.end[1];
            });
            return JSON.stringify(normalized);
          } catch (e) {
            return linesString;
          }
        };
        
        studentAns = normalizeLines(submittedAnswer);
        realAns = normalizeLines(normalizedQuestion.finalAnswer);
        accepted = (normalizedQuestion.inputRequirement?.acceptedAnswers || normalizedQuestion.acceptedAnswers || []).map(normalizeLines);
      }
      
      console.log('🚨 [WorkoutSession Grading Debug] raw submittedAnswer:', submittedAnswer);
      console.log('🚨 [WorkoutSession Grading Debug] studentAns (cleaned/normalized):', `"${studentAns}"`);
      console.log('🚨 [WorkoutSession Grading Debug] realAns (cleaned/normalized):', `"${realAns}"`);
      console.log('🚨 [WorkoutSession Grading Debug] accepted (cleaned/normalized):', accepted);
      
      isCorrect = studentAns === realAns || accepted.includes(studentAns);
      
      // Resilient unit matching: If student entered only the number (e.g. 34 instead of 34cm²), or vice versa
      if (!isCorrect) {
        const unitRegex = /(?:cm²|m²|km²|mm²|cm³|m³|cm|m|km|g|kg|ml|l|°|\$|¢|c)$/;
        const stripUnits = (val) => val.replace(/^\$/, '').replace(unitRegex, '');
        const getUnit = (full, bare) => full.startsWith('$') ? '$' : full.slice(bare.length);
        const studentBare = stripUnits(studentAns);
        const realBare = stripUnits(realAns);
        if (studentBare === realBare && studentBare !== '' && /^\d+(?:\.\d+)?$/.test(studentBare)) {
          const studentUnit = getUnit(studentAns, studentBare);
          const realUnit = getUnit(realAns, realBare);
          if (!studentUnit || !realUnit || studentUnit === realUnit) {
            isCorrect = true;
          }
        }

        // Resilient compound unit matching (e.g. "2l500ml" vs "2l500")
        const compoundMatch = realAns.match(/^(\d+)(km|kg|l)(\d+)(m|g|ml)$/);
        if (compoundMatch) {
          const [, bigVal, bigUnit, smallVal, smallUnit] = compoundMatch;
          if (studentAns === `${bigVal}${bigUnit}${smallVal}`) {
            isCorrect = true;
          }
        }
      }

      // Place value numerical equivalence fallback (e.g. "3 tens 3 ones" <=> 33)
      if (!isCorrect) {
        const parsePlaceValue = (str) => {
          if (!str || typeof str !== 'string') return null;
          const valStr = str.replace(/[{}\\]/g, '').replace(/,/g, '').trim().toLowerCase();
          const hasPlaceWords = /\b(?:thousands?|hundreds?|tens?|ones?)\b/.test(valStr) || /(?:thousands?|hundreds?|tens?|ones?)/.test(valStr);
          const isPureNumber = /^\d+$/.test(valStr);
          if (!hasPlaceWords && !isPureNumber) return null;
          if (isPureNumber) return parseInt(valStr, 10);

          const m = valStr.match(/^(?:(\d+)\s*thousands?)?\s*(?:(\d+)\s*hundreds?)?\s*(?:(\d+)\s*tens?)?\s*(?:and\s*)?(?:(\d+)\s*ones?)?$/);
          if (m && (m[1] !== undefined || m[2] !== undefined || m[3] !== undefined || m[4] !== undefined)) {
            const thousands = m[1] ? parseInt(m[1], 10) : 0;
            const hundreds = m[2] ? parseInt(m[2], 10) : 0;
            const tens = m[3] ? parseInt(m[3], 10) : 0;
            const ones = m[4] ? parseInt(m[4], 10) : 0;
            return thousands * 1000 + hundreds * 100 + tens * 10 + ones;
          }
          return null;
        };

        const studentHasWords = /\b(?:thousands?|hundreds?|tens?|ones?)\b/i.test(submittedAnswer || '') || /(?:thousands?|hundreds?|tens?|ones?)/i.test(studentAns || '');
        const realHasWords = /\b(?:thousands?|hundreds?|tens?|ones?)\b/i.test(normalizedQuestion.finalAnswer || '') || /(?:thousands?|hundreds?|tens?|ones?)/i.test(realAns || '');
        if (studentHasWords || realHasWords) {
          const studentVal = parsePlaceValue(submittedAnswer) ?? parsePlaceValue(studentAns);
          const realVal = parsePlaceValue(normalizedQuestion.finalAnswer) ?? parsePlaceValue(realAns);
          if (studentVal !== null && realVal !== null && studentVal === realVal) {
            isCorrect = true;
          } else if (studentVal !== null) {
            const acceptedList = normalizedQuestion.inputRequirement?.acceptedAnswers || normalizedQuestion.acceptedAnswers || [];
            for (const acc of acceptedList) {
              const accVal = parsePlaceValue(acc) ?? parsePlaceValue(cleanString(acc));
              if (accVal !== null && studentVal === accVal) {
                isCorrect = true;
                break;
              }
            }
          }
        }
      }

      // Legacy fallback for old questions where the LLM generated the letter "x" for multiplication
      if (!isCorrect && ((realAns === 'x' && studentAns === '*') || (realAns === '*' && studentAns === 'x'))) {
        isCorrect = true;
      }
    }

    // STRICT VISUAL MARKING VALIDATION
    // For MCQ questions, evaluation is always purely based on the option selected (bypassing canvas drawing validation)
    const isMCQQuestion = normalizedQuestion.inputRequirement?.inputType === 'MCQ_BUTTONS' || 
      (normalizedQuestion.options && normalizedQuestion.options.length > 0 && normalizedQuestion.inputRequirement?.inputType !== 'MULTI_STEP_INPUT');
    if (isCorrect && !isMCQQuestion && normalizedQuestion.visualEngine?.componentToRender === 'LINE_AND_POLYGON') {
      if (window.__polygonMarkingsValid === false) {
        isCorrect = false;
      }
    }

    if (isCorrect) {
      setFeedback('correct');
      const result = {
        questionId: normalizedQuestion.id,
        subTopicId: normalizedQuestion.subtopic || "",
        topicId: normalizedQuestion.topic,
        level: normalizedQuestion.level,
        subject: normalizedQuestion.subject,
        isCorrect: attempts === 0, // Mastery is only "Success" if gotten right on the 1st try
        assistedCorrect: attempts > 0,
        actualCorrect: true,
        studentAnswer: submittedAnswer,
        attempts: attempts + 1,
        timeSpent: Math.floor((Date.now() - startTime) / 1000)
      };

      setTimeout(() => {
        try {
          const allMathFields = document.querySelectorAll('math-field');
          allMathFields.forEach((mf) => {
            try {
              mf.dispatchEvent(new Event('blur', { bubbles: false }));
              mf.dispatchEvent(new Event('focusout', { bubbles: true }));
              mf.blur(); 
            } catch(e) {}
          });
        } catch(e) {}
        moveToNext(result);
      }, 1500);
    } else {
      setLastSubmittedAnswer(submittedAnswer);
      setFeedback('wrong');
      const nextAttempt = attempts + 1;
      setAttempts(nextAttempt);

      if (nextAttempt === 1) {
        // STRIKE 1: Show conceptual hint
        setShowHint(true);
        if (isP1) setShowBarModel(true);
        
        // Automatically open the grouping tool for relevant question types
        if (!hasAutoOpened && ['COUNTING_OBJECTS', 'EQUAL_GROUPS', 'GROUPING_WORKSPACE'].includes(currentVisual)) {
          setIsToolOpen(true);
          setHasAutoOpened(true);
        }
        
        setTimeout(() => setFeedback(null), 1500);
      } else {
        // STRIKE 2: Reveal solution and block further input
        try {
          const allMathFields = document.querySelectorAll('math-field');
          allMathFields.forEach((mf) => {
            try {
              mf.dispatchEvent(new Event('blur', { bubbles: false }));
              mf.dispatchEvent(new Event('focusout', { bubbles: true }));
              mf.blur(); 
            } catch(e) {}
          });
        } catch(e) {}
        
        setShowHint(false);
        setShowSolution(true);
        setFeedback('solution_revealed');
      }
    }
    }, 150); // END SAFARI LIFE-SUPPORT YIELD
  };

  handleAnswerRef.current = handleAnswer;

  useEffect(() => {
    const isMCQ = normalizedQuestion?.options && normalizedQuestion.options.length > 0 && normalizedQuestion.inputRequirement?.inputType !== 'INTERACTIVE_GRID';
    if (!isMCQ || feedback === 'correct' || feedback === 'solution_revealed' || isToolOpen) return;

    const handleKeyDown = (e) => {
      const numOptions = normalizedQuestion.options.length;
      
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        setFocusedOptionIndex(prev => prev < numOptions - 1 ? prev + 1 : 0);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        setFocusedOptionIndex(prev => prev > 0 ? prev - 1 : numOptions - 1);
      } else if (e.key === 'Enter' && focusedOptionIndex >= 0 && focusedOptionIndex < numOptions) {
        e.preventDefault();
        const opt = normalizedQuestion.options[focusedOptionIndex];
        if (handleAnswerRef.current) {
          handleAnswerRef.current(opt.replace(/^[A-D]:\s*/, '').trim());
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [normalizedQuestion, feedback, isToolOpen, focusedOptionIndex]);

  useEffect(() => {
    setIsQuestionCompact(false);
    setIsQuestionCollapsed(false);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [currentIndex]);

  useEffect(() => {
    const handleScroll = () => {
      const el = questionBlockRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      setIsQuestionCompact(prev => {
        if (!prev && rect.bottom < 120) return true;
        if (prev && rect.bottom > 180) return false;
        return prev;
      });
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  if (summary) {
    return (
      <ExamReviewBoard 
        summary={summary} 
        initialQuestions={initialQuestions} 
        answersLog={answersLog} 
        mode={mode}
      />
    );
  }

  if (isFinalizing) {
    return (
      <div className="max-w-4xl mx-auto p-12 text-center space-y-6 bg-white dark:bg-slate-900 border-4 border-slate-50 dark:border-slate-800 rounded-[3rem] shadow-xl">
        <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto" />
        <h2 className="text-2xl font-black text-slate-900 dark:text-white">Calculating Your Results...</h2>
        <p className="text-slate-400 font-medium">Saving your workout progress.</p>
      </div>
    );
  }

  // Safety Catch for empty workouts or loading errors
  if (!normalizedQuestion) {
    return (
      <div className="max-w-4xl mx-auto p-12 text-center space-y-8 bg-white dark:bg-slate-900 border-4 border-slate-50 dark:border-slate-800 rounded-[3rem] shadow-xl">
        <div className="text-4xl mb-4">🏋️</div>
        <h2 className="text-2xl font-black text-slate-900 dark:text-white">Arena Empty</h2>
        <p className="text-slate-400">We couldn't find enough exercises for your current level.</p>
        <div className="flex gap-4 justify-center pt-4">
          <button onClick={() => window.location.reload()} className="px-8 py-3 bg-blue-600 text-white rounded-full font-black text-sm hover:bg-blue-700 transition-colors">↻ Retry Load</button>
          <button onClick={() => window.location.replace('/math')} className="px-8 py-3 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-full font-black text-sm hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors">Exit Arena</button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto p-3 sm:p-8 space-y-4 sm:space-y-8">
      {/* Floating Half-Size Question & Visual Banner when scrolled past top (out of document flow = zero bounce) */}
      {(isQuestionCompact || isQuestionCollapsed) && (
        <div className="fixed top-[4.75rem] left-0 right-0 z-30 px-3 sm:px-6 pointer-events-none">
          <div className="max-w-5xl mx-auto pointer-events-auto bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-2 border-blue-200 dark:border-slate-700 rounded-2xl px-3 py-2 shadow-xl">
            <div className="flex items-center justify-between gap-2 pb-1 mb-1 border-b border-slate-100 dark:border-slate-800">
              <span className="text-[10px] font-black uppercase tracking-wider text-blue-600 dark:text-blue-400">
                {isQuestionCollapsed ? 'Question Hidden' : 'Question (Scrollable)'}
              </span>
              <button
                type="button"
                onClick={() => setIsQuestionCollapsed(prev => !prev)}
                className="px-2.5 py-0.5 rounded-full text-[11px] font-black bg-blue-50 dark:bg-slate-800 text-blue-600 dark:text-blue-300 border border-blue-200 dark:border-slate-700 active:scale-95"
              >
                {isQuestionCollapsed ? '▼ Show Question' : '▲ Minimize'}
              </button>
            </div>
            {isQuestionCollapsed ? (
              <p className="text-xs font-bold text-slate-700 dark:text-slate-300 truncate">
                {normalizedQuestion.question}
              </p>
            ) : (
              <div className="max-h-[28vh] overflow-y-auto overscroll-contain space-y-2 pr-1">
                <p className="text-xs sm:text-base font-black text-slate-900 dark:text-white whitespace-pre-line leading-snug">
                  <FractionText text={normalizedQuestion.question} />
                </p>
                {!isInteractiveBar && (attempts > 0 || isEssential) && currentVisual && currentVisual !== "NONE" && hasVisualContent && (
                  <div className="w-full overflow-x-auto p-2 bg-white border-2 border-slate-900 rounded-xl">
                    <div style={{ zoom: 0.6 }} className="w-full block">
                      <VisualRenderer
                        type={currentVisual}
                        data={normalizedQuestion?.visualEngine?.componentData || {}}
                        modelData={normalizedQuestion.modelData}
                        visualProps={visualProps}
                        toolState={toolState}
                        setIsToolOpen={setIsToolOpen}
                        questionId={normalizedQuestion.id}
                        difficulty={normalizedQuestion.difficulty}
                        topic={normalizedQuestion.topic}
                        attempts={attempts}
                        onSubmitGrid={handleAnswer}
                        disabled={feedback === 'correct'}
                        hideCardStyles={true}
                      />
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Session Title Header */}
      <div className="flex flex-col mb-2 relative">
        <div className="absolute right-0 top-0 text-[10px] font-mono text-slate-300 dark:text-slate-600 select-all" title="Question ID">{normalizedQuestion.id}</div>
        <span className="text-[10px] font-black text-blue-500 uppercase tracking-[0.3em] block">
          Syllabus_Mode // {title.toUpperCase().replace(/\s/g, '_')}
        </span>
        <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tighter">{title}</h1>
      </div>

      <div className="flex justify-between items-center">
        <div className="flex gap-2">
          {initialQuestions.map((_, i) => (
            <div key={i} className={`h-2 w-8 rounded-full transition-colors ${i < currentIndex ? 'bg-green-500' : i === currentIndex ? 'bg-blue-500' : 'bg-slate-100 dark:bg-slate-800'}`} />
          ))}
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={currentIndex}
          initial={{ x: 20, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: -20, opacity: 0 }}
          className="bg-white dark:bg-slate-900 border-4 border-slate-50 dark:border-slate-800 rounded-3xl sm:rounded-[3rem] p-4 sm:p-12 space-y-5 sm:space-y-8 shadow-xl"
        >
          {/* Normal-flow Question & Visual (hidden in-place when overlay is active to prevent double-vision while preserving height) */}
          <div
            ref={questionBlockRef}
            className={`space-y-4 sm:space-y-6 transition-opacity duration-150 ${
              isQuestionCompact || isQuestionCollapsed ? 'opacity-0 pointer-events-none' : 'opacity-100'
            }`}
          >
            <h3 className="text-xl sm:text-3xl font-black text-slate-900 dark:text-white whitespace-pre-line">
              <FractionText text={normalizedQuestion.question} />
            </h3>
            {normalizedQuestion.inputRequirement?.inputType === 'MULTI_STEP_INPUT' && (
              <p className="text-slate-500 dark:text-slate-400 font-bold text-sm sm:text-lg">✏️ Write your working and final answer below.</p>
            )}

            {/* Robust Visual Engine - Guarded by Attempt count unless Essential */}
            {!isInteractiveBar && (attempts > 0 || isEssential) && currentVisual && currentVisual !== "NONE" && hasVisualContent && (
              <div className="mt-4 sm:mt-8 p-3 sm:p-8 bg-white border-4 border-slate-900 rounded-2xl sm:rounded-[2rem] shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] sm:shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] animate-in fade-in zoom-in-95 duration-500">
                <VisualRenderer 
                  type={currentVisual} 
                  data={normalizedQuestion?.visualEngine?.componentData || {}}
                  modelData={normalizedQuestion.modelData}
                  visualProps={visualProps}
                  toolState={toolState}
                  setIsToolOpen={setIsToolOpen}
                  questionId={normalizedQuestion.id}
                  difficulty={normalizedQuestion.difficulty}
                  topic={normalizedQuestion.topic}
                  attempts={attempts}
                  onSubmitGrid={handleAnswer}
                  disabled={feedback === 'correct'}
                  hideCardStyles={true}
                />
              </div>
            )}
          </div>

          {feedback !== 'solution_revealed' ? (
            normalizedQuestion.inputRequirement?.inputType === 'INTERACTIVE_BAR_BUILDER' ? (
              <div className="space-y-4">
                <InteractiveBarBuilder
                  key={`bar-builder-${currentIndex}`}
                  config={normalizedQuestion.inputRequirement?.barBuilderConfig}
                  steps={normalizedQuestion.inputRequirement?.steps}
                  onSubmit={handleAnswer}
                  onDefect={(defectRecord) => {
                    console.warn(`[BarBuilder Defect Logged]: ${defectRecord.defect} - ${defectRecord.errorMsg}`, defectRecord);
                  }}
                  disabled={feedback === 'correct'}
                  level={level}
                />
                {feedback && (
                  <div className={`p-5 rounded-2xl text-center font-black text-white ${feedback === 'correct' ? 'bg-green-500' : 'bg-rose-500'}`}>
                    {feedback === 'correct' ? '✓ PERFECT FORM!' : '✕ ADJUSTING GRIP...'}
                  </div>
                )}
              </div>
            ) : normalizedQuestion.inputRequirement?.inputType === 'MULTI_STEP_INPUT' && normalizedQuestion.inputRequirement?.steps ? (
              <MultiStepInput 
                key={`multi-${currentIndex}`}
                steps={normalizedQuestion.inputRequirement.steps} 
                onSubmit={handleAnswer} 
                disabled={feedback === 'correct'}
                level={level}
                feedback={feedback}
              />
            ) : normalizedQuestion.options && normalizedQuestion.options.length > 0 && normalizedQuestion.inputRequirement?.inputType !== 'INTERACTIVE_GRID' ? (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4">
                  {normalizedQuestion.options.map((opt, idx) => (
                      <button
                        key={idx}
                        disabled={feedback === 'correct'}
                        onClick={() => handleAnswer(opt.replace(/^[A-D]:\s*/, '').trim())}
                        onMouseMove={() => { if (focusedOptionIndex !== idx) setFocusedOptionIndex(idx) }}
                        className={`text-left p-6 border-4 rounded-2xl text-xl font-black transition-all active:scale-95 disabled:opacity-50 text-slate-900 dark:text-slate-100 ${focusedOptionIndex === idx ? 'border-slate-900 dark:border-blue-400 ring-4 ring-blue-200 dark:ring-blue-500/30 bg-slate-50 dark:bg-slate-800 scale-[1.02]' : 'border-slate-200 dark:border-slate-700 dark:bg-slate-800/40'}`}
                      >
                      <span className="inline-block w-8 h-8 rounded-full border-2 border-slate-900 dark:border-slate-400 text-center leading-7 mr-4 text-sm">{['A','B','C','D'][idx] || idx + 1}</span>
                      <FractionText text={opt.replace(/^[A-D]:\s*/, '')} />
                    </button>
                  ))}
                </div>
                {feedback && (
                  <div className={`p-5 rounded-2xl text-center font-black text-white ${feedback === 'correct' ? 'bg-green-500' : 'bg-rose-500'}`}>
                    {feedback === 'correct' ? '✓ PERFECT FORM!' : '✕ ADJUSTING GRIP...'}
                  </div>
                )}
              </div>
            ) : normalizedQuestion.inputRequirement?.inputType === 'INTERACTIVE_GRID' ? (
              feedback ? (
                <div className={`p-5 rounded-2xl text-center font-black text-white ${feedback === 'correct' ? 'bg-green-500' : 'bg-rose-500'}`}>
                  {feedback === 'correct' ? '✓ PERFECT FORM!' : '✕ ADJUSTING GRIP...'}
                </div>
              ) : null
            ) : (
              <div className="w-full max-w-md mx-auto space-y-4">
                <MathInput
                  key={`input-${currentIndex}`}
                  autoFocus
                  value={singleInputAnswer}
                  onChange={setSingleInputAnswer}
                  onEnter={() => handleAnswer(singleInputAnswer)}
                  disabled={feedback === 'correct'}
                  level={level}
                />
                <button
                  type="button"
                  onClick={() => handleAnswer(singleInputAnswer)}
                  disabled={feedback === 'correct'}
                  className={`w-full py-5 text-white rounded-2xl font-black text-lg transition-colors active:scale-95 disabled:opacity-50 ${
                    feedback === 'correct'
                      ? 'bg-green-500'
                      : feedback === 'wrong'
                        ? 'bg-rose-500'
                        : 'bg-blue-600 hover:bg-blue-700'
                  }`}
                >
                  {feedback === 'correct' ? '✓ PERFECT FORM!' : feedback === 'wrong' ? '✕ ADJUSTING GRIP...' : 'SUBMIT ANSWER'}
                </button>
              </div>
            )
          ) : (
            <button
              onClick={() => {
                const failedResult = {
                  questionId: normalizedQuestion.id,
                  subTopicId: normalizedQuestion.subtopic || "",
                  topicId: normalizedQuestion.topic,
                  level: normalizedQuestion.level,
                  subject: normalizedQuestion.subject,
                  isCorrect: false,
                  assistedCorrect: false,
                  actualCorrect: false,
                  studentAnswer: lastSubmittedAnswer,
                  attempts: attempts,
                  timeSpent: Math.floor((Date.now() - startTime) / 1000)
                };
                moveToNext(failedResult);
              }}
              className="w-full py-8 bg-slate-900 text-white rounded-3xl font-black text-2xl hover:bg-slate-800 transition-all active:scale-95"
            >
              NEXT REP →
            </button>
          )}

          {showHint && (
            <div className="p-6 bg-amber-50 rounded-2xl border-2 border-amber-200 animate-in fade-in slide-in-from-bottom-4">
              <p className="text-amber-900 font-bold text-sm">💡 HINT: <FractionText text={normalizedQuestion.hint || "Try counting carefully!"} /></p>
            </div>
          )}

          {feedback === 'solution_revealed' && (
            <div className="space-y-4">
              {normalizedQuestion.inputRequirement?.inputType === 'INTERACTIVE_BAR_BUILDER' && normalizedQuestion.inputRequirement?.barBuilderConfig && (
                <ModelSolutionBarModel config={normalizedQuestion.inputRequirement.barBuilderConfig} />
              )}
              <div className="p-6 bg-rose-50 rounded-2xl border-2 border-rose-200 animate-in zoom-in-95">
                <p className="text-rose-900 font-black text-xs uppercase tracking-widest mb-2">Form Check: Let's see the steps</p>
                <div 
                  className="text-slate-700 text-sm italic leading-relaxed whitespace-pre-wrap font-mono"
                  dangerouslySetInnerHTML={{ __html: normalizedQuestion.solution }}
                />
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      {/* Interactive Tool Modal Overlay */}
      <AnimatePresence>
        {isToolOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] pointer-events-none flex items-center justify-center p-4"
          >
            <motion.div 
              drag
              dragControls={dragControls}
              dragListener={false}
              dragMomentum={false}
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="bg-white rounded-[3rem] w-full max-w-5xl max-h-[90vh] overflow-hidden relative border-8 border-slate-200 shadow-[0_20px_50px_rgba(0,0,0,0.3)] pointer-events-auto flex flex-col"
            >
              <div 
                className="absolute top-0 left-0 w-full h-12 flex items-start justify-center pt-3 cursor-grab active:cursor-grabbing z-50 bg-white/80 backdrop-blur-sm"
                onPointerDown={(e) => dragControls.start(e)}
              >
                <div className="w-16 h-1.5 bg-slate-300 rounded-full" />
              </div>
              <button 
                onClick={() => setIsToolOpen(false)}
                className="absolute top-6 right-6 w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center font-black hover:bg-slate-200 z-50 text-xl"
              >
                ✕
              </button>
              <div className="p-12 pt-8 overflow-y-auto flex-1">
                {(() => {
                  let toolEngine = normalizedQuestion?.visualEngine;
                  if (toolEngine?.componentToRender === 'MULTI_COMPONENT') {
                    toolEngine = toolEngine.componentData?.components?.find(c => 
                      !c.componentData?.isStatic && 
                      ['BAR_MODEL', 'GROUPING_WORKSPACE', 'EQUAL_GROUPS', 'COUNTING_OBJECTS'].includes(c.componentToRender)
                    ) || toolEngine;
                  }
                  const activeType = toolEngine?.componentToRender;
                  const activeData = toolEngine?.componentData || {};
                  
                  if (activeType === 'BAR_MODEL') {
                    return (
                      <BarModelWorkspace
                        modelData={activeData}
                        initialState={toolState}
                        onClose={(newState) => {
                          if (newState) setToolState(newState);
                          setIsToolOpen(false);
                        }}
                      />
                    );
                  } else {
                    const toolProps = deriveVisualProps({ visualEngine: toolEngine, modelData: normalizedQuestion.modelData });
                    return (
                      <GroupingWorkspace
                        modelData={activeData}
                        onClose={() => setIsToolOpen(false)}
                        questionId={normalizedQuestion.id}
                        difficulty={normalizedQuestion.difficulty}
                        mode={toolProps.mode}
                        totalItems={toolProps.totalItems}
                        icon={toolProps.icon}
                        expectedGroups={toolProps.expectedGroups}
                        targetGroupSize={toolProps.targetSize}
                        showTargetSize={normalizedQuestion.topic !== 'Division'}
                      />
                    );
                  }
                })()}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 4. Slide-Out Math Scratchpad for iPad & Desktop */}
      <ScratchpadDrawer questionId={normalizedQuestion?.id} />
    </div>
  );
}