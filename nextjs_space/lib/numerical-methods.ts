import { create, all } from 'mathjs';

const math = create(all, {});

export interface IterationStep {
  iteration: number;
  a?: number;
  b?: number;
  xn: number;
  fxn: number;
  error: number;
  fa?: number;
  fb?: number;
  gxn?: number;
  xnPrev?: number;
  description: string;
}

export interface MethodResult {
  success: boolean;
  root: number;
  steps: IterationStep[];
  message: string;
  functionPoints: { x: number; y: number }[];
  rootPoints: { x: number; y: number; iteration: number }[];
  methodName: string;
  summary: string;
}

export interface SystemIterationStep {
  iteration: number;
  x: number[];
  fx: number[];
  error: number;
  jacobian?: number[][];
  description: string;
}

export interface SystemResult {
  success: boolean;
  root: number[];
  steps: SystemIterationStep[];
  message: string;
  methodName: string;
  summary: string;
  variables: string[];
}

function safeEval(expr: string, x: number): number {
  try {
    const result = math.evaluate(expr, { x, e: Math.E, pi: Math.PI, PI: Math.PI });
    if (typeof result === 'number' && isFinite(result)) return result;
    return NaN;
  } catch {
    return NaN;
  }
}

function safeEvalMulti(expr: string, vars: Record<string, number>): number {
  try {
    const scope = { ...vars, e: Math.E, pi: Math.PI, PI: Math.PI };
    const result = math.evaluate(expr, scope);
    if (typeof result === 'number' && isFinite(result)) return result;
    return NaN;
  } catch {
    return NaN;
  }
}

function generateFunctionPoints(expr: string, xMin: number, xMax: number, numPoints: number = 200): { x: number; y: number }[] {
  const points: { x: number; y: number }[] = [];
  const step = (xMax - xMin) / numPoints;
  for (let i = 0; i <= numPoints; i++) {
    const x = xMin + i * step;
    const y = safeEval(expr, x);
    if (isFinite(y) && Math.abs(y) < 1e10) {
      points.push({ x: parseFloat(x.toFixed(8)), y: parseFloat(y.toFixed(8)) });
    }
  }
  return points;
}

function computeDerivative(expr: string, x: number, h: number = 1e-8): number {
  const fPlus = safeEval(expr, x + h);
  const fMinus = safeEval(expr, x - h);
  if (!isFinite(fPlus) || !isFinite(fMinus)) return NaN;
  return (fPlus - fMinus) / (2 * h);
}

function fmt(n: number, decimals: number = 8): string {
  if (isNaN(n)) return 'NaN';
  if (!isFinite(n)) return n > 0 ? '+∞' : '-∞';
  return n.toFixed(decimals);
}

