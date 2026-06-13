'use client';

import { motion } from 'framer-motion';
import { Scissors, TrendingDown, Target, ArrowRightLeft, Repeat } from 'lucide-react';

const methods = [
  {
    id: 'biseccion',
    name: 'Bisección',
    icon: Scissors,
    description: 'Divide el intervalo repetidamente a la mitad para encontrar la raíz.',
    formula: 'c = (a + b) / 2',
    color: 'from-teal-500/10 to-cyan-500/10',
  },
  {
    id: 'regla-falsa',
    name: 'Regla Falsa',
    icon: TrendingDown,
    description: 'Utiliza interpolación lineal entre los extremos del intervalo.',
    formula: 'c = (a·f(b) - b·f(a)) / (f(b) - f(a))',
    color: 'from-cyan-500/10 to-blue-500/10',
  },
  {
    id: 'newton-raphson',
    name: 'Newton-Raphson',
    icon: Target,
    description: 'Usa la tangente de la función para aproximar la raíz rápidamente.',
    formula: 'x_{n+1} = x_n - f(x_n)/f\'(x_n)',
    color: 'from-emerald-500/10 to-teal-500/10',
  },
  {
    id: 'secante',
    name: 'Secante',
    icon: ArrowRightLeft,
    description: 'Similar a Newton-Raphson pero sin necesidad de calcular la derivada.',
    formula: 'x_{n+1} = x_n - f(x_n)(x_n - x_{n-1})/(f(x_n) - f(x_{n-1}))',
    color: 'from-sky-500/10 to-indigo-500/10',
  },
  {
    id: 'punto-fijo',
    name: 'Punto Fijo',
    icon: Repeat,
    description: 'Transforma f(x) = 0 en x = g(x) y aplica iteración sucesiva.',
    formula: 'x_{n+1} = g(x_n)',
    color: 'from-violet-500/10 to-purple-500/10',
  },
];

interface MethodSelectorProps {
  selected: string | null;
  onSelect: (method: string) => void;
}

export default function MethodSelector({ selected, onSelect }: MethodSelectorProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {(methods ?? []).map((method: any, index: number) => {
        const isSelected = selected === method?.id;
        const Icon = method?.icon;
        return (
          <motion.button
            key={method?.id ?? index}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4, delay: index * 0.08 }}
            whileHover={{ scale: 1.02, y: -2 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => onSelect?.(method?.id)}
            className={`relative text-left p-5 rounded-lg bg-gradient-to-br ${method?.color ?? ''} bg-card shadow-[var(--shadow-md)] hover:shadow-[var(--shadow-lg)] transition-all border-2 ${
              isSelected ? 'border-primary ring-2 ring-primary/20' : 'border-transparent'
            }`}
          >
            <div className="flex items-start gap-3">
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                isSelected ? 'bg-primary text-primary-foreground' : 'bg-primary/10 text-primary'
              }`}>
                {Icon && <Icon className="w-5 h-5" />}
              </div>
              <div className="min-w-0">
                <h3 className="font-display font-semibold text-base mb-1">{method?.name ?? ''}</h3>
                <p className="text-sm text-muted-foreground mb-2">{method?.description ?? ''}</p>
                <code className="text-xs font-mono text-primary/80 bg-primary/5 px-2 py-0.5 rounded">
                  {method?.formula ?? ''}
                </code>
              </div>
            </div>
            {isSelected && (
              <motion.div
                layoutId="method-indicator"
                className="absolute top-2 right-2 w-3 h-3 rounded-full bg-primary"
                transition={{ type: 'spring', stiffness: 500, damping: 30 }}
              />
            )}
          </motion.button>
        );
      })}
    </div>
  );
}
