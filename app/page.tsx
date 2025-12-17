import Link from 'next/link';
import { Sparkles, Zap, Target, ArrowRight, Activity, Brain, Layers } from 'lucide-react';

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-blue-50">
      {/* Navigation */}
      <nav className="border-b border-gray-200 bg-white/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-indigo-600" />
            <span className="text-xl font-bold text-slate-800">OPEN-MIND</span>
            <span className="text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full font-medium ml-2">
              Quantum-Inspired
            </span>
          </div>
          <Link
            href="/tool"
            className="px-4 py-2 text-sm font-medium text-indigo-600 hover:text-indigo-700 transition-colors"
          >
            Launch App
          </Link>
        </div>
      </nav>

      {/* Hero Section */}
      <main className="max-w-7xl mx-auto px-6 py-20 md:py-32">
        <div className="text-center max-w-4xl mx-auto">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-indigo-100 to-purple-100 text-indigo-700 text-sm font-medium mb-8 border border-indigo-200">
            <Activity className="w-4 h-4" />
            Open Innovation Engine • Not Just Another AI Tool
          </div>

          {/* Main Heading */}
          <h1 className="text-5xl md:text-7xl font-bold text-slate-900 mb-6 tracking-tight">
            <span className="bg-gradient-to-r from-indigo-600 via-purple-600 to-indigo-600 bg-clip-text text-transparent">
              OPEN-MIND
            </span>
          </h1>
          
          <p className="text-2xl md:text-3xl text-slate-600 font-medium mb-4">
            The Global Idea Decision Engine
          </p>
          
          <p className="text-xl text-indigo-600 font-semibold mb-6">
            Build the right product, not just a product.
          </p>
          
          <p className="text-lg text-slate-500 mb-6 max-w-2xl mx-auto leading-relaxed">
            OPEN-MIND uses quantum-inspired optimization to analyze your idea, simulate trade-offs,
            and recommend which version you should actually build.
          </p>

          {/* Key Differentiator */}
          <div className="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 rounded-xl p-6 mb-12 max-w-2xl mx-auto">
            <div className="text-amber-800 font-semibold mb-2">🎯 The Problem We Solve</div>
            <p className="text-amber-900">
              You have a great idea. But which <strong>version</strong> of it should you build?
              OPEN-MIND mathematically optimizes your idea and tells you exactly which variant 
              maximizes your goals — and why.
            </p>
          </div>

          {/* CTA Button */}
          <Link
            href="/tool"
            className="inline-flex items-center gap-3 px-8 py-4 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-lg text-lg font-semibold hover:from-indigo-700 hover:to-purple-700 transform hover:scale-105 transition-all duration-150 shadow-lg hover:shadow-xl"
          >
            Optimize My Idea
            <ArrowRight className="w-5 h-5" />
          </Link>
          
          <p className="mt-4 text-sm text-slate-400">
            No signup required • Free to use
          </p>

          {/* How It Works */}
          <div className="mt-24 mb-16">
            <h2 className="text-3xl font-bold text-slate-800 mb-4">One Input, One Decision</h2>
            <p className="text-slate-600 mb-12">Your idea in → Best version to build out</p>
            
            <div className="flex flex-wrap justify-center items-center gap-4 text-sm">
              <div className="bg-white px-4 py-2 rounded-lg shadow-md border border-gray-200">
                Your Idea
              </div>
              <ArrowRight className="w-5 h-5 text-indigo-400" />
              <div className="bg-indigo-100 px-4 py-2 rounded-lg border border-indigo-200 font-medium text-indigo-700">
                Extract Parameters
              </div>
              <ArrowRight className="w-5 h-5 text-indigo-400" />
              <div className="bg-purple-100 px-4 py-2 rounded-lg border border-purple-200 font-medium text-purple-700">
                Optimize Variants
              </div>
              <ArrowRight className="w-5 h-5 text-indigo-400" />
              <div className="bg-amber-100 px-4 py-2 rounded-lg border border-amber-200 font-medium text-amber-700">
                Analyze Trade-offs
              </div>
              <ArrowRight className="w-5 h-5 text-indigo-400" />
              <div className="bg-green-100 px-4 py-2 rounded-lg border border-green-200 font-medium text-green-700">
                Recommend
              </div>
            </div>
          </div>

          {/* Features Grid */}
          <div className="grid md:grid-cols-3 gap-8 mt-12">
            <div className="bg-white rounded-xl p-8 shadow-md border border-gray-200 hover:shadow-lg transition-shadow">
              <div className="w-12 h-12 bg-gradient-to-br from-indigo-100 to-purple-100 rounded-lg flex items-center justify-center mb-4 mx-auto">
                <Brain className="w-6 h-6 text-indigo-600" />
              </div>
              <h3 className="text-xl font-semibold text-slate-800 mb-3">Idea State Vector</h3>
              <p className="text-slate-600 leading-relaxed">
                Ideas are converted into mathematical 6-dimensional vectors: cost, impact, feasibility, 
                complexity, time, and risk.
              </p>
            </div>

            <div className="bg-white rounded-xl p-8 shadow-md border border-gray-200 hover:shadow-lg transition-shadow">
              <div className="w-12 h-12 bg-gradient-to-br from-purple-100 to-pink-100 rounded-lg flex items-center justify-center mb-4 mx-auto">
                <Zap className="w-6 h-6 text-purple-600" />
              </div>
              <h3 className="text-xl font-semibold text-slate-800 mb-3">Quantum-Inspired Optimization</h3>
              <p className="text-slate-600 leading-relaxed">
                Multi-objective optimization using energy functions, simulated annealing, and Pareto 
                frontiers to find optimal trade-offs.
              </p>
            </div>

            <div className="bg-white rounded-xl p-8 shadow-md border border-gray-200 hover:shadow-lg transition-shadow">
              <div className="w-12 h-12 bg-gradient-to-br from-amber-100 to-orange-100 rounded-lg flex items-center justify-center mb-4 mx-auto">
                <Target className="w-6 h-6 text-amber-600" />
              </div>
              <h3 className="text-xl font-semibold text-slate-800 mb-3">Decision Support</h3>
              <p className="text-slate-600 leading-relaxed">
                Clear recommendations with transparent reasoning — know exactly why a variant is 
                recommended and what trade-offs were made.
              </p>
            </div>
          </div>

          {/* What Makes It Different */}
          <div className="mt-24 bg-gradient-to-br from-slate-900 to-indigo-900 rounded-2xl p-8 md:p-12 text-white">
            <h2 className="text-2xl md:text-3xl font-bold mb-8">What Makes OPEN-MIND Different</h2>
            <div className="grid md:grid-cols-2 gap-6 text-left">
              <div className="flex items-start gap-3">
                <div className="w-6 h-6 rounded-full bg-red-500/20 flex items-center justify-center flex-shrink-0 mt-1">
                  <span className="text-red-400">✕</span>
                </div>
                <div>
                  <div className="font-medium text-slate-300">Not a chatbot</div>
                  <div className="text-sm text-slate-400">Real mathematical optimization engine</div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-6 h-6 rounded-full bg-red-500/20 flex items-center justify-center flex-shrink-0 mt-1">
                  <span className="text-red-400">✕</span>
                </div>
                <div>
                  <div className="font-medium text-slate-300">Not a single prompt</div>
                  <div className="text-sm text-slate-400">Multi-stage pipeline with deterministic core</div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-6 h-6 rounded-full bg-red-500/20 flex items-center justify-center flex-shrink-0 mt-1">
                  <span className="text-red-400">✕</span>
                </div>
                <div>
                  <div className="font-medium text-slate-300">Not fake quantum</div>
                  <div className="text-sm text-slate-400">Inspired by quantum principles (energy minimization)</div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-6 h-6 rounded-full bg-green-500/20 flex items-center justify-center flex-shrink-0 mt-1">
                  <span className="text-green-400">✓</span>
                </div>
                <div>
                  <div className="font-medium text-slate-300">A decision-making system</div>
                  <div className="text-sm text-slate-400">For systematic innovation and trade-off simulation</div>
                </div>
              </div>
            </div>
          </div>

          {/* Technical Stack */}
          <div className="mt-16 flex flex-wrap justify-center gap-3">
            <span className="px-4 py-2 bg-slate-100 rounded-full text-sm text-slate-600 border border-slate-200">
              Next.js 14
            </span>
            <span className="px-4 py-2 bg-slate-100 rounded-full text-sm text-slate-600 border border-slate-200">
              TypeScript
            </span>
            <span className="px-4 py-2 bg-slate-100 rounded-full text-sm text-slate-600 border border-slate-200">
              Gemini AI (Extraction Only)
            </span>
            <span className="px-4 py-2 bg-indigo-100 rounded-full text-sm text-indigo-600 border border-indigo-200 font-medium">
              Quantum-Inspired Optimizer
            </span>
            <span className="px-4 py-2 bg-slate-100 rounded-full text-sm text-slate-600 border border-slate-200">
              TailwindCSS
            </span>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-gray-200 mt-32 py-8 bg-white">
        <div className="max-w-7xl mx-auto px-6 text-center text-slate-600 text-sm">
          <p className="font-medium">OPEN-MIND — Open Innovation Engine</p>
          <p className="text-slate-400 mt-1">Built for Vibe Code Hackathon • Open Innovation Theme</p>
        </div>
      </footer>
    </div>
  );
}
