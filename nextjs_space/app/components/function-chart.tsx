'use client';

import { useMemo } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ReferenceLine,
  ScatterChart,
  Scatter,
  ComposedChart,
  Legend,
} from 'recharts';

interface FunctionChartProps {
  functionPoints: { x: number; y: number }[];
  rootPoints: { x: number; y: number; iteration: number }[];
  root?: number;
  methodName: string;
}

export default function FunctionChart({ functionPoints, rootPoints, root, methodName }: FunctionChartProps) {
  const safePoints = useMemo(() => (functionPoints ?? []), [functionPoints]);
  const safeRootPoints = useMemo(() => (rootPoints ?? []), [rootPoints]);

  const chartData = useMemo(() => {
    return (safePoints ?? []).map((p: any) => ({
      x: p?.x ?? 0,
      fx: p?.y ?? 0,
    }));
  }, [safePoints]);

  const scatterData = useMemo(() => {
    return (safeRootPoints ?? []).map((p: any) => ({
      x: p?.x ?? 0,
      fx: p?.y ?? 0,
      iteration: p?.iteration ?? 0,
    }));
  }, [safeRootPoints]);

  const errorData = useMemo(() => {
    return (safeRootPoints ?? []).map((p: any) => ({
      iteration: p?.iteration ?? 0,
      x: p?.x ?? 0,
    }));
  }, [safeRootPoints]);

  if ((safePoints?.length ?? 0) === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-muted-foreground">
        No hay datos para graficar.
      </div>
    );
  }

  const yValues = (chartData ?? []).map((d: any) => d?.fx ?? 0).filter((v: any) => isFinite(v));
  const yMin = Math.min(...(yValues?.length ? yValues : [0]));
  const yMax = Math.max(...(yValues?.length ? yValues : [0]));
  const yPadding = Math.max(Math.abs(yMax - yMin) * 0.1, 0.5);

  return (
    <div>
      {/* Main function chart */}
      <div className="mb-4">
        <h3 className="font-display font-semibold text-base mb-3">Gráfica de f(x) — {methodName ?? ''}</h3>
        <div style={{ width: '100%', height: 350 }}>
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartData} margin={{ top: 10, right: 20, left: 10, bottom: 30 }}>
              <XAxis
                dataKey="x"
                type="number"
                domain={['auto', 'auto']}
                tickFormatter={(v: any) => (typeof v === 'number' ? v?.toFixed?.(2) ?? '' : '')}
                tickLine={false}
                tick={{ fontSize: 10 }}
                label={{ value: 'x', position: 'insideBottom', offset: -15, style: { textAnchor: 'middle', fontSize: 11 } }}
              />
              <YAxis
                type="number"
                domain={[yMin - yPadding, yMax + yPadding]}
                tickFormatter={(v: any) => (typeof v === 'number' ? v?.toFixed?.(2) ?? '' : '')}
                tickLine={false}
                tick={{ fontSize: 10 }}
                label={{ value: 'f(x)', angle: -90, position: 'insideLeft', style: { textAnchor: 'middle', fontSize: 11 } }}
              />
              <Tooltip
                contentStyle={{ fontSize: 11 }}
                formatter={(val: any) => [typeof val === 'number' ? val?.toFixed?.(6) ?? '' : '', 'f(x)']}
                labelFormatter={(val: any) => `x = ${typeof val === 'number' ? val?.toFixed?.(6) ?? '' : val}`}
              />
              <Legend verticalAlign="top" wrapperStyle={{ fontSize: 11 }} />
              <ReferenceLine y={0} stroke="hsl(190, 10%, 60%)" strokeDasharray="4 4" />
              {root !== undefined && isFinite(root) && (
                <ReferenceLine x={root} stroke="#10b981" strokeDasharray="4 4" label={{ value: 'Raíz', fill: '#10b981', fontSize: 10 }} />
              )}
              <Line
                name="f(x)"
                type="monotone"
                dataKey="fx"
                stroke="#0d9488"
                strokeWidth={2}
                dot={false}
                isAnimationActive={true}
              />
              <Scatter
                name="Aproximaciones"
                data={scatterData}
                fill="#f59e0b"
                stroke="#d97706"
                strokeWidth={1}
                r={4}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Convergence chart */}
      {(errorData?.length ?? 0) > 1 && (
        <div>
          <h3 className="font-display font-semibold text-base mb-3">Convergencia de x_n</h3>
          <div style={{ width: '100%', height: 250 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={errorData} margin={{ top: 10, right: 20, left: 10, bottom: 30 }}>
                <XAxis
                  dataKey="iteration"
                  tickLine={false}
                  tick={{ fontSize: 10 }}
                  label={{ value: 'Iteración', position: 'insideBottom', offset: -15, style: { textAnchor: 'middle', fontSize: 11 } }}
                />
                <YAxis
                  tickFormatter={(v: any) => (typeof v === 'number' ? v?.toFixed?.(4) ?? '' : '')}
                  tickLine={false}
                  tick={{ fontSize: 10 }}
                  label={{ value: 'x_n', angle: -90, position: 'insideLeft', style: { textAnchor: 'middle', fontSize: 11 } }}
                />
                <Tooltip contentStyle={{ fontSize: 11 }} />
                <Legend verticalAlign="top" wrapperStyle={{ fontSize: 11 }} />
                <Line
                  name="x_n"
                  type="monotone"
                  dataKey="x"
                  stroke="#06b6d4"
                  strokeWidth={2}
                  dot={{ r: 3, fill: '#06b6d4' }}
                  isAnimationActive={true}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
}