export function bisection(
  expr: string,
  a: number,
  b: number,
  tol: number,
  maxIter: number
): MethodResult {
  const steps: IterationStep[] = [];
  const rootPoints: { x: number; y: number; iteration: number }[] = [];
  let fa = safeEval(expr, a);
  let fb = safeEval(expr, b);

  if (isNaN(fa) || isNaN(fb)) {
    return { success: false, root: NaN, steps: [], message: 'No se puede evaluar la función en los extremos dados.', functionPoints: [], rootPoints: [], methodName: 'Bisección', summary: '' };
  }

  if (fa * fb > 0) {
    return { success: false, root: NaN, steps: [], message: 'f(a) y f(b) deben tener signos opuestos. Verifica el intervalo.', functionPoints: generateFunctionPoints(expr, a, b), rootPoints: [], methodName: 'Bisección', summary: `Se verificó que f(${fmt(a,4)}) = ${fmt(fa,6)} y f(${fmt(b,4)}) = ${fmt(fb,6)} tienen el mismo signo. El teorema de Bolzano requiere signos opuestos.` };
  }

  let prevC = (a + b) / 2;
  const summaryParts: string[] = [
    `Método de Bisección aplicado a f(x) = ${expr}`,
    `Intervalo inicial: [${fmt(a,4)}, ${fmt(b,4)}]`,
    `f(a) = ${fmt(fa,6)}, f(b) = ${fmt(fb,6)} → signos opuestos ✓`,
    `Tolerancia: ${tol}, Máx. iteraciones: ${maxIter}`,
  ];

  for (let i = 1; i <= maxIter; i++) {
    const c = (a + b) / 2;
    const fc = safeEval(expr, c);
    const error = i === 1 ? Math.abs(b - a) / 2 : Math.abs(c - prevC);

    let desc = `Iteración ${i}:\n`;
    desc += `  Intervalo actual: [${fmt(a,6)}, ${fmt(b,6)}]\n`;
    desc += `  Punto medio: c = (${fmt(a,6)} + ${fmt(b,6)}) / 2 = ${fmt(c,6)}\n`;
    desc += `  f(c) = f(${fmt(c,6)}) = ${fmt(fc,6)}\n`;
    desc += `  Error: |c - c_anterior| = ${fmt(error,10)}\n`;

    if (Math.abs(fc) < 1e-15 || error < tol) {
      desc += `  ✅ Se alcanzó la tolerancia (error ${fmt(error,10)} < ${tol}). Raíz ≈ ${fmt(c,8)}`;
    } else if (fa * fc < 0) {
      desc += `  f(a)·f(c) = ${fmt(fa,6)} × ${fmt(fc,6)} = ${fmt(fa*fc,6)} < 0\n`;
      desc += `  → La raíz está en [${fmt(a,6)}, ${fmt(c,6)}]. Se actualiza b = ${fmt(c,6)}`;
    } else {
      desc += `  f(a)·f(c) = ${fmt(fa,6)} × ${fmt(fc,6)} = ${fmt(fa*fc,6)} > 0\n`;
      desc += `  → La raíz está en [${fmt(c,6)}, ${fmt(b,6)}]. Se actualiza a = ${fmt(c,6)}`;
    }

    steps.push({ iteration: i, a, b, xn: c, fxn: fc, error, fa, fb, description: desc });
    rootPoints.push({ x: c, y: fc, iteration: i });

    if (Math.abs(fc) < 1e-15 || error < tol) {
      const xMin = Math.min(a, b) - Math.abs(b - a) * 0.3;
      const xMax = Math.max(a, b) + Math.abs(b - a) * 0.3;
      summaryParts.push(`Convergió en ${i} iteraciones. Raíz ≈ ${fmt(c,8)}`);
      return { success: true, root: c, steps, message: `Raíz encontrada en x = ${c.toFixed(8)} después de ${i} iteraciones.`, functionPoints: generateFunctionPoints(expr, xMin, xMax), rootPoints, methodName: 'Bisección', summary: summaryParts.join('\n') };
    }

    if (fa * fc < 0) { b = c; fb = fc; }
    else { a = c; fa = fc; }
    prevC = c;
  }

  const c = (a + b) / 2;
  const xMin = Math.min(a, b) - Math.abs(b - a) * 0.3;
  const xMax = Math.max(a, b) + Math.abs(b - a) * 0.3;
  summaryParts.push(`No convergió en ${maxIter} iteraciones. Última aprox: ${fmt(c,8)}`);
  return { success: false, root: c, steps, message: `No se alcanzó la tolerancia en ${maxIter} iteraciones. Última aproximación: x = ${c.toFixed(8)}`, functionPoints: generateFunctionPoints(expr, xMin, xMax), rootPoints, methodName: 'Bisección', summary: summaryParts.join('\n') };
}

