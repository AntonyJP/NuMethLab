'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, ChevronRight, ListOrdered, BookOpen } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { IterationStep } from '@/lib/numerical-methods';
import type { SystemIterationStep } from '@/lib/numerical-methods';

interface StepByStepDisplayProps {
  steps: (IterationStep | SystemIterationStep)[];
  summary: string;
  methodName: string;
}

export default function StepByStepDisplay({ steps, summary, methodName }: StepByStepDisplayProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [expandedSteps, setExpandedSteps] = useState<Set<number>>(new Set());
  const [showAll, setShowAll] = useState(false);

  const toggleStep = (idx: number) => {
    setExpandedSteps(prev => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  };

  const toggleAll = () => {
    if (showAll) {
      setExpandedSteps(new Set());
      setShowAll(false);
    } else {
      setExpandedSteps(new Set(steps.map((_, i) => i)));
      setShowAll(true);
    }
  };

  return (
    <div className="max-w-3xl mx-auto mt-6">
      {/* Main toggle */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between gap-3 p-4 bg-card rounded-lg shadow-[var(--shadow-md)] border border-border/50 hover:border-primary/30 transition-colors group"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
            <BookOpen className="w-5 h-5 text-primary" />
          </div>
          <div className="text-left">
            <h3 className="font-display font-semibold text-base">Registro Paso a Paso</h3>
            <p className="text-sm text-muted-foreground">
              {methodName} — {steps.length} iteraciones realizadas
            </p>
          </div>
        </div>
        <motion.div
          animate={{ rotate: isOpen ? 180 : 0 }}
          transition={{ duration: 0.2 }}
        >
          <ChevronDown className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors" />
        </motion.div>
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3 }}
            className="overflow-hidden"
          >
            <div className="mt-3 space-y-3">
              {/* Summary */}
              {summary && (
                <div className="bg-primary/5 border border-primary/20 rounded-lg p-4">
                  <h4 className="font-display font-semibold text-sm mb-2 text-primary flex items-center gap-2">
                    <ListOrdered className="w-4 h-4" />
                    Resumen del Proceso
                  </h4>
                  <pre className="text-sm text-foreground/80 whitespace-pre-wrap font-mono leading-relaxed">{summary}</pre>
                </div>
              )}

              {/* Expand/Collapse all */}
              <div className="flex justify-end">
                <Button variant="ghost" size="sm" onClick={toggleAll} className="text-xs gap-1">
                  {showAll ? 'Contraer todo' : 'Expandir todo'}
                </Button>
              </div>

              {/* Individual steps */}
              <div className="space-y-1.5 max-h-[600px] overflow-y-auto pr-1">
                {steps.map((step, idx) => {
                  const isExpanded = expandedSteps.has(idx);
                  const isLast = idx === steps.length - 1;

                  return (
                    <div key={idx} className={`rounded-lg border transition-colors ${
                      isLast
                        ? 'border-primary/30 bg-primary/5'
                        : 'border-border/50 bg-card/50'
                    }`}>
                      <button
                        onClick={() => toggleStep(idx)}
                        className="w-full flex items-center gap-3 p-3 text-left hover:bg-muted/30 transition-colors rounded-lg"
                      >
                        <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                          isLast
                            ? 'bg-primary text-primary-foreground'
                            : 'bg-muted text-muted-foreground'
                        }`}>
                          {step.iteration}
                        </div>
                        <div className="flex-1 min-w-0">
                          <span className="text-sm font-medium">
                            Iteración {step.iteration}
                          </span>
                          <span className="text-xs text-muted-foreground ml-2">
                            Error: {'error' in step ? step.error?.toExponential?.(3) ?? '' : ''}
                          </span>
                        </div>
                        <motion.div
                          animate={{ rotate: isExpanded ? 90 : 0 }}
                          transition={{ duration: 0.15 }}
                        >
                          <ChevronRight className="w-4 h-4 text-muted-foreground" />
                        </motion.div>
                      </button>

                      <AnimatePresence>
                        {isExpanded && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: 0.2 }}
                            className="overflow-hidden"
                          >
                            <div className="px-3 pb-3 pl-12">
                              <pre className="text-xs sm:text-sm font-mono text-foreground/80 whitespace-pre-wrap leading-relaxed bg-muted/30 rounded-md p-3">
                                {step.description}
                              </pre>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
