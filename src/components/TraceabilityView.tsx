import React, { useState } from 'react';
import { CheckCircle2, Play, XCircle } from 'lucide-react';
import { TRACEABILITY_MATRIX } from '../shared/hotelConfig';

interface TestCaseResult {
  id: string;
  requisito: string;
  entrada: string;
  esperado: string;
  obtenido: string;
  normalizado: string;
  passed: boolean;
}

interface TestSuiteResponse {
  executedAt: string;
  total: number;
  passed: number;
  cases: TestCaseResult[];
}

export const TraceabilityView: React.FC = () => {
  const [catFilter, setCatFilter] = useState<'TODAS' | 'HU' | 'RF' | 'RNF'>('TODAS');
  const [running, setRunning] = useState(false);
  const [testResult, setTestResult] = useState<TestSuiteResponse | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const visibleRows = TRACEABILITY_MATRIX.filter(
    (row) => catFilter === 'TODAS' || row.categoria === catFilter,
  );

  const handleRunTests = async () => {
    setRunning(true);
    setErrorMsg(null);
    try {
      const response = await fetch('/api/tests/run', { method: 'POST' });
      const data = await response.json();
      if (!response.ok) {
        setErrorMsg(data.error || 'Error ejecutando la batería de pruebas.');
        return;
      }
      setTestResult(data);
    } catch {
      setErrorMsg('No se pudo conectar con el servidor de pruebas.');
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="space-y-10">
      <section className="flex flex-col gap-4 border-b border-[#DCE3DF] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-[#52605A]">
            Secciones 9 y 10 del prototipo · Verificación automatizada
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-[#14221C]">
            Trazabilidad y pruebas de requisitos
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#52605A]">
            Cumplimiento integral de historias de usuario (HU01–HU05), requisitos funcionales (RF01–RF05) y no funcionales (RNF01–RNF05), junto con las mejoras de sistema real propuestas.
          </p>
        </div>

        <button
          type="button"
          onClick={handleRunTests}
          disabled={running}
          className="inline-flex items-center gap-2 rounded-lg bg-[#173F35] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#235A4B] disabled:opacity-60 whitespace-nowrap shrink-0"
        >
          <Play className="h-4 w-4" aria-hidden="true" />
          <span>{running ? 'Ejecutando...' : 'Ejecutar pruebas (8 casos)'}</span>
        </button>
      </section>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-lg border border-[#E5B8B8] bg-[#FDF2F2] px-4 py-3 text-sm text-[#8F2424]"
        >
          {errorMsg}
        </div>
      )}

      {testResult && (
        <section
          aria-label="Resultados de pruebas funcionales"
          className="rounded-xl border border-[#DCE3DF] bg-white p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#ECEFED] pb-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#14221C]">
                Resultado de validación del motor NLP/Reglas
              </h2>
              <p className="mt-0.5 font-mono text-xs text-[#52605A]">
                Ejecutado: {new Date(testResult.executedAt).toLocaleTimeString('es-CO')}
              </p>
            </div>
            <div className="font-mono text-sm font-semibold text-[#173F35]">
              {testResult.passed} / {testResult.total} pruebas aprobadas
            </div>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#ECEFED] text-[#52605A]">
                  <th className="py-2 pr-3 font-medium">Caso</th>
                  <th className="py-2 pr-3 font-medium">Requisito</th>
                  <th className="py-2 pr-3 font-medium">Entrada del usuario</th>
                  <th className="py-2 pr-3 font-medium">Entrada normalizada (RNF02)</th>
                  <th className="py-2 pr-3 font-medium">Esperado</th>
                  <th className="py-2 pr-3 font-medium">Obtenido</th>
                  <th className="py-2 font-medium text-right">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEFED]">
                {testResult.cases.map((c) => (
                  <tr key={c.id}>
                    <td className="py-2.5 pr-3 font-mono font-medium text-[#14221C]">
                      {c.id}
                    </td>
                    <td className="py-2.5 pr-3 text-[#35453E]">{c.requisito}</td>
                    <td className="py-2.5 pr-3 text-[#14221C]">{c.entrada}</td>
                    <td className="py-2.5 pr-3 font-mono text-[#52605A]">
                      {c.normalizado}
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-[#35453E]">
                      {c.esperado}
                    </td>
                    <td className="py-2.5 pr-3 font-mono font-medium text-[#173F35]">
                      {c.obtenido}
                    </td>
                    <td className="py-2.5 text-right">
                      {c.passed ? (
                        <span className="inline-flex items-center gap-1 font-medium text-[#173F35]">
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Aprobada</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-medium text-[#8F2424]">
                          <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Falló</span>
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="font-display text-xl font-semibold text-[#14221C]">
            Matriz de trazabilidad completa
          </h2>
          <div
            className="flex items-center gap-1 rounded-lg bg-[#ECEFED] p-1"
            role="group"
            aria-label="Filtrar requisitos por categoría"
          >
            {(['TODAS', 'HU', 'RF', 'RNF'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCatFilter(cat)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  catFilter === cat
                    ? 'bg-white text-[#14221C] shadow-xs'
                    : 'text-[#52605A] hover:text-[#14221C]'
                }`}
              >
                {cat === 'TODAS' ? 'Todos (15)' : cat}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-[#DCE3DF] bg-white">
          <table className="w-full min-w-[780px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#DCE3DF] bg-[#F7F8F6] text-xs font-medium text-[#52605A]">
                <th className="px-4 py-3">Requisito</th>
                <th className="px-4 py-3">Descripción</th>
                <th className="px-4 py-3">Base Notebook (Gradio)</th>
                <th className="px-4 py-3">Mejora en esta aplicación</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECEFED]">
              {visibleRows.map((row) => (
                <tr key={row.codigo} className="align-top hover:bg-[#FAFBFA]">
                  <td className="px-4 py-3.5 font-mono text-xs font-semibold text-[#173F35]">
                    {row.codigo}
                  </td>
                  <td className="px-4 py-3.5 text-[#14221C]">{row.descripcion}</td>
                  <td className="px-4 py-3.5 text-xs leading-relaxed text-[#52605A]">
                    {row.implementacionOriginal}
                  </td>
                  <td className="px-4 py-3.5 text-xs leading-relaxed text-[#14221C]">
                    {row.mejoraImplementada}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
