'use client';

import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Calculator, ChevronDown, Beaker, BookOpen, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import MethodSelector from './method-selector';
import MethodForm from './method-form';
import ResultsDisplay from './results-display';
import SystemResultsDisplay from './system-results-display';
import type { MethodResult, SystemResult } from '@/lib/numerical-methods';

export default function NuMethLabApp() {
  const [selectedMethod, setSelectedMethod] = useState<string | null>(null);
  const [result, setResult] = useState<MethodResult | null>(null);
  const [systemResult, setSystemResult] = useState<SystemResult | null>(null);
  const [isCalculating, setIsCalculating] = useState(false);
  const methodSectionRef = useRef<HTMLDivElement>(null);
  const resultSectionRef = useRef<HTMLDivElement>(null);

  const handleMethodSelect = (method: string) => {
    setSelectedMethod(method);
    setResult(null);
    setSystemResult(null);
    setTimeout(() => {
      methodSectionRef?.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
    }, 100);
  };

  const handleResult = (res: MethodResult) => {
    setResult(res);
    setSystemResult(null);
    setTimeout(() => {
      resultSectionRef?.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
    }, 200);
  };

  const handleSystemResult = (res: SystemResult) => {
    setSystemResult(res);
    setResult(null);
    setTimeout(() => {
      resultSectionRef?.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
    }, 200);
  };

  const scrollToMethods = () => {
    document.getElementById('methods')?.scrollIntoView?.({ behavior: 'smooth' });
  };

  const hasResults = result !== null || systemResult !== null;

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="sticky top-0 z-50 backdrop-blur-md bg-background/80 border-b border-border/50">
        <div className="max-w-[1200px] mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
              <Calculator className="w-5 h-5 text-primary-foreground" />
            </div>
            <span className="font-display font-bold text-lg tracking-tight">NuMethLab</span>
          </div>
          <nav className="hidden sm:flex items-center gap-1">
            <Button variant="ghost" size="sm" onClick={() => document.getElementById('about')?.scrollIntoView?.({ behavior: 'smooth' })}>
              <BookOpen className="w-4 h-4 mr-1" />
              Acerca de
            </Button>
            <Button variant="ghost" size="sm" onClick={scrollToMethods}>
              <Beaker className="w-4 h-4 mr-1" />
              Métodos
            </Button>
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <section className="hero-gradient relative overflow-hidden">
        <div className="max-w-[1200px] mx-auto px-4 py-20 md:py-28 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/10 text-primary text-sm font-medium mb-6">
              <Sparkles className="w-4 h-4" />
              Laboratorio Interactivo
            </div>
            <h1 className="font-display text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight mb-4">
              <span className="text-primary">NuMeth</span>Lab
            </h1>
            <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-8">
              Resuelve ejercicios de métodos numéricos paso a paso con visualización gráfica interactiva.
              Funciones individuales, sistemas de ecuaciones y matrices.
            </p>
            <Button size="lg" onClick={scrollToMethods} className="gap-2">
              Comenzar
              <ChevronDown className="w-4 h-4" />
            </Button>
          </motion.div>
        </div>

        {/* Decorative shapes */}
        <div className="absolute -top-20 -right-20 w-64 h-64 rounded-full bg-primary/5 blur-3xl" />
        <div className="absolute -bottom-20 -left-20 w-64 h-64 rounded-full bg-accent/5 blur-3xl" />
      </section>

      {/* About Section */}
      <section id="about" className="py-16 md:py-20 bg-muted/30">
        <div className="max-w-[1200px] mx-auto px-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="text-center mb-12"
          >
            <h2 className="font-display text-2xl md:text-3xl font-bold tracking-tight mb-3">¿Qué es NuMethLab?</h2>
            <p className="text-muted-foreground max-w-3xl mx-auto">
              Una herramienta educativa que permite explorar y comprender los métodos numéricos más utilizados
              para encontrar raíces de ecuaciones. Ingresa funciones, sistemas de ecuaciones o matrices,
              configura los parámetros y observa cada iteración del proceso de solución.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { icon: Calculator, title: 'Paso a Paso Detallado', desc: 'Cada iteración explicada con fórmulas, sustituciones y decisiones del método.' },
              { icon: Beaker, title: 'Funciones, Sistemas y Matrices', desc: 'Ingresa una función, múltiples ecuaciones o una matriz. El sistema detecta el tipo automáticamente.' },
              { icon: BookOpen, title: 'Gráficas y Exportación', desc: 'Visualiza convergencia, descarga tablas en Excel y comparte resultados.' },
            ].map((item: any, i: number) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.1 }}
                className="bg-card rounded-lg p-6 shadow-[var(--shadow-md)] hover:shadow-[var(--shadow-lg)] transition-shadow"
              >
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                  <item.icon className="w-5 h-5 text-primary" />
                </div>
                <h3 className="font-display font-semibold text-lg mb-2">{item?.title ?? ''}</h3>
                <p className="text-sm text-muted-foreground">{item?.desc ?? ''}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Method Selector Section */}
      <section id="methods" className="py-16 md:py-20">
        <div className="max-w-[1200px] mx-auto px-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="text-center mb-10"
          >
            <h2 className="font-display text-2xl md:text-3xl font-bold tracking-tight mb-3">Selecciona un Método</h2>
            <p className="text-muted-foreground">Elige el método numérico que deseas utilizar para encontrar la raíz.</p>
          </motion.div>

          <MethodSelector selected={selectedMethod} onSelect={handleMethodSelect} />
        </div>
      </section>

      {/* Form Section */}
      <AnimatePresence mode="wait">
        {selectedMethod && (
          <motion.section
            ref={methodSectionRef}
            key={selectedMethod}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.4 }}
            className="py-12 md:py-16 bg-muted/30"
          >
            <div className="max-w-[1200px] mx-auto px-4">
              <MethodForm
                method={selectedMethod}
                onResult={handleResult}
                onSystemResult={handleSystemResult}
                isCalculating={isCalculating}
                setIsCalculating={setIsCalculating}
              />
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Results Section */}
      <AnimatePresence mode="wait">
        {hasResults && (
          <motion.section
            ref={resultSectionRef}
            key="results"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
            className="py-12 md:py-16"
          >
            <div className="max-w-[1200px] mx-auto px-4">
              {result && <ResultsDisplay result={result} />}
              {systemResult && <SystemResultsDisplay result={systemResult} />}
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Footer */}
      <footer className="py-8 border-t border-border/50 bg-muted/20">
        <div className="max-w-[1200px] mx-auto px-4 text-center">
          <div className="flex items-center justify-center gap-2 mb-2">
            <Calculator className="w-4 h-4 text-primary" />
            <span className="font-display font-semibold">NuMethLab</span>
          </div>
          <p className="text-sm text-muted-foreground">Laboratorio de Métodos Numéricos — Herramienta educativa</p>
        </div>
      </footer>
    </div>
  );
}
