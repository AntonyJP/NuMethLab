'use client';

import { useState, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, Info, RotateCcw, Layers, Grid3X3, FunctionSquare, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  bisection, regulaFalsi, newtonRaphson, secante, puntoFijo,
  detectInputType, parseMatrixInput, parseSystemInput, newtonRaphsonSystem,
} from '@/lib/numerical-methods';
import type { MethodResult, SystemResult } from '@/lib/numerical-methods';
import { toast } from 'sonner';

type InputMode = 'single' | 'system' | 'matrix';

interface MethodFormProps {
  method: string;
  onResult: (result: MethodResult) => void;
  onSystemResult?: (result: SystemResult) => void;
  isCalculating: boolean;
  setIsCalculating: (v: boolean) => void;
}

const methodInfo: Record<string, { title: string; fields: string[]; examples: Record<string, string>; tips: string; supportsSystem: boolean; systemExample?: Record<string, string> }> = {
  'biseccion': {
    title: 'Método de Bisección',
    fields: ['fx', 'a', 'b', 'tol', 'maxIter'],
    examples: { fx: 'x^3 - x - 2', a: '1', b: '2', tol: '0.0001', maxIter: '100' },
    tips: 'Asegúrate de que f(a) y f(b) tengan signos opuestos.',
    supportsSystem: false,
  },
  'regla-falsa': {
    title: 'Método de Regla Falsa',
    fields: ['fx', 'a', 'b', 'tol', 'maxIter'],
    examples: { fx: 'x^3 - x - 2', a: '1', b: '2', tol: '0.0001', maxIter: '100' },
    tips: 'Similar a bisección pero converge más rápido al usar interpolación.',
    supportsSystem: false,
  },
  'newton-raphson': {
    title: 'Método de Newton-Raphson',
    fields: ['fx', 'dfx', 'x0', 'tol', 'maxIter'],
    examples: { fx: 'x^3 - x - 2', dfx: '3*x^2 - 1', x0: '1.5', tol: '0.0001', maxIter: '100' },
    tips: 'La derivada se calcula numéricamente si la dejas vacía.',
    supportsSystem: true,
    systemExample: { fx: 'x1^2 + x2^2 - 4;\nx1*x2 - 1', x0: '1, 1', tol: '0.0001', maxIter: '50' },
  },
  'secante': {
    title: 'Método de la Secante',
    fields: ['fx', 'x0', 'x1', 'tol', 'maxIter'],
    examples: { fx: 'x^3 - x - 2', x0: '1', x1: '2', tol: '0.0001', maxIter: '100' },
    tips: 'No requiere derivada. Necesita dos valores iniciales.',
    supportsSystem: false,
  },
  'punto-fijo': {
    title: 'Método de Punto Fijo',
    fields: ['fx', 'gx', 'x0', 'tol', 'maxIter'],
    examples: { fx: 'x^3 - x - 2', gx: '(x + 2)^(1/3)', x0: '1.5', tol: '0.0001', maxIter: '100' },
    tips: "g(x) debe cumplir |g'(x)| < 1 en la vecindad de la raíz para convergencia.",
    supportsSystem: false,
  },
};

const fieldLabels: Record<string, string> = {
  fx: 'f(x) =',
  dfx: "f'(x) = (opcional)",
  gx: 'g(x) =',
  a: 'a (límite inferior)',
  b: 'b (límite superior)',
  x0: 'x₀ (valor inicial)',
  x1: 'x₁ (segundo valor)',
  tol: 'Tolerancia',
  maxIter: 'Máx. iteraciones',
};

const systemFieldLabels: Record<string, string> = {
  fx: 'Funciones / Matriz',
  x0: 'Valores iniciales (separados por coma)',
  tol: 'Tolerancia',
  maxIter: 'Máx. iteraciones',
};

const inputModeLabels: Record<InputMode, { label: string; icon: any; desc: string }> = {
  single: { label: 'Función Única', icon: FunctionSquare, desc: 'Una sola ecuación f(x) = 0' },
  system: { label: 'Sistema de Ecuaciones', icon: Layers, desc: 'Múltiples funciones separadas por ;' },
  matrix: { label: 'Matriz', icon: Grid3X3, desc: 'Ingresa directamente una matriz aumentada' },
};