export function regulaFalsi(
  expr: string,
  a: number,
  b: number,
  tol: number,
  maxIter: number
): MethodResult {
  const steps: IterationStep[] = [];
  const rootPoints: { x: number; y: number; iteration: number }[] = [];
  let fa = safeEval(expr, a);
  let fb = safeEval(expr, b);

  if (isNaN(fa) || isNaN(fb)) {
    return { success: false, root: NaN, steps: [], message: 'No se puede evaluar la función en los extremos dados.', functionPoints: [], rootPoints: [], methodName: 'Regla Falsa', summary: '' };
  }

  if (fa * fb > 0) {
    return { success: false, root: NaN, steps: [], message: 'f(a) y f(b) deben tener signos opuestos. Verifica el intervalo.', functionPoints: generateFunctionPoints(expr, a, b), rootPoints: [], methodName: 'Regla Falsa', summary: '' };
  }

  let prevC = a;
  const summaryParts: string[] = [
    `Método de Regla Falsa aplicado a f(x) = ${expr}`,
    `Intervalo inicial: [${fmt(a,4)}, ${fmt(b,4)}]`,
    `Tolerancia: ${tol}`,
  ];

  for (let i = 1; i <= maxIter; i++) {
    const c = (a * fb - b * fa) / (fb - fa);
    const fc = safeEval(expr, c);
    const error = i === 1 ? Math.abs(b - a) : Math.abs(c - prevC);

    let desc = `Iteración ${i}:\n`;
    desc += `  Intervalo: [${fmt(a,6)}, ${fmt(b,6)}], f(a)=${fmt(fa,6)}, f(b)=${fmt(fb,6)}\n`;
    desc += `  Fórmula: c = (a·f(b) - b·f(a)) / (f(b) - f(a))\n`;
    desc += `  c = (${fmt(a,6)}×${fmt(fb,6)} - ${fmt(b,6)}×${fmt(fa,6)}) / (${fmt(fb,6)} - ${fmt(fa,6)})\n`;
    desc += `  c = ${fmt(c,6)}\n`;
    desc += `  f(c) = ${fmt(fc,6)}, Error = ${fmt(error,10)}\n`;

    if (Math.abs(fc) < 1e-15 || error < tol) {
      desc += `  ✅ Convergencia alcanzada. Raíz ≈ ${fmt(c,8)}`;
    } else if (fa * fc < 0) {
      desc += `  f(a)·f(c) < 0 → Raíz en [${fmt(a,6)}, ${fmt(c,6)}]. b = ${fmt(c,6)}`;
    } else {
      desc += `  f(a)·f(c) > 0 → Raíz en [${fmt(c,6)}, ${fmt(b,6)}]. a = ${fmt(c,6)}`;
    }

    steps.push({ iteration: i, a, b, xn: c, fxn: fc, error, fa, fb, description: desc });
    rootPoints.push({ x: c, y: fc, iteration: i });

    if (Math.abs(fc) < 1e-15 || error < tol) {
      const xMin = Math.min(a, b) - Math.abs(b - a) * 0.3;
      const xMax = Math.max(a, b) + Math.abs(b - a) * 0.3;
      summaryParts.push(`Convergió en ${i} iteraciones. Raíz ≈ ${fmt(c,8)}`);
      return { success: true, root: c, steps, message: `Raíz encontrada en x = ${c.toFixed(8)} después de ${i} iteraciones.`, functionPoints: generateFunctionPoints(expr, xMin, xMax), rootPoints, methodName: 'Regla Falsa', summary: summaryParts.join('\n') };
    }

    if (fa * fc < 0) { b = c; fb = fc; }
    else { a = c; fa = fc; }
    prevC = c;
  }

  const c = (a * fb - b * fa) / (fb - fa);
  const xMin = Math.min(a, b) - Math.abs(b - a) * 0.3;
  const xMax = Math.max(a, b) + Math.abs(b - a) * 0.3;
  return { success: false, root: c, steps, message: `No se alcanzó la tolerancia en ${maxIter} iteraciones. Última aproximación: x = ${c.toFixed(8)}`, functionPoints: generateFunctionPoints(expr, xMin, xMax), rootPoints, methodName: 'Regla Falsa', summary: summaryParts.join('\n') };
}

