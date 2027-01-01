'use client';

import React, { useEffect, useRef, useState } from 'react';

// Registering the custom element for TypeScript validation
declare global {
  namespace JSX {
    interface IntrinsicElements {
      'math-field': React.DetailedHTMLProps<React.HTMLAttributes<HTMLElement>, HTMLElement> & {
        ref?: React.RefObject<any>;
        'menu-toggle-visibility'?: string;
        'virtual-keyboard-toggle-visibility'?: string;
        'math-virtual-keyboard-policy'?: string;
      };
    }
  }
}

interface MathInputProps {
  id?: string;
  name?: string;
  value: string;
  onChange: (value: string) => void;
  onEnter?: () => void;
  disabled?: boolean;
  autoFocus?: boolean;
  level?: string;
}

export default function MathInput({ id, name, value, onChange, onEnter, disabled = false, autoFocus = false, level = "Primary 1" }: MathInputProps) {
  const mfRef = useRef<any>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const isDesktop = typeof window !== 'undefined' ? (!window.matchMedia("(pointer: coarse)").matches && !('ontouchstart' in window)) : true;
  
  // Keep references to props so the initialization effect doesn't re-run
  // when the student types or the parent state updates.
  const onChangeRef = useRef(onChange);
  const onEnterRef = useRef(onEnter);

  useEffect(() => {
    onChangeRef.current = onChange;
    onEnterRef.current = onEnter;
  }, [onChange, onEnter]);

  // DIAGNOSTIC INJECTION FOR SAFARI BUG
  useEffect(() => {
    const handleGlobalError = (event: ErrorEvent) => {
       if (event.message && event.message.includes("this.mathfield.options")) {
          event.preventDefault(); // Stop the red error in the console
          event.stopImmediatePropagation(); // Stop Next.js Error Overlay from catching it!
          console.warn("🛡️ SAFARI CRASH INTERCEPTED & SUPPRESSED");
       }
    };
    
    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
       if (event.reason && event.reason.message && event.reason.message.includes("this.mathfield.options")) {
          event.preventDefault();
          console.warn("🛡️ SAFARI ASYNC CRASH INTERCEPTED");
       }
    };

    window.addEventListener('error', handleGlobalError, true); // USE CAPTURE PHASE!
    window.addEventListener('unhandledrejection', handleUnhandledRejection, true);
    
    return () => {
       window.removeEventListener('error', handleGlobalError, true);
       window.removeEventListener('unhandledrejection', handleUnhandledRejection, true);
    };
  }, []);

  useEffect(() => {
    let isMounted = true;
    if (typeof window !== 'undefined') {
      const configureMathLive = (mfClass: any) => {
        if (typeof mfClass === 'function') {
          // Point to local assets in /public/mathlive/
          mfClass.fontsDirectory = "/mathlive/fonts/";
          mfClass.soundsDirectory = "/mathlive/sounds/";
        }
      };

      // Check if MathLive is already loaded (e.g., from another component)
      const existingClass = (window as any).MathfieldElement;
      if (typeof existingClass === 'function') {
        configureMathLive(existingClass);
        setIsLoaded(true);
      } else {
        console.log('📦 [MathInput] Starting dynamic import of MathLive...');
        // @ts-ignore
        import('mathlive')
          .then((m) => {
            if (!isMounted) return;
            const mfClass = m.MathfieldElement || (window as any).MathfieldElement;
            configureMathLive(mfClass);
            setIsLoaded(true);
          })
          .catch((err) => {
            console.warn('⚠️ [MathInput] Local ChunkLoadError, attempting CDN fallback...', err);
            const script = document.createElement('script');
            script.src = 'https://unpkg.com/mathlive/dist/mathlive.min.js';
            script.onload = () => {
              if (!isMounted) return; // This fallback is no longer needed if fonts are local
              const mfClass = (window as any).MathfieldElement;
              configureMathLive(mfClass);
              setIsLoaded(true);
            };
            document.head.appendChild(script);
          });
      }
    }
    return () => {
      isMounted = false;
    };
  }, []);

  // Initialization effect for properties and event listeners
  useEffect(() => {
    if (!isLoaded || !mfRef.current) return;
    
    let isActive = true;
    let cleanupEvents: (() => void) | null = null;

    customElements.whenDefined('math-field').then(() => {
      if (!isActive || !mfRef.current) return;

      const currentMf = mfRef.current;
      console.log('🔍 [MathInput] Initializing custom element properties...');

    // Determine student grade level to customize keyboard
    const gradeLevel = parseInt((level || "Primary 1").replace(/\D/g, '')) || 1;

    const buildDesktopToolRows = () => {
      let toolKeys = [];
      if (gradeLevel >= 2) {
        toolKeys.push({ command: ["insert", "\\frac{#?}{#?}", { mode: "math" }], label: "a/b" });
        toolKeys.push({ command: ["insert", "#?\\frac{#?}{#?}", { mode: "math" }], label: "c a/b" });
        toolKeys.push({ command: "moveToPreviousChar", label: "◀", tooltip: "Move Left", class: "action font-black" });
        toolKeys.push({ command: "moveToNextChar", label: "▶", tooltip: "Move Right", class: "action font-black" });
        toolKeys.push({ command: "moveDown", label: "▼", tooltip: "Move to Denominator", class: "action font-black" });
        toolKeys.push({ command: "moveToNextPlaceholder", label: "⇥ Next", tooltip: "Next Box", class: "action font-black text-blue-600" });
      }
      if (gradeLevel >= 3) {
        toolKeys.push({ command: ["insert", "^{\\circ}", { mode: "math" }], label: "deg" });
        toolKeys.push({ command: ["insert", "\\text{cm}^2", { mode: "math" }], label: "cm²" });
        toolKeys.push({ command: ["insert", "\\text{m}^2", { mode: "math" }], label: "m²" });
      }
      if (gradeLevel >= 4) {
        toolKeys.push({ command: ["insert", "\\angle", { mode: "math" }], label: "angle" });
        toolKeys.push({ label: "<", command: ["insert", "<"] });
        toolKeys.push({ label: ">", command: ["insert", ">"] });
        toolKeys.push({ label: "(", command: ["insert", "("] });
        toolKeys.push({ label: ")", command: ["insert", ")"] });
      }
      if (gradeLevel >= 5) {
        toolKeys.push({ command: ["insert", "#?^{2}", { mode: "math" }], label: "x²" });
        toolKeys.push({ command: ["insert", "#?^{3}", { mode: "math" }], label: "x³" });
        toolKeys.push({ label: "%", command: ["insert", "\\%"] });
      }

      // Add common operators and currency at the end
      toolKeys.push(
        { label: "+", command: ["insert", "+"], class: "action font-black" },
        { label: "−", command: ["insert", "-"], class: "action font-black" },
        { command: ["insert", "\\times", { mode: "math" }], label: "×", class: "action font-black" },
        { command: ["insert", "\\div", { mode: "math" }], label: "÷", class: "action font-black" },
        { label: "$", command: ["insert", "\\$"], class: "action font-black text-emerald-600" },
        { label: "¢", command: ["insert", "¢"], class: "action font-black text-emerald-600" }
      );

      const rows = [toolKeys];
      return rows;
    };

    const buildLayoutRows = () => {
      let toolKeys = [];
      
      if (gradeLevel >= 2) {
        toolKeys.push({ command: ["insert", "\\frac{#?}{#?}", { mode: "math" }], label: "a/b" });
        toolKeys.push({ command: ["insert", "#?\\frac{#?}{#?}", { mode: "math" }], label: "c a/b" });
        toolKeys.push({ command: "moveToPreviousChar", label: "◀", tooltip: "Move Left", class: "action font-black" });
        toolKeys.push({ command: "moveToNextChar", label: "▶", tooltip: "Move Right", class: "action font-black" });
        toolKeys.push({ command: "moveDown", label: "▼", tooltip: "Move to Denominator", class: "action font-black" });
        toolKeys.push({ command: "moveToNextPlaceholder", label: "⇥ Next", tooltip: "Next Box", class: "action font-black text-blue-600" });
      }
      if (gradeLevel >= 3) {
        toolKeys.push({ command: ["insert", "^{\\circ}", { mode: "math" }], label: "deg" });
        toolKeys.push({ command: ["insert", "\\text{cm}^2", { mode: "math" }], label: "cm²" });
        toolKeys.push({ command: ["insert", "\\text{m}^2", { mode: "math" }], label: "m²" });
      }
      if (gradeLevel >= 4) {
        toolKeys.push({ command: ["insert", "\\angle", { mode: "math" }], label: "angle" });
        toolKeys.push({ label: "<", command: ["insert", "<"] });
        toolKeys.push({ label: ">", command: ["insert", ">"] });
        toolKeys.push({ label: "(", command: ["insert", "("] });
        toolKeys.push({ label: ")", command: ["insert", ")"] });
      }
      if (gradeLevel >= 5) {
        toolKeys.push({ command: ["insert", "#?^{2}", { mode: "math" }], label: "x²" });
        toolKeys.push({ command: ["insert", "#?^{3}", { mode: "math" }], label: "x³" });
        toolKeys.push({ label: "%", command: ["insert", "\\%"] });
      }

      const rows = [];
      
      // Chunk grade-specific toolKeys into rows of 6 to align with the 6-column grid below
      for (let i = 0; i < toolKeys.length; i += 6) {
        rows.push(toolKeys.slice(i, i + 6));
      }

      // 6x4 Clustered Layout:
      // Cols 1-3: Numeric cluster (7-8-9, 4-5-6, 1-2-3, 0 . ,)
      // Cols 4-5: Math operations cluster (+ -, × ÷, = :, ? space)
      // Col 6:    Actions & currency (⌫, $, ¢, ⏎)
      rows.push([
        { label: "7", command: ["insert", "7"] },
        { label: "8", command: ["insert", "8"] },
        { label: "9", command: ["insert", "9"] },
        { label: "+", command: ["insert", "+"], class: "action font-black" },
        { label: "−", command: ["insert", "-"], class: "action font-black" },
        { label: "⌫", command: ["deleteBackward"], class: "action font-black text-rose-500 bg-rose-50" }
      ]);

      rows.push([
        { label: "4", command: ["insert", "4"] },
        { label: "5", command: ["insert", "5"] },
        { label: "6", command: ["insert", "6"] },
        { command: ["insert", "\\times", { mode: "math" }], label: "×", class: "action font-black" },
        { command: ["insert", "\\div", { mode: "math" }], label: "÷", class: "action font-black" },
        { label: "$", command: ["insert", "\\$"], class: "action font-black text-emerald-600" }
      ]);

      rows.push([
        { label: "1", command: ["insert", "1"] },
        { label: "2", command: ["insert", "2"] },
        { label: "3", command: ["insert", "3"] },
        { label: "=", command: ["insert", "="], class: "action font-black text-blue-600" },
        { label: ":", command: ["insert", ":"], class: "action font-black" },
        { label: "¢", command: ["insert", "¢"], class: "action font-black text-emerald-600" }
      ]);

      rows.push([
        { label: "0", command: ["insert", "0"] },
        { label: ".", command: ["insert", "."] },
        { label: ",", command: ["insert", ","] },
        { label: "?", command: ["insert", "?"] },
        { label: "␣", command: ["insert", "~"], tooltip: "Space", class: "action font-black" },
        { label: "⏎", command: ["insert", "\\Omega"], class: "action font-black text-white bg-blue-600" }
      ]);

      return rows;
    };

    const buildWordsLayoutRows = () => {
      return [
        [
          { label: "1", command: ["insert", "1"] }, { label: "2", command: ["insert", "2"] }, { label: "3", command: ["insert", "3"] },
          { label: "4", command: ["insert", "4"] }, { label: "5", command: ["insert", "5"] }, { label: "6", command: ["insert", "6"] },
          { label: "7", command: ["insert", "7"] }, { label: "8", command: ["insert", "8"] }, { label: "9", command: ["insert", "9"] },
          { label: "0", command: ["insert", "0"] }
        ],
        [
          { label: "q", command: ["insert", "q"] }, { label: "w", command: ["insert", "w"] }, { label: "e", command: ["insert", "e"] },
          { label: "r", command: ["insert", "r"] }, { label: "t", command: ["insert", "t"] }, { label: "y", command: ["insert", "y"] },
          { label: "u", command: ["insert", "u"] }, { label: "i", command: ["insert", "i"] }, { label: "o", command: ["insert", "o"] },
          { label: "p", command: ["insert", "p"] }
        ],
        [
          { label: "a", command: ["insert", "a"] }, { label: "s", command: ["insert", "s"] }, { label: "d", command: ["insert", "d"] },
          { label: "f", command: ["insert", "f"] }, { label: "g", command: ["insert", "g"] }, { label: "h", command: ["insert", "h"] },
          { label: "j", command: ["insert", "j"] }, { label: "k", command: ["insert", "k"] }, { label: "l", command: ["insert", "l"] },
          { label: "'", command: ["insert", "’"], class: "font-black text-emerald-600" } 
        ],
        [
          { label: "z", command: ["insert", "z"] }, { label: "x", command: ["insert", "x"] }, { label: "c", command: ["insert", "c"] },
          { label: "v", command: ["insert", "v"] }, { label: "b", command: ["insert", "b"] }, { label: "n", command: ["insert", "n"] },
          { label: "m", command: ["insert", "m"] }, { label: ",", command: ["insert", ","] }, { label: ".", command: ["insert", "."] },
          { label: "⌫", command: ["deleteBackward"], class: "action font-black text-rose-500 bg-rose-50" }
        ],
        [
          { label: "?", command: ["insert", "?"], width: 1 },
          { label: ":", command: ["insert", ":"], width: 1 },
          { label: "space", command: ["insert", "~"], width: 5 },
          { label: "⏎", command: ["insert", "\\Omega"], class: "action font-black text-white bg-blue-600", width: 3 }
        ]
      ];
    };

    const mvk = (window as any).mathVirtualKeyboard;
    if (mvk && !(mvk as any).__layoutsConfigured) {
      (mvk as any).__layoutsConfigured = true;
      mvk.keypressSound = null; // Disable the missing click sounds that cause 404s
      
      if (isDesktop) {
        mvk.layouts = [
          {
            name: "desktop-math-tools",
            label: "Tools",
            tooltip: "Math Tools",
            rows: buildDesktopToolRows()
          }
        ];
      } else {
        mvk.layouts = [
          {
            name: "moe-math",
            label: "123",
            tooltip: "MOE Primary Math Layout",
            rows: buildLayoutRows()
          },
          {
            name: "moe-words",
            label: "abc",
            tooltip: "MOE Primary Words Layout",
            rows: buildWordsLayoutRows()
          },
          {
            name: "hide-kbd",
            label: "▼",
            tooltip: "Hide Keyboard",
            rows: []
          }
        ];
      }
    }

    // MathLive's connectedCallback might be pending in the microtask queue.
    // We must wait for the next frame to safely apply configurations.
    requestAnimationFrame(() => {
      if (!isActive || !mfRef.current) return;
      
      const mfe = mfRef.current;
      
      try {
          mfe.menuToggleVisibility = "hidden";
          mfe.virtualKeyboardToggleVisibility = "hidden";
          mfe.mathVirtualKeyboardPolicy = "manual";
          mfe.readOnly = disabled;
          mfe.letterShapeStyle = "upright";
          mfe.smartMode = false;
          mfe.defaultMode = "math";
          mfe.smartFence = false;
          mfe.mathModeSpace = "~";
          mfe.popoverPolicy = "none";
          // Prevent MathLive from auto-scrolling the viewport when moving between numerator/denominator
          mfe.onScrollIntoView = () => {};
          (mfe as any).setOptions?.({ onScrollIntoView: () => {} });
          (mfe as any).scrollIntoView = () => {};
          
          try {
            mfe.keypressSound = "none";
            mfe.plonkSound = "none";
          } catch(e) {}
        
        mfe.macros = {
          ...mfe.macros,
          cm2: '{cm}^2',
          m2: '{m}^2',
          kg: '\\text{kg}',
          ml: '\\text{ml}',
          "m/s": '\\text{m/s}',
        };
        mfe.inlineShortcuts = {
          '*': '\\times',
          '/': '\\div',
          "'": "’"
        };
        
        if (mfe.keybindings) {
          mfe.keybindings = mfe.keybindings.filter((kb: any) => kb.key !== 'tab' && kb.key !== 'shift+[Tab]' && kb.key !== '[Tab]');
        }
        
        // MathLive < 0.94 compat
        if (mfe.mathModeInlineShortcuts !== undefined) {
           mfe.mathModeInlineShortcuts = { '*': '\\times', '/': '\\div', "'": "’" };
        }
      } catch (e) {
        console.warn("Could not apply configurations early, retrying safely", e);
      }

      if ((window as any).mathVirtualKeyboard) {
        (window as any).mathVirtualKeyboard.plonkSound = null;
        (window as any).mathVirtualKeyboard.keypressSound = null;
      }

      try {
        if (mfe.value !== value) {
          mfe.value = value || "";
        }
      } catch (e) {}
    });

    const onInputEvent = (e: Event) => {
      const target = e.target as any;
      let newValue = target?.value || target?.getValue?.() || "";
      
      if (newValue.includes('\\Omega')) {
        newValue = newValue.replace(/\\Omega/g, '').trim();
        target.value = newValue;
        if (onEnterRef.current) {
          onEnterRef.current();
        }
        return;
      }
      
      // Use the ref to check against the latest value to avoid stale closure issues
      if (newValue === mfRef.current?.value && newValue === value) return;

      console.log('🎹 [MathInput] Event detected. New value:', newValue);
      onChangeRef.current(newValue);
    };

    const onKeyDownEvent = (e: any) => {
      // Submit on Enter
      if (e.key === 'Enter' && onEnterRef.current) {
        e.preventDefault();
        e.stopPropagation();
        onEnterRef.current();
        return;
      }
    };

    const onCommitEvent = (e: Event) => {
      const activeTagName = document.activeElement?.tagName.toLowerCase();
      const isFocused = 
        document.activeElement === currentMf || 
        currentMf.contains(document.activeElement) ||
        (currentMf.shadowRoot && currentMf.shadowRoot.activeElement !== null) ||
        activeTagName === 'math-virtual-keyboard' ||
        activeTagName === 'math-field';

      if (!isFocused) {
        console.log(`👻 [MathInput] Ignoring ghost commit on blur. Active Element: ${activeTagName}`);
        return;
      }

      if (onEnterRef.current) {
        e.preventDefault();
        e.stopPropagation();
        onEnterRef.current();
      }
    };

    const onFocusIn = () => {
      if (!currentMf) return;
      
      const mvk = (window as any).mathVirtualKeyboard;
      // In manual policy mode, MathLive requires the activeMathfield to be set.
      // If it's missing on focus, internal MathLive handlers may crash in Safari.
      if (mvk && mvk.activeMathfield !== currentMf) {
        try {
          mvk.activeMathfield = currentMf;
        } catch(e) {}
      }
    };

    const onClick = () => {
      if (currentMf && currentMf.executeCommand) {
        try {
          currentMf.focus({ preventScroll: true }); // FORCE FOCUS RESTORE WITHOUT SCROLL JUMP
          const mvk = (window as any).mathVirtualKeyboard;
          if (mvk && mvk.activeMathfield !== currentMf) {
            mvk.activeMathfield = currentMf;
          }
          currentMf.executeCommand("showVirtualKeyboard");
        } catch(e) {}
      }
    };

    const onFocusOut = () => {
      if (isDesktop) {
        setTimeout(() => {
          if (!document.activeElement || document.activeElement.tagName.toLowerCase() !== 'math-field') {
            try {
              if (currentMf && currentMf.executeCommand) {
                 currentMf.executeCommand("hideVirtualKeyboard");
              }
            } catch(e) {}
          }
        }, 100);
      }
    };

    currentMf.addEventListener('input', onInputEvent);
    currentMf.addEventListener('keydown', onKeyDownEvent, { capture: true });
    currentMf.addEventListener('commit', onCommitEvent);
    currentMf.addEventListener('focusin', onFocusIn);
    currentMf.addEventListener('focusout', onFocusOut);
    currentMf.addEventListener('pointerdown', onClick);
    currentMf.addEventListener('click', onClick);
    
    const handleGlobalClick = (e: Event) => {
      const path = (e as any).composedPath?.() || [];
      let isKeyboardTap = false;
      for (const el of path) {
        if (el instanceof HTMLElement) {
          if (el.tagName?.toLowerCase() === 'math-virtual-keyboard') {
            isKeyboardTap = true;
          }
          if (el.getAttribute('data-tooltip') === 'Hide Keyboard') {
            const mvk = (window as any).mathVirtualKeyboard;
            if (mvk) mvk.hide();
            e.stopPropagation();
            e.preventDefault();
            return;
          }
        }
      }
      if (isKeyboardTap) {
        const savedY = window.scrollY;
        const restoreScroll = () => {
          if (Math.abs(window.scrollY - savedY) > 2) {
            window.scrollTo(0, savedY);
          }
        };
        requestAnimationFrame(restoreScroll);
        setTimeout(restoreScroll, 60);
      }
    };
    window.addEventListener('pointerdown', handleGlobalClick, { capture: true });

    console.log('✅ [MathInput] Event listeners attached successfully.');

    cleanupEvents = () => {
      currentMf.removeEventListener('input', onInputEvent);
      currentMf.removeEventListener('keydown', onKeyDownEvent, { capture: true } as any);
      currentMf.removeEventListener('commit', onCommitEvent);
      currentMf.removeEventListener('focusin', onFocusIn);
      currentMf.removeEventListener('focusout', onFocusOut);
      currentMf.removeEventListener('pointerdown', onClick);
      currentMf.removeEventListener('click', onClick);
      window.removeEventListener('pointerdown', handleGlobalClick, { capture: true } as any);
    };
    });

    return () => {
      isActive = false;
      if (cleanupEvents) cleanupEvents();
      
      try {
        if (mfRef.current) {
           // FORCE SYNCHRONOUS BLUR CLEANUP BEFORE DISCONNECTION
           // By forcing MathLive's internal blur listener to run right now, 
           // it clears `_globallyFocusedMathfield` safely before React unmounts the element.
           // This prevents the Safari "zombie crash" where Safari delays the native blur event 
           // until after the DOM node is destroyed.
           try {
             mfRef.current.dispatchEvent(new Event('blur', { bubbles: false }));
             mfRef.current.dispatchEvent(new Event('focusout', { bubbles: true }));
           } catch(e) {}
           
           const mvk = (window as any).mathVirtualKeyboard;
           if (mvk && mvk.activeMathfield === mfRef.current) {
             mvk.activeMathfield = null;
           }

           if (mfRef.current.executeCommand) {
             try { mfRef.current.executeCommand("hideVirtualKeyboard"); } catch(e) {}
           }
        }
      } catch (e) {}
    };
  }, [isLoaded, level]);

  // 5. External Value Sync
  useEffect(() => {
    let isActive = true;

    // SYNCHRONOUS PREMATURE FOCUS SHIELD:
    // Safari fires native focus events the exact millisecond the element enters the DOM.
    // If MathLive hasn't finished hydrating, `this.mathfield` returns undefined and `onFocus` crashes.
    // Because `mathfield` is a read-only getter on the MathFieldElement prototype, standard assignment fails.
    // We forcefully shadow the getter on the instance to return a dummy object if the real one isn't ready!
    if (mfRef.current) {
      try {
        Object.defineProperty(mfRef.current, 'mathfield', {
          get: function() {
            // Return the real internal state if MathLive is ready, otherwise our crash-preventing dummy!
            return this._mathfield || { options: {} };
          },
          configurable: true
        });
      } catch(e) {}
    }

    // THE ULTIMATE SAFARI RACE CONDITION FIX (ZOMBIE IMMORTALITY):
    // Because `math-virtual-keyboard-policy="manual"`, MathLive intentionally caches the 
    // active mathfield globally. When React unmounts the element, Safari drops the blur event,
    // leaving MathLive's global cache pointing to a detached DOM node.
    // When the NEXT mathfield mounts and auto-focuses, MathLive triggers the native `blur` 
    // on the old, detached element. However, the element's `disconnectedCallback` already 
    // fired and deleted `this.mathfield`, causing `atomToString` to crash!
    // By shadowing `disconnectedCallback` on the instance, we forbid MathLive from deleting 
    // the internal memory state when React removes it. The mathfield becomes an immortal zombie,
    // allowing the delayed `blur` event to successfully serialize the data without crashing!
    if (mfRef.current) {
      (mfRef.current as any).disconnectedCallback = () => {};
    }

    customElements.whenDefined('math-field').then(() => {
      // SAFARI DOUBLE-BLUR FIX:
      // Safari interleaves `focusin` and `focusout` differently than Chrome when moving focus
      // directly between two mathfields (e.g. pressing Tab or Enter). This causes MathLive's
      // internal `onFocus` to manually trigger `onBlur` on the old field, followed instantly
      // by Safari's native `focusout` triggering `onBlur` again. The second `onBlur` call crashes
      // because the internal context (`this.mathfield`) was already torn down by the first call!
      // We monkey-patch the prototype to intercept and suppress this specific redundant crash.
      const MathFieldElement = customElements.get('math-field');
      if (MathFieldElement && !(MathFieldElement as any).__safariPatched) {
        (MathFieldElement as any).__safariPatched = true;
        
        const originalAddEventListener = MathFieldElement.prototype.addEventListener;
        MathFieldElement.prototype.addEventListener = function(type: string, listener: any, options: any) {
          if (typeof listener === 'function') {
            const wrappedListener = function(this: any, ...args: any[]) {
              try {
                return listener.apply(this, args);
              } catch (e: any) {
                if (e instanceof TypeError && e.message.includes('this.mathfield.options')) {
                  console.warn("🛡️ [MathInput] Suppressed redundant MathLive onBlur crash caused by Safari event interleaving.");
                  return; // Silently swallow the redundant crash
                }
                throw e; // Rethrow actual errors
              }
            };
            return originalAddEventListener.call(this, type, wrappedListener, options);
          }
          return originalAddEventListener.call(this, type, listener, options);
        };
      }
      setIsLoaded(true);
      if (!isActive) return;
      const mfe = mfRef.current;
      if (!mfe) return;

      // Check if the math-field or any of its internal parts have focus
      // Resilient check for Shadow DOM focus
      const isFocused = 
        document.activeElement === mfe || 
        mfe.contains(document.activeElement) ||
        (mfe.shadowRoot && mfe.shadowRoot.activeElement !== null);

      // Only update DOM if the value changed externally AND the user isn't typing.
      // Also check if mfe.value is strictly different to avoid cursor jumps
      if (!isFocused && value !== undefined) {
        try {
          if ((mfe.value + "") !== (value + "")) {
            console.log('🔄 [MathInput] Syncing external value:', value);
            mfe.value = value || "";
          }
        } catch (e) {
          console.warn('⚠️ [MathInput] Mathfield not fully initialized for value sync, retrying...', e);
          setTimeout(() => {
            if (isActive && mfRef.current) {
               try { mfRef.current.value = value || ""; } catch(err) {}
            }
          }, 100);
        }
      }
    });

    return () => {
      isActive = false;
    };
  }, [value, isLoaded]);

  useEffect(() => {
    if (isLoaded && autoFocus && mfRef.current) {
      const attemptFocus = () => {
        try {
          if (!mfRef.current) return; // Component unmounted while waiting

          // Check if an older mathfield from a previous question is STILL in the document
          // and holding focus. React 18 concurrent rendering can cause them to overlap!
          if (document.activeElement && 
              document.activeElement.tagName.toLowerCase() === 'math-field' && 
              document.activeElement !== mfRef.current) {
             
             // If it is still in the DOM, MathLive WILL crash if we call .focus() now.
             // We must wait for React to fully unmount the old one.
             console.warn("⚠️ [MathInput] Safari crash prevention: Waiting for old mathfield to unmount...");
             setTimeout(attemptFocus, 50); // Poll again in 50ms
             return;
          }

          // Guard against calling focus before MathLive internal setup
          if ((mfRef.current as any).mathVirtualKeyboard || (mfRef.current as any).executeCommand) {
            mfRef.current.focus({ preventScroll: true });
          }
        } catch (e: any) {
          // Silently ignore: Auto-focus skipped safely.
        }
      };

      setTimeout(attemptFocus, 350); // Initial delay to wait for DOM hydration fully
    }
  }, [isLoaded, autoFocus]);

  return (
    <div className="w-full max-w-md mx-auto p-2">
      {/* Global override to ensure the UI buttons are hidden via CSS Parts */}
      <style>{`
        math-field::part(menu-toggle) { display: none !important; }
        /* Also hide the toggle if it appears in the shadow root container */
        math-field::part(container) > .menu-toggle { display: none !important; }
      `}</style>
      <div className="relative group bg-white rounded-2xl border-2 border-slate-100 p-6 shadow-sm focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-50 transition-all">
        {/* The Math-Field Custom Element */}
        {isLoaded ? (
          // @ts-ignore - Custom element loaded dynamically via MathLive
          <math-field
            id={id}
            ref={mfRef}
            tabIndex={0}
            menu-toggle-visibility="hidden"
            virtual-keyboard-toggle-visibility="hidden"
            math-virtual-keyboard-policy="manual"
            style={{
              display: 'block',
              minHeight: '3.75rem',
              width: '100%',
              outline: 'none',
              fontSize: '1.5rem',
              background: 'transparent',
              color: '#0f172a', // slate-900
              pointerEvents: 'auto',
              cursor: 'text',
            }}
          />
        ) : (
          <div className="min-h-[2.5rem] w-full flex items-center justify-center">
            <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
          </div>
        )}
        
        {/* Small UI hint for the student */}
        <div className="absolute right-4 bottom-2 opacity-0 group-focus-within:opacity-100 transition-opacity">
          <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest">
            Enter to Submit
          </span>
        </div>
      </div>
    </div>
  );
}