export default function MethodForm({ method, onResult, onSystemResult, isCalculating, setIsCalculating }: MethodFormProps) {
  const info = methodInfo?.[method] ?? methodInfo['biseccion'];
  const [values, setValues] = useState<Record<string, string>>(info?.examples ?? {});
  const [inputMode, setInputMode] = useState<InputMode>('single');

  const detectedType = useMemo(() => {
    if (inputMode !== 'single') return inputMode;
    const fx = values?.fx ?? '';
    if (!fx.trim()) return 'single';
    return detectInputType(fx);
  }, [values?.fx, inputMode]);

  const handleChange = useCallback((field: string, value: string) => {
    setValues((prev: any) => ({ ...(prev ?? {}), [field]: value }));
  }, []);

  const loadExample = useCallback(() => {
    if (inputMode === 'single') {
      setValues(info?.examples ?? {});
    } else if (info.supportsSystem && info.systemExample) {
      setValues(info.systemExample);
    } else if (inputMode === 'system') {
      setValues({
        fx: 'x1^2 + x2^2 - 4;\nx1*x2 - 1',
        x0: '1, 1',
        tol: '0.0001',
        maxIter: '50',
      });
    } else if (inputMode === 'matrix') {
      setValues({
        fx: '2, 1, 5;\n1, 3, 7',
        x0: '0, 0',
        tol: '0.0001',
        maxIter: '50',
      });
    }
    toast.success('Ejemplo cargado');
  }, [info, inputMode]);

  const handleSubmit = useCallback(() => {
    if (!values?.fx) {
      toast.error('Ingresa una función o sistema');
      return;
    }

    setIsCalculating?.(true);

    try {
      const tol = parseFloat(values?.tol ?? '0.0001') || 0.0001;
      const maxIter = parseInt(values?.maxIter ?? '100') || 100;
      const fxInput = values?.fx ?? '';

      // Detect actual input type
      const actualType = detectInputType(fxInput);
      const effectiveMode = inputMode === 'single' ? actualType : inputMode;

      // Handle system or matrix mode
      if (effectiveMode === 'system' || effectiveMode === 'matrix') {
        let parsed;
        if (effectiveMode === 'matrix') {
          parsed = parseMatrixInput(fxInput);
          if (!parsed) {
            toast.error('Formato de matriz inválido. Usa filas separadas por ; y valores por comas.');
            setIsCalculating?.(false);
            return;
          }
        } else {
          parsed = parseSystemInput(fxInput);
          if (!parsed) {
            toast.error('Formato de sistema inválido. Separa funciones con ; o saltos de línea.');
            setIsCalculating?.(false);
            return;
          }
        }

        const x0Str = values?.x0 ?? '';
        const x0Vals = x0Str.split(',').map(s => parseFloat(s.trim())).filter(v => !isNaN(v));

        if (x0Vals.length !== parsed.variables.length) {
          toast.error(`Se necesitan ${parsed.variables.length} valores iniciales (${parsed.variables.join(', ')}). Se proporcionaron ${x0Vals.length}.`);
          setIsCalculating?.(false);
          return;
        }

        const systemResult = newtonRaphsonSystem(parsed.expressions, parsed.variables, x0Vals, tol, maxIter);

        if (systemResult.success) {
          toast.success('Sistema resuelto exitosamente');
        } else {
          toast.warning(systemResult.message);
        }

        onSystemResult?.(systemResult);
        setIsCalculating?.(false);
        return;
      }

      // Single function mode
      let result: MethodResult;

      switch (method) {
        case 'biseccion':
          result = bisection(values?.fx ?? '', parseFloat(values?.a ?? '0'), parseFloat(values?.b ?? '1'), tol, maxIter);
          break;
        case 'regla-falsa':
          result = regulaFalsi(values?.fx ?? '', parseFloat(values?.a ?? '0'), parseFloat(values?.b ?? '1'), tol, maxIter);
          break;
        case 'newton-raphson':
          result = newtonRaphson(values?.fx ?? '', parseFloat(values?.x0 ?? '1'), tol, maxIter, values?.dfx || undefined);
          break;
        case 'secante':
          result = secante(values?.fx ?? '', parseFloat(values?.x0 ?? '0'), parseFloat(values?.x1 ?? '1'), tol, maxIter);
          break;
        case 'punto-fijo':
          if (!values?.gx) {
            toast.error('Ingresa la función g(x)');
            setIsCalculating?.(false);
            return;
          }
          result = puntoFijo(values?.fx ?? '', values?.gx ?? '', parseFloat(values?.x0 ?? '1'), tol, maxIter);
          break;
        default:
          toast.error('Método no reconocido');
          setIsCalculating?.(false);
          return;
      }

      if (result?.success) {
        toast.success('Cálculo completado exitosamente');
      } else {
        toast.warning(result?.message ?? 'No se encontró la raíz');
      }

      onResult?.(result);
    } catch (err: any) {
      console.error('Error en cálculo:', err);
      toast.error(`Error: ${err?.message ?? 'Error desconocido'}`);
    } finally {
      setIsCalculating?.(false);
    }
  }, [method, values, onResult, onSystemResult, setIsCalculating, inputMode]);

  const isSystemMode = inputMode !== 'single';
  const showModeSelector = info.supportsSystem || method === 'newton-raphson';
  const currentFields = isSystemMode ? ['fx', 'x0', 'tol', 'maxIter'] : info.fields;
  const currentLabels = isSystemMode ? systemFieldLabels : fieldLabels;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <div className="text-center mb-8">
        <h2 className="font-display text-2xl font-bold tracking-tight mb-2">{info?.title ?? 'Método'}</h2>
        <div className="inline-flex items-center gap-1.5 text-sm text-muted-foreground bg-muted/60 px-3 py-1.5 rounded-full">
          <Info className="w-3.5 h-3.5" />
          {info?.tips ?? ''}
        </div>
      </div>

      <div className="max-w-2xl mx-auto">
        {/* Input Mode Selector - shows for Newton-Raphson */}
        {showModeSelector && (
          <div className="mb-4 bg-card rounded-lg p-4 shadow-[var(--shadow-sm)] border border-border/50">
            <Label className="text-sm font-semibold mb-3 block">Tipo de Entrada</Label>
            <div className="grid grid-cols-3 gap-2">
              {(Object.keys(inputModeLabels) as InputMode[]).map((mode) => {
                const modeInfo = inputModeLabels[mode];
                const Icon = modeInfo.icon;
                const isActive = inputMode === mode;
                return (
                  <button
                    key={mode}
                    onClick={() => {
                      setInputMode(mode);
                      if (mode === 'system' && info.systemExample) {
                        setValues(info.systemExample);
                      } else if (mode === 'matrix') {
                        setValues({ fx: '2, 1, 5;\n1, 3, 7', x0: '0, 0', tol: '0.0001', maxIter: '50' });
                      } else {
                        setValues(info.examples);
                      }
                    }}
                    className={`flex flex-col items-center gap-1.5 p-3 rounded-lg border-2 transition-all text-center ${
                      isActive
                        ? 'border-primary bg-primary/5 text-primary'
                        : 'border-border/50 hover:border-primary/30 text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    <span className="text-xs font-semibold">{modeInfo.label}</span>
                    <span className="text-[10px] leading-tight opacity-70 hidden sm:block">{modeInfo.desc}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Auto-detection indicator */}
        <AnimatePresence>
          {inputMode === 'single' && detectedType !== 'single' && values?.fx?.trim() && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mb-4"
            >
              <div className="flex items-center gap-2 bg-cyan-50 dark:bg-cyan-950/30 border border-cyan-200 dark:border-cyan-800 rounded-lg px-4 py-2.5 text-sm">
                <AlertTriangle className="w-4 h-4 text-cyan-600 dark:text-cyan-400 shrink-0" />
                <span className="text-cyan-800 dark:text-cyan-300">
                  Se detectó <strong>{detectedType === 'system' ? 'un sistema de ecuaciones' : 'una matriz'}</strong>.
                  {info.supportsSystem
                    ? ' Se resolverá como sistema con Newton-Raphson multivariable.'
                    : ' Cambia a Newton-Raphson para resolver sistemas.'}
                </span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Form */}
        <div className="bg-card rounded-lg p-6 shadow-[var(--shadow-md)]">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {currentFields.map((field: string) => {
              const isFullWidth = field === 'fx' || field === 'dfx' || field === 'gx';
              const isTextarea = isSystemMode && field === 'fx';
              return (
                <div key={field} className={isFullWidth ? 'sm:col-span-2' : ''}>
                  <Label htmlFor={field} className="text-sm font-medium mb-1.5 block">
                    {currentLabels?.[field] ?? fieldLabels?.[field] ?? field}
                  </Label>
                  {isTextarea ? (
                    <textarea
                      id={field}
                      value={values?.[field] ?? ''}
                      onChange={(e: any) => handleChange(field, e?.target?.value ?? '')}
                      placeholder={inputMode === 'matrix' ? 'Ej: 2, 1, 5;\n1, 3, 7' : 'Ej: x1^2 + x2^2 - 4;\nx1*x2 - 1'}
                      rows={4}
                      className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 font-mono resize-y min-h-[80px]"
                    />
                  ) : (
                    <Input
                      id={field}
                      value={values?.[field] ?? ''}
                      onChange={(e: any) => handleChange(field, e?.target?.value ?? '')}
                      placeholder={isSystemMode ? (field === 'x0' ? 'Ej: 1, 1' : (info?.examples?.[field] ?? '')) : (info?.examples?.[field] ?? '')}
                      className={isFullWidth ? 'font-mono text-base' : 'font-mono'}
                    />
                  )}
                  {isSystemMode && field === 'fx' && (
                    <p className="text-xs text-muted-foreground mt-1.5">
                      {inputMode === 'matrix'
                        ? 'Ingresa filas separadas por ; o saltos de línea. Columnas por comas. La última columna es el vector b.'
                        : 'Separa funciones con ; o saltos de línea. Usa = para ecuaciones (ej: x1^2 + x2 = 3).'}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row gap-3 mt-6">
            <Button
              onClick={handleSubmit}
              disabled={isCalculating}
              className="flex-1 gap-2"
              size="lg"
            >
              <Play className="w-4 h-4" />
              {isCalculating ? 'Calculando...' : 'Calcular'}
            </Button>
            <Button
              variant="outline"
              onClick={loadExample}
              className="gap-2"
              size="lg"
            >
              <RotateCcw className="w-4 h-4" />
              Cargar Ejemplo
            </Button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
