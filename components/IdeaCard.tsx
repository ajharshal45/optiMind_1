'use client';

import { TrendingUp, DollarSign, CheckCircle, Award, Zap, ArrowUp, ArrowDown, Minus } from 'lucide-react';
import type { IdeaStateVector } from '@/types';

interface Scores {
  impact: number;
  cost: number;
  feasibility: number;
}

interface IdeaCardProps {
  title: string;
  summary: string;
  description: string;
  scores: Scores;
  onClick: () => void;
  // New optimization props
  stateVector?: IdeaStateVector;
  energy?: number;
  isRecommended?: boolean;
  deltas?: Partial<IdeaStateVector>;
  strategy?: 'impact' | 'cost' | 'balanced';
}

// Delta indicator component
function DeltaIndicator({ value, inverted = false }: { value: number; inverted?: boolean }) {
  // For inverted metrics (cost, complexity, time, risk), negative is good
  const isPositive = inverted ? value < 0 : value > 0;
  const isNegative = inverted ? value > 0 : value < 0;
  
  if (Math.abs(value) < 0.5) {
    return <Minus className="w-3 h-3 text-gray-400" />;
  }
  
  if (isPositive) {
    return (
      <span className="flex items-center text-green-600 text-xs font-medium">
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

export default function IdeaCard({
  title,
  summary,
  description,
  scores,
  onClick,
  stateVector,
  energy,
  isRecommended,
  deltas,
  strategy,
}: IdeaCardProps) {
  // Strategy badge colors
  const strategyColors = {
    impact: 'bg-purple-100 text-purple-700 border-purple-200',
    cost: 'bg-green-100 text-green-700 border-green-200',
    balanced: 'bg-blue-100 text-blue-700 border-blue-200',
  };

  return (
    <div
      onClick={onClick}
      className={`bg-white rounded-lg shadow-md hover:shadow-xl transition-all duration-150 cursor-pointer p-6 border-2 ${
        isRecommended 
          ? 'border-amber-400 ring-2 ring-amber-100' 
          : 'border-gray-200 hover:border-indigo-300'
      } transform hover:-translate-y-1 relative`}
    >
      {/* Recommended Badge */}
      {isRecommended && (
        <div className="absolute -top-3 left-4 flex items-center gap-1.5 px-3 py-1 bg-amber-400 text-amber-900 rounded-full text-xs font-bold shadow-sm">
          <Award className="w-3.5 h-3.5" />
          RECOMMENDED
        </div>
      )}

      {/* Strategy Badge */}
      {strategy && (
        <div className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium border mb-3 ${strategyColors[strategy]}`}>
          <Zap className="w-3 h-3" />
          {strategy.toUpperCase()}-OPTIMIZED
        </div>
      )}

      <h3 className="text-xl font-semibold text-slate-800 mb-2">{title}</h3>
      <p className="text-sm text-indigo-600 font-medium mb-3">{summary}</p>
      <p className="text-slate-600 text-sm mb-4 line-clamp-3">{description}</p>

      {/* Energy Score (if available) */}
      {energy !== undefined && (
        <div className="flex items-center gap-2 mb-4 px-3 py-2 bg-slate-50 rounded-lg border border-slate-200">
          <span className="text-xs font-medium text-slate-500">Energy Score:</span>
          <span className="text-sm font-bold text-slate-700">{energy.toFixed(4)}</span>
          <span className="text-xs text-slate-400 ml-auto">lower = better</span>
        </div>
      )}

      {/* State Vector Display (if available) */}
      {stateVector && deltas && (
        <div className="mb-4 p-3 bg-gradient-to-br from-slate-50 to-indigo-50 rounded-lg border border-slate-200">
          <div className="text-xs font-semibold text-slate-500 mb-2 flex items-center gap-1">
            <Zap className="w-3 h-3" />
            IDEA STATE VECTOR
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Impact</span>
              <div className="flex items-center gap-1">
                <span className="font-semibold text-slate-800">{stateVector.impact.toFixed(0)}</span>
                <DeltaIndicator value={deltas.impact || 0} />
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Cost</span>
              <div className="flex items-center gap-1">
                <span className="font-semibold text-slate-800">{stateVector.cost.toFixed(0)}</span>
                <DeltaIndicator value={deltas.cost || 0} inverted />
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Feasibility</span>
              <div className="flex items-center gap-1">
                <span className="font-semibold text-slate-800">{stateVector.feasibility.toFixed(0)}</span>
                <DeltaIndicator value={deltas.feasibility || 0} />
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Complexity</span>
              <div className="flex items-center gap-1">
                <span className="font-semibold text-slate-800">{stateVector.complexity.toFixed(0)}</span>
                <DeltaIndicator value={deltas.complexity || 0} inverted />
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Time</span>
              <div className="flex items-center gap-1">
                <span className="font-semibold text-slate-800">{stateVector.time.toFixed(0)}</span>
                <DeltaIndicator value={deltas.time || 0} inverted />
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Risk</span>
              <div className="flex items-center gap-1">
                <span className="font-semibold text-slate-800">{stateVector.risk.toFixed(0)}</span>
                <DeltaIndicator value={deltas.risk || 0} inverted />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Legacy Score Bars */}
      <div className="space-y-3 mb-4">
        {/* Impact Score */}
        <div className="flex items-center gap-3">
          <TrendingUp className="w-4 h-4 text-indigo-600" />
          <span className="text-xs font-medium text-slate-700 w-20">Impact</span>
          <div className="flex-1 bg-gray-200 rounded-full h-2">
            <div
              className="bg-indigo-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${scores.impact}%` }}
            />
          </div>
          <span className="text-xs font-semibold text-slate-700 w-8 text-right">
            {scores.impact}
          </span>
        </div>

        {/* Cost Score */}
        <div className="flex items-center gap-3">
          <DollarSign className="w-4 h-4 text-green-600" />
          <span className="text-xs font-medium text-slate-700 w-20">Cost Eff.</span>
          <div className="flex-1 bg-gray-200 rounded-full h-2">
            <div
              className="bg-green-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${scores.cost}%` }}
            />
          </div>
          <span className="text-xs font-semibold text-slate-700 w-8 text-right">
            {scores.cost}
          </span>
        </div>

        {/* Feasibility Score */}
        <div className="flex items-center gap-3">
          <CheckCircle className="w-4 h-4 text-blue-600" />
          <span className="text-xs font-medium text-slate-700 w-20">Feasibility</span>
          <div className="flex-1 bg-gray-200 rounded-full h-2">
            <div
              className="bg-blue-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${scores.feasibility}%` }}
            />
          </div>
          <span className="text-xs font-semibold text-slate-700 w-8 text-right">
            {scores.feasibility}
          </span>
        </div>
      </div>

      <button className={`w-full py-2 px-4 rounded-md text-sm font-medium transition-colors ${
        isRecommended 
          ? 'bg-amber-100 text-amber-800 hover:bg-amber-200' 
          : 'bg-indigo-50 text-indigo-600 hover:bg-indigo-100'
      }`}>
        View Details
      </button>
    </div>
  );
}
