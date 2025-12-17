'use client';

import { useState } from 'react';
import {
  ArrowLeft,
  Zap,
  Loader2,
  Award,
  Target,
  Activity,
  ChevronDown,
  ChevronUp,
  ArrowUp,
  ArrowDown,
  Minus,
  Search,
  AlertTriangle,
  CheckCircle2,
  Users,
  TrendingUp,
  Shield
} from 'lucide-react';
import Link from 'next/link';
import type { IdeaStateVector, RecommendationReasoning, CompetitorAnalysis, Competitor, Gap } from '@/types';

// ============================================
// TYPE DEFINITIONS
// ============================================

interface Variant {
  title: string;
  summary: string;
  description: string;
  explanation: string;
  scores: {
    impact: number;
    cost: number;
    feasibility: number;
  };
  strengths: string[];
  tradeoffs: string[];
  stateVector: IdeaStateVector;
  energy: number;
  isRecommended: boolean;
  deltas: IdeaStateVector;
  strategy: 'impact' | 'cost' | 'balanced';
}

interface OptimizationResult {
  success: boolean;
  idea: string;
  goal: string;
  baseStateVector: IdeaStateVector;
  variants: Variant[];
  recommendation: RecommendationReasoning;
  competitorAnalysis: CompetitorAnalysis;
  optimizationMetadata: {
    iterationsRun: number;
    statesExplored: number;
    paretoFrontSize: number;
    convergenceScore: number;
    processingTimeMs: number;
    extractionConfidence: number;
  };
  extractionReasoning: Record<string, string>;
  pipeline: string[];
  error?: string;
  isFallback?: boolean;
}

// ============================================
// HELPER COMPONENTS
// ============================================

function DeltaIndicator({ value, inverted = false }: { value: number; inverted?: boolean }) {
  const isPositive = inverted ? value < 0 : value > 0;
  const isNegative = inverted ? value > 0 : value < 0;

  if (Math.abs(value) < 0.5) {
    return <Minus className="w-3 h-3 text-slate-400" />;
  }

  if (isPositive) {
    return (
      <span className="flex items-center text-emerald-600 text-xs font-medium">
        <ArrowUp className="w-3 h-3" />
        {Math.abs(value).toFixed(0)}
      </span>
    );
  }

  return (
    <span className="flex items-center text-red-500 text-xs font-medium">
      <ArrowDown className="w-3 h-3" />
      {Math.abs(value).toFixed(0)}
    </span>
  );
}

function MetricBar({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs">
        <span className="text-slate-600">{label}</span>
        <span className="font-mono font-semibold text-slate-800">{value}</span>
      </div>
      <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
        <div
          className={`h-full ${color} rounded-full transition-all duration-500`}
          style={{ width: `${value}%` }}
        />
      </div>
    </div>
  );
}

function CollapsibleSection({
  title,
  icon: Icon,
  children,
  defaultOpen = false,
  badge
}: {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
  defaultOpen?: boolean;
  badge?: string;
}) {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full px-5 py-4 flex items-center justify-between hover:bg-slate-50 transition-colors"
      >
        <div className="flex items-center gap-3">
          <Icon className="w-5 h-5 text-slate-600" />
          <span className="font-semibold text-slate-800">{title}</span>
          {badge && (
            <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">
              {badge}
            </span>
          )}
        </div>
        {isOpen ? (
          <ChevronUp className="w-5 h-5 text-slate-400" />
        ) : (
          <ChevronDown className="w-5 h-5 text-slate-400" />
        )}
      </button>
      {isOpen && (
        <div className="px-5 pb-5 pt-0 border-t border-slate-100">
          {children}
        </div>
      )}
    </div>
  );
}

// ============================================
// DECISION PANEL (TOP - MOST IMPORTANT)
// ============================================