export function newtonRaphson(
  expr: string,
  x0: number,
  tol: number,
  maxIter: number,
  derivativeExpr?: string
): MethodResult {
  const steps: IterationStep[] = [];
  const rootPoints: { x: number; y: number; iteration: number }[] = [];
  let xn = x0;

  const summaryParts: string[] = [
    `Método de Newton-Raphson aplicado a f(x) = ${expr}`,
    derivativeExpr ? `Derivada proporcionada: f'(x) = ${derivativeExpr}` : 'Derivada calculada numéricamente',
    `Valor inicial: x₀ = ${fmt(x0,4)}`,
    `Tolerancia: ${tol}`,
  ];

  for (let i = 1; i <= maxIter; i++) {
    const fxn = safeEval(expr, xn);
    const dfxn = derivativeExpr ? safeEval(derivativeExpr, xn) : computeDerivative(expr, xn);

    if (isNaN(fxn) || isNaN(dfxn)) {
      return { success: false, root: xn, steps, message: `Error al evaluar la función o su derivada en x = ${xn}.`, functionPoints: generateFunctionPoints(expr, x0 - 5, x0 + 5), rootPoints, methodName: 'Newton-Raphson', summary: summaryParts.join('\n') };
    }

    if (Math.abs(dfxn) < 1e-15) {
      return { success: false, root: xn, steps, message: `Derivada cercana a cero en x = ${xn}. El método no puede continuar.`, functionPoints: generateFunctionPoints(expr, x0 - 5, x0 + 5), rootPoints, methodName: 'Newton-Raphson', summary: summaryParts.join('\n') };
    }

    const xn1 = xn - fxn / dfxn;
    const error = Math.abs(xn1 - xn);
    const fxn1 = safeEval(expr, xn1);

    let desc = `Iteración ${i}:\n`;
    desc += `  x_n = ${fmt(xn,6)}\n`;
    desc += `  f(x_n) = f(${fmt(xn,6)}) = ${fmt(fxn,6)}\n`;
    desc += `  f'(x_n) = ${fmt(dfxn,6)}\n`;
    desc += `  Fórmula: x_{n+1} = x_n - f(x_n)/f'(x_n)\n`;
    desc += `  x_{n+1} = ${fmt(xn,6)} - (${fmt(fxn,6)})/(${fmt(dfxn,6)}) = ${fmt(xn1,6)}\n`;
    desc += `  Error: |x_{n+1} - x_n| = |${fmt(xn1,6)} - ${fmt(xn,6)}| = ${fmt(error,10)}\n`;

    if (error < tol || Math.abs(fxn1) < 1e-15) {
      desc += `  ✅ Convergencia alcanzada. Raíz ≈ ${fmt(xn1,8)}`;
    } else {
      desc += `  → Continúa iterando con x_n = ${fmt(xn1,6)}`;
    }

    steps.push({ iteration: i, xn: xn1, fxn: fxn1, error, xnPrev: xn, description: desc });
    rootPoints.push({ x: xn1, y: fxn1, iteration: i });

    if (error < tol || Math.abs(fxn1) < 1e-15) {
      const xMin = Math.min(x0, xn1) - 3;
      const xMax = Math.max(x0, xn1) + 3;
      summaryParts.push(`Convergió en ${i} iteraciones. Raíz ≈ ${fmt(xn1,8)}`);
      return { success: true, root: xn1, steps, message: `Raíz encontrada en x = ${xn1.toFixed(8)} después de ${i} iteraciones.`, functionPoints: generateFunctionPoints(expr, xMin, xMax), rootPoints, methodName: 'Newton-Raphson', summary: summaryParts.join('\n') };
    }

    xn = xn1;
  }

  const xMin = Math.min(x0, xn) - 3;
  const xMax = Math.max(x0, xn) + 3;
  return { success: false, root: xn, steps, message: `No se alcanzó la tolerancia en ${maxIter} iteraciones. Última aproximación: x = ${xn.toFixed(8)}`, functionPoints: generateFunctionPoints(expr, xMin, xMax), rootPoints, methodName: 'Newton-Raphson', summary: summaryParts.join('\n') };
}

