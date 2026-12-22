import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react';

export interface ShortcutHandlers {
  id: string;
  priority?: number; // Higher priority runs first
  onNext?: () => void; // 'J' or 'ArrowDown'
  onPrev?: () => void; // 'K' or 'ArrowUp'
  onSelect?: () => void; // 'Enter'
  onEscape?: () => boolean | void; // 'Escape' - return true if handled
}

interface KeyboardShortcutContextType {
  registerHandlers: (handlers: ShortcutHandlers) => () => void;
  isHelpOpen: boolean;
  setIsHelpOpen: (open: boolean) => void;
}

const KeyboardShortcutContext = createContext<KeyboardShortcutContextType | null>(null);

export const KeyboardShortcutProvider: React.FC<{
  children: React.ReactNode;
  onGlobalEscape?: () => void;
}> = ({ children, onGlobalEscape }) => {
  const handlersMap = useRef<Map<string, ShortcutHandlers>>(new Map());
  const [isHelpOpen, setIsHelpOpen] = useState(false);

  const registerHandlers = useCallback((handlers: ShortcutHandlers) => {
    handlersMap.current.set(handlers.id, handlers);
    return () => {
      handlersMap.current.delete(handlers.id);
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // 1. Never intercept when user is actively editing text
      const target = e.target as HTMLElement | null;
      const tagName = (target?.tagName || '').toLowerCase();
      const isInput =
        tagName === 'input' ||
        tagName === 'textarea' ||
        tagName === 'select' ||
        target?.isContentEditable;

      // Allow Escape even from input fields to blur/cancel
      if (isInput && e.key !== 'Escape') {
        return;
      }

      // If user presses '?' without shift or modifier, toggle help
      if (!isInput && e.key === '?' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        setIsHelpOpen((prev) => !prev);
        return;
      }

      // Sort handlers by priority (descending)
      const allHandlers: ShortcutHandlers[] = [];
      handlersMap.current.forEach((handler) => allHandlers.push(handler));
      const sortedHandlers = allHandlers.sort(
        (a, b) => (b.priority || 0) - (a.priority || 0)
      );

      // Handle ESCAPE
      if (e.key === 'Escape') {
        if (isHelpOpen) {
          e.preventDefault();
          setIsHelpOpen(false);
          return;
        }

        let handled = false;
        for (const handler of sortedHandlers) {
          if (handler.onEscape) {
            const res = handler.onEscape();
            if (res === true) {
              handled = true;
              e.preventDefault();
              break;
            }
          }
        }

        if (!handled && onGlobalEscape) {
          onGlobalEscape();
        }
        return;
      }

      // If an input is focused, don't execute list navigation or Enter overrides
      if (isInput) return;

      // Handle NAVIGATION: J / ArrowDown (Next item)
      if (e.key === 'j' || e.key === 'J' || e.key === 'ArrowDown') {
        for (const handler of sortedHandlers) {
          if (handler.onNext) {
            e.preventDefault();
            handler.onNext();
            break;
          }
        }
        return;
      }

      // Handle NAVIGATION: K / ArrowUp (Previous item)
      if (e.key === 'k' || e.key === 'K' || e.key === 'ArrowUp') {
        for (const handler of sortedHandlers) {
          if (handler.onPrev) {
            e.preventDefault();
            handler.onPrev();
            break;
          }
        }
        return;
      }

      // Handle PRIMARY SELECTION: Enter
      if (e.key === 'Enter') {
        for (const handler of sortedHandlers) {
          if (handler.onSelect) {
            e.preventDefault();
            handler.onSelect();
            break;
          }
        }
        return;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isHelpOpen, onGlobalEscape]);

  return (
    <KeyboardShortcutContext.Provider value={{ registerHandlers, isHelpOpen, setIsHelpOpen }}>
      {children}
      {/* GLOBAL KEYBOARD SHORTCUTS REFERENCE MODAL */}
      {isHelpOpen && (
        <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#18181b] border border-zinc-700 text-zinc-200 rounded-sm shadow-2xl max-w-md w-full p-5 font-mono text-[11px] space-y-4">
            <div className="flex items-center justify-between border-b border-zinc-700 pb-2.5">
              <span className="font-bold text-white uppercase tracking-wider text-[12px]">
                KEYBOARD SHORTCUTS COMMAND GUIDE
              </span>
              <kbd className="bg-zinc-800 text-zinc-400 border border-zinc-700 px-1.5 py-0.5 rounded text-[9.5px]">
                ESC TO CLOSE
              </kbd>
            </div>

            <div className="space-y-2.5 text-[11px]">
              <div className="flex items-center justify-between p-2 bg-zinc-900 border border-zinc-800 rounded-xs">
                <span className="text-zinc-300 font-semibold">Next Item / Row</span>
                <div className="flex items-center gap-1.5">
                  <kbd className="bg-zinc-800 text-amber-400 border border-zinc-700 px-2 py-0.5 rounded font-bold">J</kbd>
                  <span className="text-zinc-500">or</span>
                  <kbd className="bg-zinc-800 text-zinc-300 border border-zinc-700 px-1.5 py-0.5 rounded">↓</kbd>
                </div>
              </div>

              <div className="flex items-center justify-between p-2 bg-zinc-900 border border-zinc-800 rounded-xs">
                <span className="text-zinc-300 font-semibold">Previous Item / Row</span>
                <div className="flex items-center gap-1.5">
                  <kbd className="bg-zinc-800 text-amber-400 border border-zinc-700 px-2 py-0.5 rounded font-bold">K</kbd>
                  <span className="text-zinc-500">or</span>
                  <kbd className="bg-zinc-800 text-zinc-300 border border-zinc-700 px-1.5 py-0.5 rounded">↑</kbd>
                </div>
              </div>

              <div className="flex items-center justify-between p-2 bg-zinc-900 border border-zinc-800 rounded-xs">
                <span className="text-zinc-300 font-semibold">Primary Selection / Open</span>
                <kbd className="bg-zinc-800 text-blue-400 border border-zinc-700 px-2.5 py-0.5 rounded font-bold">ENTER</kbd>
              </div>

              <div className="flex items-center justify-between p-2 bg-zinc-900 border border-zinc-800 rounded-xs">
                <span className="text-zinc-300 font-semibold">Close Inspector / Dismiss Modal</span>
                <kbd className="bg-zinc-800 text-rose-400 border border-zinc-700 px-2 py-0.5 rounded font-bold">ESC</kbd>
              </div>

              <div className="flex items-center justify-between p-2 bg-zinc-900 border border-zinc-800 rounded-xs">
                <span className="text-zinc-300 font-semibold">Global Command Palette</span>
                <div className="flex items-center gap-1">
                  <kbd className="bg-zinc-800 text-zinc-300 border border-zinc-700 px-1.5 py-0.5 rounded font-bold">Ctrl</kbd>
                  <span className="text-zinc-500">+</span>
                  <kbd className="bg-zinc-800 text-zinc-300 border border-zinc-700 px-1.5 py-0.5 rounded font-bold">K</kbd>
                </div>
              </div>

              <div className="flex items-center justify-between p-2 bg-zinc-900 border border-zinc-800 rounded-xs">
                <span className="text-zinc-300 font-semibold">Toggle This Shortcuts Help</span>
                <kbd className="bg-zinc-800 text-purple-400 border border-zinc-700 px-2 py-0.5 rounded font-bold">?</kbd>
              </div>
            </div>

            <div className="pt-2 border-t border-zinc-800 flex justify-end">
              <button
                onClick={() => setIsHelpOpen(false)}
                className="px-3 py-1 bg-zinc-800 hover:bg-zinc-700 text-white rounded text-[10px] font-bold uppercase transition-colors cursor-pointer"
              >
                Close Guide
              </button>
            </div>
          </div>
        </div>
      )}
    </KeyboardShortcutContext.Provider>
  );
};

export function useKeyboardShortcuts(handlers: Omit<ShortcutHandlers, 'id'> & { id?: string }, deps: any[] = []) {
  const context = useContext(KeyboardShortcutContext);
  const handlerId = useRef(handlers.id || `handler_${Math.random().toString(36).substring(2, 9)}`);

  useEffect(() => {
    if (!context) return;
    return context.registerHandlers({
      id: handlerId.current,
      ...handlers,
    });
  }, [context, ...deps]);

  return {
    openHelp: () => context?.setIsHelpOpen(true),
  };
}