function DecisionPanel({
  recommendation,
  variant,
  goal
}: {
  recommendation: RecommendationReasoning;
  variant: Variant | undefined;
  goal: string;
}) {
  if (!variant) return null;

  return (
    <div className="bg-gradient-to-br from-emerald-50 via-teal-50 to-cyan-50 border-2 border-emerald-300 rounded-2xl p-6 shadow-sm">
      <div className="flex items-center gap-2 mb-4">
        <div className="p-2 bg-emerald-500 rounded-xl">
          <CheckCircle2 className="w-6 h-6 text-white" />
        </div>
        <div>
          <h2 className="font-bold text-xl text-emerald-900">Recommended Decision</h2>
          <p className="text-sm text-emerald-700">Based on {goal} optimization strategy</p>
        </div>
      </div>

      <div className="bg-white/80 rounded-xl p-5 mb-4">
        <h3 className="text-2xl font-bold text-slate-900 mb-2">{variant.title}</h3>
        <p className="text-slate-700">{variant.summary}</p>
      </div>

      <div className="space-y-3">
        <div className="p-4 bg-white/70 rounded-xl">
          <div className="text-xs font-semibold text-emerald-800 mb-1 flex items-center gap-1">
            <TrendingUp className="w-3 h-3" />
            WHY THE OPTIMIZER RECOMMENDS THIS
          </div>
          <div className="text-sm text-slate-700">{recommendation.primaryReason}</div>
        </div>

        <div className="p-4 bg-white/70 rounded-xl">
          <div className="text-xs font-semibold text-amber-700 mb-1 flex items-center gap-1">
            <AlertTriangle className="w-3 h-3" />
            TRADE-OFFS ACCEPTED
          </div>
          <div className="text-sm text-slate-700">{recommendation.tradeoffSummary}</div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          <div className="p-3 bg-white/70 rounded-lg text-center">
            <div className="text-[10px] text-slate-500 font-medium">COST EFFICIENCY</div>
            <div className="text-lg font-bold text-emerald-600">{recommendation.metrics.costEfficiency}%</div>
          </div>
          <div className="p-3 bg-white/70 rounded-lg text-center">
            <div className="text-[10px] text-slate-500 font-medium">IMPACT RATIO</div>
            <div className="text-lg font-bold text-purple-600">{recommendation.metrics.impactRatio}x</div>
          </div>
          <div className="p-3 bg-white/70 rounded-lg text-center">
            <div className="text-[10px] text-slate-500 font-medium">RISK-ADJUSTED</div>
            <div className="text-lg font-bold text-blue-600">{recommendation.metrics.riskAdjustedScore}</div>
          </div>
          <div className="p-3 bg-white/70 rounded-lg text-center">
            <div className="text-[10px] text-slate-500 font-medium">TIME-TO-VALUE</div>
            <div className="text-lg font-bold text-orange-600">{recommendation.metrics.timeToValue}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================
// VARIANT CARDS (SECOND)
// ============================================

function VariantCard({
  variant,
  index,
  isExpanded,
  onToggle
}: {
  variant: Variant;
  index: number;
  isExpanded: boolean;
  onToggle: () => void;
}) {
  const strategyConfig = {
    impact: { bg: 'bg-purple-100', text: 'text-purple-700', icon: TrendingUp },
    cost: { bg: 'bg-emerald-100', text: 'text-emerald-700', icon: Shield },
    balanced: { bg: 'bg-blue-100', text: 'text-blue-700', icon: Target },
  };

  const config = strategyConfig[variant.strategy];
  const Icon = config.icon;

  return (
    <div className={`rounded-xl border-2 overflow-hidden transition-all ${variant.isRecommended
        ? 'border-emerald-400 bg-emerald-50/50'
        : 'border-slate-200 bg-white hover:border-slate-300'
      }`}>
      <div
        className="p-4 cursor-pointer"
        onClick={onToggle}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              {variant.isRecommended && (
                <span className="text-xs font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded flex items-center gap-1">
                  <Award className="w-3 h-3" />
                  RECOMMENDED
                </span>
              )}
              <span className={`text-xs font-medium px-2 py-0.5 rounded flex items-center gap-1 ${config.bg} ${config.text}`}>
                <Icon className="w-3 h-3" />
                {variant.strategy.toUpperCase()}
              </span>
            </div>
            <h3 className="font-semibold text-slate-800">{variant.title}</h3>
            <p className="text-sm text-slate-600 mt-1">{variant.summary}</p>
          </div>
          <button className="p-1 text-slate-400 hover:text-slate-600 flex-shrink-0">
            {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
          </button>
        </div>

        <div className="grid grid-cols-4 gap-3 mt-4">
          <MetricBar label="Impact" value={variant.scores.impact} color="bg-purple-500" />
          <MetricBar label="Cost Eff." value={variant.scores.cost} color="bg-emerald-500" />
          <MetricBar label="Feasibility" value={variant.scores.feasibility} color="bg-blue-500" />
          <MetricBar label="Risk" value={Math.round(100 - variant.stateVector.risk)} color="bg-amber-500" />
        </div>
      </div>

      {isExpanded && (
        <div className="border-t border-slate-200 p-4 bg-slate-50/50 space-y-4">
          {variant.description && (
            <div>
              <h4 className="text-xs font-semibold text-slate-500 mb-1">WHAT THIS MEANS</h4>
              <p className="text-sm text-slate-700">{variant.description}</p>
            </div>
          )}

          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <h4 className="text-xs font-semibold text-emerald-600 mb-2">STRENGTHS</h4>
              <ul className="space-y-1">
                {variant.strengths.map((s, i) => (
                  <li key={i} className="text-sm text-slate-700 flex items-start gap-2">
                    <span className="text-emerald-500 mt-0.5">✓</span>
                    {s}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="text-xs font-semibold text-amber-600 mb-2">TRADE-OFFS</h4>
              <ul className="space-y-1">
                {variant.tradeoffs.map((t, i) => (
                  <li key={i} className="text-sm text-slate-700 flex items-start gap-2">
                    <span className="text-amber-500 mt-0.5">⚠</span>
                    {t}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div>
            <h4 className="text-xs font-semibold text-slate-500 mb-2">STATE VECTOR CHANGES</h4>
            <div className="grid grid-cols-3 gap-2 text-xs">
              {(['impact', 'cost', 'feasibility', 'complexity', 'time', 'risk'] as const).map(key => (
                <div key={key} className="flex items-center justify-between bg-white p-2 rounded border border-slate-100">
                  <span className="text-slate-600 capitalize">{key}</span>
                  <div className="flex items-center gap-1">
                    <span className="font-mono">{variant.stateVector[key].toFixed(0)}</span>
                    <DeltaIndicator
                      value={variant.deltas[key]}
                      inverted={['cost', 'complexity', 'time', 'risk'].includes(key)}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="text-xs text-slate-500 bg-slate-100 rounded p-2">
            <span className="font-medium">Energy Score:</span> {variant.energy.toFixed(4)} (lower = better trade-off optimization)
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================
// COMPETITOR & GAP PANELS (THIRD - COLLAPSIBLE)
// ============================================

function CompetitorList({ competitors }: { competitors: Competitor[] }) {
  if (!competitors.length) {
    return <p className="text-sm text-slate-500 italic">No competitors identified</p>;
  }

  return (
    <div className="space-y-3 mt-4">
      {competitors.map((c, i) => (
        <div key={i} className="p-3 bg-slate-50 rounded-lg border border-slate-100">
          <div className="font-medium text-slate-800">{c.name}</div>
          <div className="text-sm text-slate-600 mt-1">{c.description}</div>
          <div className="text-xs text-amber-700 mt-2 flex items-start gap-1">
            <AlertTriangle className="w-3 h-3 mt-0.5 flex-shrink-0" />
            <span><strong>Weakness:</strong> {c.weakness}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

function GapList({ gaps }: { gaps: Gap[] }) {
  if (!gaps.length) {
    return <p className="text-sm text-slate-500 italic">No gaps identified</p>;
  }

  const impactColors = {
    high: 'bg-red-100 text-red-700',
    medium: 'bg-amber-100 text-amber-700',
    low: 'bg-slate-100 text-slate-600',
  };

  return (
    <div className="space-y-3 mt-4">
      {gaps.map((g, i) => (
        <div key={i} className="p-3 bg-slate-50 rounded-lg border border-slate-100">
          <div className="flex items-start justify-between gap-2">
            <div className="font-medium text-slate-800">{g.gap}</div>
            <span className={`text-xs px-2 py-0.5 rounded font-medium ${impactColors[g.impact]}`}>
              {g.impact.toUpperCase()}
            </span>
          </div>
          <div className="text-sm text-slate-600 mt-1">{g.evidence}</div>
        </div>
      ))}
    </div>
  );
}

// ============================================
// ADVANCED STATS (FOURTH - COLLAPSIBLE)
// ============================================

function StateVectorPanel({ stateVector }: { stateVector: IdeaStateVector }) {
  const dimensions = [
    { key: 'impact', label: 'Impact', color: 'bg-purple-500' },
    { key: 'cost', label: 'Cost', color: 'bg-red-500' },
    { key: 'feasibility', label: 'Feasibility', color: 'bg-emerald-500' },
    { key: 'complexity', label: 'Complexity', color: 'bg-orange-500' },
    { key: 'time', label: 'Time', color: 'bg-blue-500' },
    { key: 'risk', label: 'Risk', color: 'bg-amber-500' },
  ] as const;

  return (
    <div className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-xl p-5 text-white mt-4">
      <div className="flex items-center gap-2 mb-4">
        <Zap className="w-4 h-4 text-amber-400" />
        <h4 className="font-semibold text-sm">Base Idea State Vector</h4>
      </div>
      <div className="space-y-2.5">
        {dimensions.map(({ key, label, color }) => (
          <div key={key} className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-slate-300">{label}</span>
              <span className="font-mono font-bold text-white">{stateVector[key].toFixed(0)}</span>
            </div>
            <div className="h-1.5 bg-slate-700 rounded-full overflow-hidden">
              <div
                className={`h-full ${color} rounded-full transition-all duration-500`}
                style={{ width: `${stateVector[key]}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function OptimizationStats({ metadata }: { metadata: OptimizationResult['optimizationMetadata'] }) {
  return (
    <div className="mt-4">
      <h4 className="text-sm font-semibold text-slate-700 mb-3">Trade-off Simulation Statistics</h4>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-xs">
        <div className="bg-slate-100 p-3 rounded-lg text-center">
          <div className="text-slate-500">States Explored</div>
          <div className="font-bold text-lg text-slate-800">{metadata.statesExplored}</div>
        </div>
        <div className="bg-slate-100 p-3 rounded-lg text-center">
          <div className="text-slate-500">Iterations</div>
          <div className="font-bold text-lg text-slate-800">{metadata.iterationsRun}</div>
        </div>
        <div className="bg-slate-100 p-3 rounded-lg text-center">
          <div className="text-slate-500">Pareto Front</div>
          <div className="font-bold text-lg text-slate-800">{metadata.paretoFrontSize}</div>
        </div>
        <div className="bg-slate-100 p-3 rounded-lg text-center">
          <div className="text-slate-500">Convergence</div>
          <div className="font-bold text-lg text-slate-800">{(metadata.convergenceScore * 100).toFixed(0)}%</div>
        </div>
        <div className="bg-slate-100 p-3 rounded-lg text-center">
          <div className="text-slate-500">Processing</div>
          <div className="font-bold text-lg text-slate-800">{metadata.processingTimeMs}ms</div>
        </div>
        <div className="bg-slate-100 p-3 rounded-lg text-center">
          <div className="text-slate-500">Extraction Conf.</div>
          <div className="font-bold text-lg text-slate-800">{metadata.extractionConfidence}%</div>
        </div>
      </div>
    </div>
  );
}

// ============================================
// MAIN PAGE
// ============================================

export default function ToolPage() {
  const [idea, setIdea] = useState('');
  const [goal, setGoal] = useState<'impact' | 'cost' | 'balanced'>('balanced');
  const [loading, setLoading] = useState(false);
  const [loadingPhase, setLoadingPhase] = useState('');
  const [result, setResult] = useState<OptimizationResult | null>(null);
  const [expandedVariant, setExpandedVariant] = useState<number | null>(null);

  const handleOptimize = async () => {
    if (!idea.trim() || idea.trim().length < 10) return;

    setLoading(true);
    setResult(null);
    setExpandedVariant(null);
    setLoadingPhase('Researching competitors and gaps...');

    try {
      const response = await fetch('/api/openmind/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idea: idea.trim(), goal }),
      });

      setLoadingPhase('Running trade-off simulation...');

      if (!response.ok) {
        throw new Error('Optimization failed');
      }

      const data: OptimizationResult = await response.json();
      setResult(data);

      // Auto-expand recommended variant
      const recommendedIndex = data.variants.findIndex(v => v.isRecommended);
      if (recommendedIndex >= 0) {
        setExpandedVariant(recommendedIndex);
      }

    } catch (error) {
      console.error('Optimization error:', error);
    } finally {
      setLoading(false);
      setLoadingPhase('');
    }
  };

  const recommendedVariant = result?.variants.find(v => v.isRecommended);

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Navigation */}
      <nav className="border-b border-slate-200 bg-white sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 text-indigo-600 hover:text-indigo-700">
            <ArrowLeft className="w-4 h-4" />
            <span className="text-sm font-medium">Back</span>
          </Link>
          <div className="text-center">
            <div className="flex items-center justify-center gap-2">
              <Zap className="w-5 h-5 text-indigo-600" />
              <span className="text-lg font-bold text-slate-800">OPEN-MIND</span>
            </div>
            <p className="text-xs text-slate-500">Build the right product, not just a product.</p>
          </div>
          <div className="w-16" />
        </div>
      </nav>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto px-6 py-8">
        <div className="grid lg:grid-cols-5 gap-8">

          {/* Left Panel - Input */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
              <h2 className="text-lg font-bold text-slate-800 mb-1">Your Idea</h2>
              <p className="text-xs text-slate-500 mb-4">
                Describe your idea. The system will research competitors, analyze gaps, and recommend
                which version to build.
              </p>

              <textarea
                value={idea}
                onChange={(e) => setIdea(e.target.value)}
                placeholder="Example: An app that helps reduce food waste in college hostels by connecting students with surplus food..."
                className="w-full h-36 px-4 py-3 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-none text-sm text-slate-700 placeholder-slate-400"
              />

              <div className="mt-5">
                <h3 className="text-sm font-semibold text-slate-700 mb-3 flex items-center gap-2">
                  <Target className="w-4 h-4 text-indigo-600" />
                  Optimization Goal
                </h3>
                <div className="space-y-2">
                  {[
                    { value: 'impact' as const, label: 'Maximize Impact', desc: 'Prioritize reach & effect' },
                    { value: 'cost' as const, label: 'Minimize Cost', desc: 'Prioritize efficiency' },
                    { value: 'balanced' as const, label: 'Balanced', desc: 'Equal consideration' },
                  ].map(opt => (
                    <label
                      key={opt.value}
                      className={`flex items-center gap-3 p-3 border-2 rounded-lg cursor-pointer transition-all ${goal === opt.value
                          ? 'border-indigo-500 bg-indigo-50'
                          : 'border-slate-200 hover:border-slate-300'
                        }`}
                    >
                      <input
                        type="radio"
                        name="goal"
                        value={opt.value}
                        checked={goal === opt.value}
                        onChange={(e) => setGoal(e.target.value as typeof goal)}
                        className="sr-only"
                      />
                      <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${goal === opt.value ? 'border-indigo-500' : 'border-slate-300'
                        }`}>
                        {goal === opt.value && (
                          <div className="w-2 h-2 rounded-full bg-indigo-500" />
                        )}
                      </div>
                      <div>
                        <div className="text-sm font-medium text-slate-800">{opt.label}</div>
                        <div className="text-xs text-slate-500">{opt.desc}</div>
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              <button
                onClick={handleOptimize}
                disabled={!idea.trim() || idea.trim().length < 10 || loading}
                className="w-full mt-6 py-3 px-6 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-lg font-semibold hover:from-indigo-700 hover:to-purple-700 disabled:from-slate-300 disabled:to-slate-300 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2 text-sm"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    {loadingPhase}
                  </>
                ) : (
                  <>
                    <Zap className="w-4 h-4" />
                    Analyze & Recommend
                  </>
                )}
              </button>

              <p className="text-[10px] text-slate-400 text-center mt-3">
                Research • Extract • Optimize • Recommend
              </p>
            </div>

            {/* Philosophy Panel */}
            <div className="bg-gradient-to-br from-indigo-900 to-purple-900 rounded-xl p-6 text-white">
              <h3 className="font-bold mb-2">This is a Decision System</h3>
              <p className="text-indigo-100 text-sm leading-relaxed">
                Most tools help you build faster.
                <br />
                OPEN-MIND helps you decide <strong>what is worth building</strong>.
              </p>
              <div className="mt-4 pt-4 border-t border-indigo-700 text-xs text-indigo-300">
                The optimizer explores {result?.optimizationMetadata?.statesExplored || '100+'}+ possible states
                to find variants that represent genuine trade-offs.
              </div>
            </div>
          </div>

          {/* Right Panel - Results */}
          <div className="lg:col-span-3 space-y-6">

            {loading && (
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-12 text-center">
                <Loader2 className="w-10 h-10 text-indigo-600 animate-spin mx-auto mb-4" />
                <p className="text-sm font-medium text-slate-700">{loadingPhase}</p>
                <p className="text-xs text-slate-500 mt-2">
                  Running trade-off simulation...
                </p>
              </div>
            )}

            {!loading && !result && (
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-12 text-center">
                <Zap className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-500 font-medium">Your decision report will appear here</p>
                <p className="text-xs text-slate-400 mt-2">
                  Enter an idea and click &quot;Analyze & Recommend&quot;
                </p>
              </div>
            )}

            {!loading && result && (
              <>
                {/* 1. DECISION (TOP) */}
                <DecisionPanel
                  recommendation={result.recommendation}
                  variant={recommendedVariant}
                  goal={result.goal}
                />

                {/* 2. ALL VARIANTS */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-bold text-lg text-slate-800">All Optimized Variants</h2>
                    <span className="text-xs text-slate-500">Click to expand details</span>
                  </div>
                  {result.variants.map((variant, index) => (
                    <VariantCard
                      key={index}
                      variant={variant}
                      index={index}
                      isExpanded={expandedVariant === index}
                      onToggle={() => setExpandedVariant(expandedVariant === index ? null : index)}
                    />
                  ))}
                </div>

                {/* 3. EVIDENCE & GAPS (COLLAPSIBLE) */}
                <CollapsibleSection
                  title="Evidence & Market Gaps"
                  icon={Search}
                  badge={`${result.competitorAnalysis.competitors.length} competitors, ${result.competitorAnalysis.gaps.length} gaps`}
                >
                  <div className="grid md:grid-cols-2 gap-6">
                    <div>
                      <h4 className="font-semibold text-slate-700 flex items-center gap-2">
                        <Users className="w-4 h-4" />
                        Existing Competitors
                      </h4>
                      <CompetitorList competitors={result.competitorAnalysis.competitors} />
                    </div>
                    <div>
                      <h4 className="font-semibold text-slate-700 flex items-center gap-2">
                        <TrendingUp className="w-4 h-4" />
                        Identified Gaps
                      </h4>
                      <GapList gaps={result.competitorAnalysis.gaps} />
                    </div>
                  </div>
                </CollapsibleSection>

                {/* 4. ADVANCED STATS (COLLAPSIBLE) */}
                <CollapsibleSection
                  title="How the Optimizer Decided"
                  icon={Activity}
                >
                  <StateVectorPanel stateVector={result.baseStateVector} />
                  <OptimizationStats metadata={result.optimizationMetadata} />

                  <div className="mt-4 p-3 bg-slate-100 rounded-lg text-xs text-slate-600">
                    <strong>Pipeline:</strong> {result.pipeline.join(' → ')}
                  </div>
                </CollapsibleSection>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