export function secante(
  expr: string,
  x0: number,
  x1: number,
  tol: number,
  maxIter: number
): MethodResult {
  const steps: IterationStep[] = [];
  const rootPoints: { x: number; y: number; iteration: number }[] = [];
  let xPrev = x0;
  let xCurr = x1;

  const summaryParts: string[] = [
    `Método de la Secante aplicado a f(x) = ${expr}`,
    `Valores iniciales: x₀ = ${fmt(x0,4)}, x₁ = ${fmt(x1,4)}`,
    `Tolerancia: ${tol}`,
  ];

  for (let i = 1; i <= maxIter; i++) {
    const fPrev = safeEval(expr, xPrev);
    const fCurr = safeEval(expr, xCurr);

    if (isNaN(fPrev) || isNaN(fCurr)) {
      return { success: false, root: xCurr, steps, message: `Error al evaluar la función.`, functionPoints: generateFunctionPoints(expr, Math.min(x0, x1) - 3, Math.max(x0, x1) + 3), rootPoints, methodName: 'Secante', summary: summaryParts.join('\n') };
    }

    if (Math.abs(fCurr - fPrev) < 1e-15) {
      return { success: false, root: xCurr, steps, message: `División por cero: f(x_n) ≈ f(x_{n-1}). El método no puede continuar.`, functionPoints: generateFunctionPoints(expr, Math.min(x0, x1) - 3, Math.max(x0, x1) + 3), rootPoints, methodName: 'Secante', summary: summaryParts.join('\n') };
    }

    const xNext = xCurr - fCurr * (xCurr - xPrev) / (fCurr - fPrev);
    const error = Math.abs(xNext - xCurr);
    const fNext = safeEval(expr, xNext);

    let desc = `Iteración ${i}:\n`;
    desc += `  x_{n-1} = ${fmt(xPrev,6)}, x_n = ${fmt(xCurr,6)}\n`;
    desc += `  f(x_{n-1}) = ${fmt(fPrev,6)}, f(x_n) = ${fmt(fCurr,6)}\n`;
    desc += `  Fórmula: x_{n+1} = x_n - f(x_n)·(x_n - x_{n-1}) / (f(x_n) - f(x_{n-1}))\n`;
    desc += `  x_{n+1} = ${fmt(xCurr,6)} - ${fmt(fCurr,6)}×(${fmt(xCurr,6)} - ${fmt(xPrev,6)}) / (${fmt(fCurr,6)} - ${fmt(fPrev,6)})\n`;
    desc += `  x_{n+1} = ${fmt(xNext,6)}\n`;
    desc += `  f(x_{n+1}) = ${fmt(fNext,6)}, Error = ${fmt(error,10)}\n`;

    if (error < tol || Math.abs(fNext) < 1e-15) {
      desc += `  ✅ Convergencia alcanzada. Raíz ≈ ${fmt(xNext,8)}`;
    } else {
      desc += `  → Continúa con x_{n-1} = ${fmt(xCurr,6)}, x_n = ${fmt(xNext,6)}`;
    }

    steps.push({ iteration: i, xn: xNext, fxn: fNext, error, xnPrev: xCurr, description: desc });
    rootPoints.push({ x: xNext, y: fNext, iteration: i });

    if (error < tol || Math.abs(fNext) < 1e-15) {
      const xMin = Math.min(x0, x1, xNext) - 3;
      const xMax = Math.max(x0, x1, xNext) + 3;
      summaryParts.push(`Convergió en ${i} iteraciones. Raíz ≈ ${fmt(xNext,8)}`);
      return { success: true, root: xNext, steps, message: `Raíz encontrada en x = ${xNext.toFixed(8)} después de ${i} iteraciones.`, functionPoints: generateFunctionPoints(expr, xMin, xMax), rootPoints, methodName: 'Secante', summary: summaryParts.join('\n') };
    }

    xPrev = xCurr;
    xCurr = xNext;
  }

  const xMin = Math.min(x0, x1, xCurr) - 3;
  const xMax = Math.max(x0, x1, xCurr) + 3;
  return { success: false, root: xCurr, steps, message: `No se alcanzó la tolerancia en ${maxIter} iteraciones. Última aproximación: x = ${xCurr.toFixed(8)}`, functionPoints: generateFunctionPoints(expr, xMin, xMax), rootPoints, methodName: 'Secante', summary: summaryParts.join('\n') };
}

