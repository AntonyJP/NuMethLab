'use client';

import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, XCircle, Table2, LineChart, Download, ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { MethodResult, IterationStep } from '@/lib/numerical-methods';
import FunctionChart from './function-chart';
import StepByStepDisplay from './step-by-step-display';
import { toast } from 'sonner';

interface ResultsDisplayProps {
  result: MethodResult;
}

const ROWS_PER_PAGE = 10;

export default function ResultsDisplay({ result }: ResultsDisplayProps) {
  const [activeTab, setActiveTab] = useState<'table' | 'chart'>('chart');
  const [page, setPage] = useState(0);

  const steps = result?.steps ?? [];
  const totalPages = Math.max(1, Math.ceil((steps?.length ?? 0) / ROWS_PER_PAGE));
  const paginatedSteps = useMemo(() => {
    const start = page * ROWS_PER_PAGE;
    return (steps ?? []).slice(start, start + ROWS_PER_PAGE);
  }, [steps, page]);

  const hasInterval = (steps?.[0]?.a !== undefined);
  const hasGx = (steps?.[0]?.gxn !== undefined);

  const exportToExcel = async () => {
    try {
      const XLSX = await import('xlsx');
      const data = (steps ?? []).map((s: IterationStep) => {
        const row: any = { Iteración: s?.iteration ?? 0 };
        if (hasInterval) {
          row['a'] = s?.a?.toFixed?.(8) ?? '';
          row['b'] = s?.b?.toFixed?.(8) ?? '';
        }
        if (s?.xnPrev !== undefined) row['x_anterior'] = s?.xnPrev?.toFixed?.(8) ?? '';
        row['x_n'] = s?.xn?.toFixed?.(8) ?? '';
        row['f(x_n)'] = s?.fxn?.toFixed?.(8) ?? '';
        if (hasGx) row['g(x_n)'] = s?.gxn?.toFixed?.(8) ?? '';
        row['Error'] = s?.error?.toFixed?.(10) ?? '';
        return row;
      });
      const ws = XLSX.utils.json_to_sheet(data);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Iteraciones');
      XLSX.writeFile(wb, `NuMethLab_${result?.methodName ?? 'resultado'}.xlsx`);
      toast.success('Archivo Excel descargado');
    } catch (err: any) {
      console.error('Error exporting:', err);
      toast.error('Error al exportar');
    }
  };

  return (
    <div>
      {/* Result Summary */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4 }}
        className={`max-w-2xl mx-auto mb-8 p-6 rounded-lg shadow-[var(--shadow-lg)] border-2 ${
          result?.success
            ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800'
            : 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800'
        }`}
      >
        <div className="flex items-start gap-3">
          {result?.success ? (
            <CheckCircle2 className="w-6 h-6 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
          ) : (
            <XCircle className="w-6 h-6 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          )}
          <div>
            <h3 className="font-display font-bold text-lg mb-1">
              {result?.success ? 'Raíz Encontrada' : 'Resultado'}
            </h3>
            <p className="text-sm mb-3 text-muted-foreground">{result?.message ?? ''}</p>
            {result?.success && (
              <div className="flex flex-wrap gap-4">
                <div className="bg-background/80 rounded-md px-4 py-2">
                  <span className="text-xs text-muted-foreground block">Raíz</span>
                  <span className="font-mono font-bold text-lg text-primary">
                    x = {result?.root?.toFixed?.(8) ?? 'N/A'}
                  </span>
                </div>
                <div className="bg-background/80 rounded-md px-4 py-2">
                  <span className="text-xs text-muted-foreground block">Iteraciones</span>
                  <span className="font-mono font-bold text-lg">{steps?.length ?? 0}</span>
                </div>
                <div className="bg-background/80 rounded-md px-4 py-2">
                  <span className="text-xs text-muted-foreground block">Error final</span>
                  <span className="font-mono font-bold text-lg">
                    {steps?.[steps.length - 1]?.error?.toExponential?.(4) ?? 'N/A'}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </motion.div>

      {/* Tabs */}
      <div className="flex items-center justify-center gap-2 mb-6">
        <Button
          variant={activeTab === 'chart' ? 'default' : 'outline'}
          size="sm"
          onClick={() => setActiveTab('chart')}
          className="gap-1.5"
        >
          <LineChart className="w-4 h-4" />
          Gráfica
        </Button>
        <Button
          variant={activeTab === 'table' ? 'default' : 'outline'}
          size="sm"
          onClick={() => setActiveTab('table')}
          className="gap-1.5"
        >
          <Table2 className="w-4 h-4" />
          Tabla de Iteraciones
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={exportToExcel}
          className="gap-1.5"
        >
          <Download className="w-4 h-4" />
          Excel
        </Button>
      </div>

      {/* Chart Tab */}
      {activeTab === 'chart' && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3 }}
          className="bg-card rounded-lg p-4 md:p-6 shadow-[var(--shadow-md)]"
        >
          <FunctionChart
            functionPoints={result?.functionPoints ?? []}
            rootPoints={result?.rootPoints ?? []}
            root={result?.root}
            methodName={result?.methodName ?? ''}
          />
        </motion.div>
      )}

      {/* Table Tab */}
      {activeTab === 'table' && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3 }}
          className="bg-card rounded-lg shadow-[var(--shadow-md)] overflow-hidden"
        >
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead className="font-semibold text-center">Iter.</TableHead>
                  {hasInterval && (
                    <>
                      <TableHead className="font-semibold text-center">a</TableHead>
                      <TableHead className="font-semibold text-center">b</TableHead>
                    </>
                  )}
                  {!hasInterval && steps?.[0]?.xnPrev !== undefined && (
                    <TableHead className="font-semibold text-center">x anterior</TableHead>
                  )}
                  <TableHead className="font-semibold text-center">x_n</TableHead>
                  <TableHead className="font-semibold text-center">f(x_n)</TableHead>
                  {hasGx && <TableHead className="font-semibold text-center">g(x_n)</TableHead>}
                  <TableHead className="font-semibold text-center">Error</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(paginatedSteps ?? []).map((step: IterationStep, idx: number) => (
                  <TableRow key={step?.iteration ?? idx} className="font-mono text-sm hover:bg-muted/30">
                    <TableCell className="text-center font-semibold">{step?.iteration ?? ''}</TableCell>
                    {hasInterval && (
                      <>
                        <TableCell className="text-center">{step?.a?.toFixed?.(6) ?? ''}</TableCell>
                        <TableCell className="text-center">{step?.b?.toFixed?.(6) ?? ''}</TableCell>
                      </>
                    )}
                    {!hasInterval && step?.xnPrev !== undefined && (
                      <TableCell className="text-center">{step?.xnPrev?.toFixed?.(6) ?? ''}</TableCell>
                    )}
                    <TableCell className="text-center font-semibold text-primary">{step?.xn?.toFixed?.(6) ?? ''}</TableCell>
                    <TableCell className="text-center">{step?.fxn?.toFixed?.(6) ?? ''}</TableCell>
                    {hasGx && <TableCell className="text-center">{step?.gxn?.toFixed?.(6) ?? ''}</TableCell>}
                    <TableCell className="text-center">{step?.error?.toExponential?.(4) ?? ''}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t">
              <span className="text-sm text-muted-foreground">
                Página {page + 1} de {totalPages} ({steps?.length ?? 0} iteraciones)
              </span>
              <div className="flex gap-1">
                <Button
                  variant="outline"
                  size="icon"
                  disabled={page === 0}
                  onClick={() => setPage((p: number) => Math.max(0, p - 1))}
                >
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  disabled={page >= totalPages - 1}
                  onClick={() => setPage((p: number) => Math.min(totalPages - 1, p + 1))}
                >
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          )}
        </motion.div>
      )}

      {/* Step-by-step collapsible */}
      <StepByStepDisplay steps={steps} summary={result?.summary ?? ''} methodName={result?.methodName ?? ''} />
    </div>
  );
}
