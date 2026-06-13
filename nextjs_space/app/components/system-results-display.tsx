'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, XCircle, Download, ChevronLeft, ChevronRight, Table2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { SystemResult, SystemIterationStep } from '@/lib/numerical-methods';
import StepByStepDisplay from './step-by-step-display';
import { toast } from 'sonner';

interface SystemResultsDisplayProps {
  result: SystemResult;
}

const ROWS_PER_PAGE = 10;

export default function SystemResultsDisplay({ result }: SystemResultsDisplayProps) {
  const [page, setPage] = useState(0);
  const steps = result?.steps ?? [];
  const variables = result?.variables ?? [];
  const totalPages = Math.max(1, Math.ceil(steps.length / ROWS_PER_PAGE));
  const paginatedSteps = steps.slice(page * ROWS_PER_PAGE, (page + 1) * ROWS_PER_PAGE);

  const exportToExcel = async () => {
    try {
      const XLSX = await import('xlsx');
      const data = steps.map((s: SystemIterationStep) => {
        const row: any = { Iteración: s.iteration };
        variables.forEach((v, idx) => {
          row[v] = s.x[idx]?.toFixed(8) ?? '';
        });
        variables.forEach((v, idx) => {
          row[`f_${idx + 1}`] = s.fx[idx]?.toFixed(8) ?? '';
        });
        row['Error'] = s.error?.toFixed(10) ?? '';
        return row;
      });
      const ws = XLSX.utils.json_to_sheet(data);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Sistema');
      XLSX.writeFile(wb, `NuMethLab_Sistema.xlsx`);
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
        className={`max-w-3xl mx-auto mb-8 p-6 rounded-lg shadow-[var(--shadow-lg)] border-2 ${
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
          <div className="flex-1">
            <h3 className="font-display font-bold text-lg mb-1">
              {result?.success ? 'Sistema Resuelto' : 'Resultado del Sistema'}
            </h3>
            <p className="text-sm mb-3 text-muted-foreground">{result?.message ?? ''}</p>
            {result?.success && (
              <div className="flex flex-wrap gap-3">
                {variables.map((v, idx) => (
                  <div key={v} className="bg-background/80 rounded-md px-4 py-2">
                    <span className="text-xs text-muted-foreground block">{v}</span>
                    <span className="font-mono font-bold text-lg text-primary">
                      {result.root[idx]?.toFixed(8) ?? 'N/A'}
                    </span>
                  </div>
                ))}
                <div className="bg-background/80 rounded-md px-4 py-2">
                  <span className="text-xs text-muted-foreground block">Iteraciones</span>
                  <span className="font-mono font-bold text-lg">{steps.length}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </motion.div>

      {/* Table */}
      <div className="flex items-center justify-center gap-2 mb-4">
        <Button variant="default" size="sm" className="gap-1.5">
          <Table2 className="w-4 h-4" />
          Tabla de Iteraciones
        </Button>
        <Button variant="outline" size="sm" onClick={exportToExcel} className="gap-1.5">
          <Download className="w-4 h-4" />
          Excel
        </Button>
      </div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.3 }}
        className="bg-card rounded-lg shadow-[var(--shadow-md)] overflow-hidden max-w-4xl mx-auto"
      >
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead className="font-semibold text-center">Iter.</TableHead>
                {variables.map(v => (
                  <TableHead key={v} className="font-semibold text-center">{v}</TableHead>
                ))}
                {variables.map((_, idx) => (
                  <TableHead key={`f${idx}`} className="font-semibold text-center">f_{idx + 1}</TableHead>
                ))}
                <TableHead className="font-semibold text-center">Error</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedSteps.map((step, idx) => (
                <TableRow key={step.iteration ?? idx} className="font-mono text-sm hover:bg-muted/30">
                  <TableCell className="text-center font-semibold">{step.iteration}</TableCell>
                  {variables.map((v, vIdx) => (
                    <TableCell key={v} className="text-center font-semibold text-primary">
                      {step.x[vIdx]?.toFixed(6) ?? ''}
                    </TableCell>
                  ))}
                  {variables.map((_, vIdx) => (
                    <TableCell key={`fv${vIdx}`} className="text-center">
                      {step.fx[vIdx]?.toFixed(6) ?? ''}
                    </TableCell>
                  ))}
                  <TableCell className="text-center">{step.error?.toExponential(4) ?? ''}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t">
            <span className="text-sm text-muted-foreground">
              Página {page + 1} de {totalPages} ({steps.length} iteraciones)
            </span>
            <div className="flex gap-1">
              <Button variant="outline" size="icon" disabled={page === 0} onClick={() => setPage(p => Math.max(0, p - 1))}>
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <Button variant="outline" size="icon" disabled={page >= totalPages - 1} onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}>
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}
      </motion.div>

      {/* Step-by-step collapsible */}
      <StepByStepDisplay steps={steps} summary={result?.summary ?? ''} methodName={result?.methodName ?? ''} />
    </div>
  );
}