export function puntoFijo(
  expr: string,
  gExpr: string,
  x0: number,
  tol: number,
  maxIter: number
): MethodResult {
  const steps: IterationStep[] = [];
  const rootPoints: { x: number; y: number; iteration: number }[] = [];
  let xn = x0;

  const summaryParts: string[] = [
    `Método de Punto Fijo aplicado a f(x) = ${expr}`,
    `Función de iteración: g(x) = ${gExpr}`,
    `Valor inicial: x₀ = ${fmt(x0,4)}`,
    `Tolerancia: ${tol}`,
  ];

  for (let i = 1; i <= maxIter; i++) {
    const gxn = safeEval(gExpr, xn);
    const fxn = safeEval(expr, gxn);

    if (isNaN(gxn)) {
      return { success: false, root: xn, steps, message: `Error al evaluar g(x) en x = ${xn}.`, functionPoints: generateFunctionPoints(expr, x0 - 5, x0 + 5), rootPoints, methodName: 'Punto Fijo', summary: summaryParts.join('\n') };
    }

    const error = Math.abs(gxn - xn);

    let desc = `Iteración ${i}:\n`;
    desc += `  x_n = ${fmt(xn,6)}\n`;
    desc += `  g(x_n) = g(${fmt(xn,6)}) = ${fmt(gxn,6)}\n`;
    desc += `  x_{n+1} = g(x_n) = ${fmt(gxn,6)}\n`;
    desc += `  f(x_{n+1}) = f(${fmt(gxn,6)}) = ${fmt(fxn,6)}\n`;
    desc += `  Error: |x_{n+1} - x_n| = |${fmt(gxn,6)} - ${fmt(xn,6)}| = ${fmt(error,10)}\n`;

    if (error < tol) {
      desc += `  ✅ Convergencia alcanzada. Raíz ≈ ${fmt(gxn,8)}`;
    } else {
      desc += `  → Continúa con x_n = ${fmt(gxn,6)}`;
    }

    steps.push({ iteration: i, xn: gxn, fxn, error, gxn, xnPrev: xn, description: desc });
    rootPoints.push({ x: gxn, y: fxn, iteration: i });

    if (error < tol) {
      const xMin = Math.min(x0, gxn) - 3;
      const xMax = Math.max(x0, gxn) + 3;
      summaryParts.push(`Convergió en ${i} iteraciones. Raíz ≈ ${fmt(gxn,8)}`);
      return { success: true, root: gxn, steps, message: `Raíz encontrada en x = ${gxn.toFixed(8)} después de ${i} iteraciones.`, functionPoints: generateFunctionPoints(expr, xMin, xMax), rootPoints, methodName: 'Punto Fijo', summary: summaryParts.join('\n') };
    }

    if (Math.abs(gxn) > 1e15) {
      return { success: false, root: xn, steps, message: `El método diverge. Intenta con otra función g(x) o un valor inicial diferente.`, functionPoints: generateFunctionPoints(expr, x0 - 5, x0 + 5), rootPoints, methodName: 'Punto Fijo', summary: summaryParts.join('\n') };
    }

    xn = gxn;
  }

  const xMin = Math.min(x0, xn) - 3;
  const xMax = Math.max(x0, xn) + 3;
  return { success: false, root: xn, steps, message: `No se alcanzó la tolerancia en ${maxIter} iteraciones. Última aproximación: x = ${xn.toFixed(8)}`, functionPoints: generateFunctionPoints(expr, xMin, xMax), rootPoints, methodName: 'Punto Fijo', summary: summaryParts.join('\n') };
}

// =============================================
// SISTEMAS DE ECUACIONES (Newton-Raphson Multivariable)
// =============================================

function computeJacobian(
  expressions: string[],
  variables: string[],
  values: Record<string, number>,
  h: number = 1e-7
): number[][] {
  const n = expressions.length;
  const jacobian: number[][] = [];

  for (let i = 0; i < n; i++) {
    jacobian[i] = [];
    for (let j = 0; j < variables.length; j++) {
      const varName = variables[j];
      const valPlus = { ...values, [varName]: values[varName] + h };
      const valMinus = { ...values, [varName]: values[varName] - h };
      const fPlus = safeEvalMulti(expressions[i], valPlus);
      const fMinus = safeEvalMulti(expressions[i], valMinus);
      jacobian[i][j] = (fPlus - fMinus) / (2 * h);
    }
  }

  return jacobian;
}

function solveLinearSystem(A: number[][], b: number[]): number[] | null {
  const n = A.length;
  const aug: number[][] = A.map((row, i) => [...row, b[i]]);

  for (let col = 0; col < n; col++) {
    let maxRow = col;
    for (let row = col + 1; row < n; row++) {
      if (Math.abs(aug[row][col]) > Math.abs(aug[maxRow][col])) maxRow = row;
    }
    [aug[col], aug[maxRow]] = [aug[maxRow], aug[col]];

    if (Math.abs(aug[col][col]) < 1e-14) return null;

    for (let row = col + 1; row < n; row++) {
      const factor = aug[row][col] / aug[col][col];
      for (let k = col; k <= n; k++) {
        aug[row][k] -= factor * aug[col][k];
      }
    }
  }

  const x = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    x[i] = aug[i][n];
    for (let j = i + 1; j < n; j++) {
      x[i] -= aug[i][j] * x[j];
    }
    x[i] /= aug[i][i];
  }

  return x;
}

