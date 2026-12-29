import React, { useState, useEffect } from 'react';
import MathInput from '@/components/math/MathInput';

export default function MultiStepInput({ steps, onSubmit, disabled, level, feedback }) {
  const [answers, setAnswers] = useState({});
  const [instanceId] = useState(() => Math.random().toString(36).substring(2, 9));

  useEffect(() => {
    setAnswers({});
  }, [steps]);

  const handleChange = (index, value) => {
    setAnswers(prev => ({ ...prev, [index]: value }));
  };

  const handleKeyDown = (e, index) => {
    if (e.key === 'Enter') {
      // If last step, submit
      if (index === steps.length - 1) {
        handleSubmit();
      } else {
        // SAFARI CRASH PREVENTION (AIR GAP):
        // Force blur the active math-field BEFORE focusing the next one.
        // Safari interleaves direct focus swaps differently than Chrome, which causes MathLive to double-blur.
        // By severing the focus and adding a 50ms timeout, we create an "air gap" that allows 
        // Safari and MathLive to completely tear down the old focus state cleanly before the new focus begins.
        if (document.activeElement && document.activeElement.tagName.toLowerCase() === 'math-field') {
          try {
            document.activeElement.blur();
          } catch(err) {}
        }

        setTimeout(() => {
          const nextInput = document.getElementById(`multi-step-${instanceId}-${index + 1}`);
          if (nextInput) {
            nextInput.focus({ preventScroll: true });
          }
        }, 50);
      }
    }
  };

  const handleSubmit = () => {
    onSubmit(answers);
  };

  if (!steps || steps.length === 0) return null;

  return (
    <div className="space-y-4 w-full">
      {steps.map((step, index) => (
        <div key={index} className="flex flex-col bg-slate-50 p-6 rounded-3xl border-2 border-slate-100">
          <label className="text-sm font-black text-slate-500 uppercase tracking-widest mb-4">
            {step.stepLabel || step.label}
          </label>
          <MathInput
            id={`multi-step-${instanceId}-${index}`}
            value={answers[index] || ''}
            onChange={(val) => handleChange(index, val)}
            onEnter={() => handleKeyDown({ key: 'Enter' }, index)}
            disabled={disabled}
            autoFocus={index === 0}
            level={level}
          />
        </div>
      ))}
      <button 
        onClick={handleSubmit}
        disabled={disabled}
        className={`w-full py-6 mt-4 text-white rounded-3xl font-black text-xl transition-colors active:scale-95 disabled:opacity-50 ${
          feedback === 'correct'
            ? 'bg-green-500'
            : feedback === 'wrong'
              ? 'bg-rose-500'
              : 'bg-blue-600 hover:bg-blue-700'
        }`}
      >
        {feedback === 'correct' ? '✓ PERFECT FORM!' : feedback === 'wrong' ? '✕ ADJUSTING GRIP...' : 'SUBMIT ALL STEPS'}
      </button>
    </div>
  );
}