function formatMatrix(matrix: number[][], decimals: number = 6): string {
  return matrix.map(row => '  [' + row.map(v => fmt(v, decimals).padStart(12)).join(', ') + ']').join('\n');
}

function formatVector(vec: number[], decimals: number = 6): string {
  return '[' + vec.map(v => fmt(v, decimals)).join(', ') + ']';
}

export function detectInputType(input: string): 'single' | 'system' | 'matrix' {
  const trimmed = input.trim();

  // Check if it looks like a matrix: [[...], [...]] or rows with commas/semicolons of numbers only
  if (/^\[\[/.test(trimmed) || /^\d[\d\s,;|\-\.]*$/.test(trimmed.replace(/[\[\]]/g, '').replace(/\n/g, ';'))) {
    const cleaned = trimmed.replace(/[\[\]]/g, '').trim();
    const rows = cleaned.split(/[;\n|]/).filter(r => r.trim());
    if (rows.length > 1) {
      const allNumbers = rows.every(r => {
        const vals = r.trim().split(/[,\s]+/).filter(v => v);
        return vals.every(v => !isNaN(parseFloat(v)));
      });
      if (allNumbers) return 'matrix';
    }
  }

  // Check for multiple functions separated by ; or newlines
  const parts = trimmed.split(/[;\n]/).map(s => s.trim()).filter(s => s.length > 0);
  if (parts.length > 1) {
    return 'system';
  }

  return 'single';
}

export function parseMatrixInput(input: string): { expressions: string[]; variables: string[] } | null {
  try {
    const cleaned = input.replace(/[\[\]]/g, '').trim();
    const rows = cleaned.split(/[;\n|]/).map(r => r.trim()).filter(r => r);

    if (rows.length < 2) return null;

    const matrix: number[][] = rows.map(r =>
      r.split(/[,\s]+/).filter(v => v).map(v => parseFloat(v))
    );

    const n = matrix.length;
    // Expect n rows with n+1 columns (augmented matrix) or n columns
    const cols = matrix[0].length;

    if (cols === n + 1) {
      // Augmented matrix [A|b] → build system f_i(x) = a_i1*x1 + a_i2*x2 + ... - b_i = 0
      const variables = Array.from({ length: n }, (_, i) => `x${i + 1}`);
      const expressions: string[] = [];

      for (let i = 0; i < n; i++) {
        const terms: string[] = [];
        for (let j = 0; j < n; j++) {
          const coef = matrix[i][j];
          if (coef !== 0) {
            terms.push(`${coef}*${variables[j]}`);
          }
        }
        expressions.push(`${terms.join(' + ')} - (${matrix[i][n]})`);
      }

      return { expressions, variables };
    } else if (cols === n) {
      // Square matrix → treat as coefficients with b = 0
      const variables = Array.from({ length: n }, (_, i) => `x${i + 1}`);
      const expressions: string[] = [];

      for (let i = 0; i < n; i++) {
        const terms: string[] = [];
        for (let j = 0; j < n; j++) {
          const coef = matrix[i][j];
          if (coef !== 0) {
            terms.push(`${coef}*${variables[j]}`);
          }
        }
        expressions.push(terms.join(' + '));
      }

      return { expressions, variables };
    }

    return null;
  } catch {
    return null;
  }
}

export function parseSystemInput(input: string): { expressions: string[]; variables: string[] } | null {
  try {
    const parts = input.split(/[;\n]/).map(s => s.trim()).filter(s => s.length > 0);
    if (parts.length < 2) return null;

    // Extract variables from expressions (look for multi-char variables like x1, x2, y, z)
    const allVars = new Set<string>();
    for (const expr of parts) {
      const matches = expr.match(/\b([a-zA-Z]\d*|[a-zA-Z][a-zA-Z0-9]*)\b/g) || [];
      for (const m of matches) {
        if (!['sin', 'cos', 'tan', 'log', 'ln', 'exp', 'sqrt', 'abs', 'pi', 'PI', 'e', 'asin', 'acos', 'atan', 'sinh', 'cosh', 'tanh', 'ceil', 'floor', 'round', 'sign', 'max', 'min', 'pow'].includes(m)) {
          allVars.add(m);
        }
      }
    }

    const variables = Array.from(allVars).sort();
    if (variables.length === 0) return null;

    // Handle equations with = sign (convert "expr1 = expr2" to "expr1 - (expr2)")
    const expressions = parts.map(p => {
      if (p.includes('=')) {
        const [left, right] = p.split('=').map(s => s.trim());
        return `(${left}) - (${right})`;
      }
      return p;
    });

    return { expressions, variables };
  } catch {
    return null;
  }
}

export function newtonRaphsonSystem(
  expressions: string[],
  variables: string[],
  x0: number[],
  tol: number,
  maxIter: number
): SystemResult {
  const n = expressions.length;
  const steps: SystemIterationStep[] = [];
  let xCurr = [...x0];

  const summaryParts: string[] = [
    `Newton-Raphson para Sistema de ${n} ecuaciones`,
    `Funciones: ${expressions.map((e, i) => `f${i+1}(${variables.join(',')}) = ${e}`).join('; ')}`,
    `Variables: ${variables.join(', ')}`,
    `Valores iniciales: ${variables.map((v, i) => `${v}₀ = ${fmt(x0[i],4)}`).join(', ')}`,
    `Tolerancia: ${tol}`,
  ];

  for (let i = 1; i <= maxIter; i++) {
    const currentVars: Record<string, number> = {};
    variables.forEach((v, idx) => { currentVars[v] = xCurr[idx]; });

    const fx = expressions.map(expr => safeEvalMulti(expr, currentVars));

    if (fx.some(v => isNaN(v))) {
      return { success: false, root: xCurr, steps, message: 'Error al evaluar las funciones.', methodName: 'Newton-Raphson (Sistema)', summary: summaryParts.join('\n'), variables };
    }

    const J = computeJacobian(expressions, variables, currentVars);

    // Solve J * delta = -F
    const negF = fx.map(v => -v);
    const delta = solveLinearSystem(J, negF);

    if (!delta) {
      return { success: false, root: xCurr, steps, message: 'Jacobiano singular. No se puede continuar.', methodName: 'Newton-Raphson (Sistema)', summary: summaryParts.join('\n'), variables };
    }

    const xNext = xCurr.map((v, idx) => v + delta[idx]);
    const error = Math.sqrt(delta.reduce((sum, d) => sum + d * d, 0));

    let desc = `Iteración ${i}:\n`;
    desc += `  Valores actuales: ${variables.map((v, idx) => `${v} = ${fmt(xCurr[idx],6)}`).join(', ')}\n`;
    desc += `  F(X) = ${formatVector(fx)}\n`;
    desc += `  Jacobiano J:\n${formatMatrix(J)}\n`;
    desc += `  Resolviendo J·Δ = -F(X):\n`;
    desc += `  Δ = ${formatVector(delta)}\n`;
    desc += `  Nuevos valores: ${variables.map((v, idx) => `${v} = ${fmt(xCurr[idx],6)} + (${fmt(delta[idx],6)}) = ${fmt(xNext[idx],6)}`).join(', ')}\n`;
    desc += `  Error (norma de Δ): ${fmt(error,10)}\n`;

    if (error < tol) {
      desc += `  ✅ Convergencia alcanzada.`;
    }

    steps.push({ iteration: i, x: [...xNext], fx: [...fx], error, jacobian: J.map(r => [...r]), description: desc });

    if (error < tol) {
      summaryParts.push(`Convergió en ${i} iteraciones.`);
      summaryParts.push(`Solución: ${variables.map((v, idx) => `${v} = ${fmt(xNext[idx],8)}`).join(', ')}`);
      return {
        success: true,
        root: xNext,
        steps,
        message: `Sistema resuelto en ${i} iteraciones. ${variables.map((v, idx) => `${v} = ${fmt(xNext[idx],8)}`).join(', ')}`,
        methodName: 'Newton-Raphson (Sistema)',
        summary: summaryParts.join('\n'),
        variables,
      };
    }

    xCurr = xNext;
  }

  return {
    success: false,
    root: xCurr,
    steps,
    message: `No convergió en ${maxIter} iteraciones.`,
    methodName: 'Newton-Raphson (Sistema)',
    summary: summaryParts.join('\n'),
    variables,
  };
}
