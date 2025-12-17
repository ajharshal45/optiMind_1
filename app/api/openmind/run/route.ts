/**
 * OPEN-MIND: Unified Orchestrator API
 * 
 * This is the SINGLE SOURCE OF TRUTH for the entire optimization pipeline.
 * All analysis flows through this endpoint in a strict sequence.
 * 
 * Pipeline:
 * 1. Competitor & Gap Research (LLM - market research)
 * 2. Extract Idea State Vector (LLM - parameter extraction only)
 * 3. Run Quantum-Inspired Optimization (NO LLM - deterministic)
 * 4. Generate Recommendation (NO LLM - deterministic)
 * 5. Generate Human Explanations (LLM - narration only)
 * 
 * The OPTIMIZER decides. The LLM explains.
 */

import { GoogleGenerativeAI } from '@google/generative-ai';
import { NextResponse } from 'next/server';
import type {
  IdeaStateVector,
  OptimizedVariant,
  OptimizationStrategy,
  RecommendationReasoning,
  Competitor,
  Gap,
  CompetitorAnalysis
} from '@/types';
import {
  optimizeIdea,
  generateRecommendation,
  validateStateVector,
  createDefaultStateVector
} from '@/lib/optimizer';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

// ============================================
// PIPELINE STEP 1: Competitor & Gap Research
// ============================================
async function extractCompetitorsAndGaps(idea: string): Promise<CompetitorAnalysis> {
  const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

  const prompt = `You are a market research analyst. Analyze this idea and identify existing competitors and market gaps.

IDEA: "${idea}"

Research and provide:

1. **competitors**: Existing products/services that solve a similar problem
   - For each competitor, provide:
     - name: Product or company name
     - description: What they do (1 sentence)
     - weakness: A key limitation or gap they have

2. **gaps**: Unmet needs or opportunities the idea could address
   - For each gap, provide:
     - gap: What need is unmet
     - impact: "low", "medium", or "high" 
     - evidence: Why this gap exists

Be specific and realistic. If the idea is vague, identify the general market space.

Return ONLY valid JSON:
{
  "competitors": [
    { "name": "string", "description": "string", "weakness": "string" }
  ],
  "gaps": [
    { "gap": "string", "impact": "low|medium|high", "evidence": "string" }
  ]
}`;

  try {
    const result = await model.generateContent(prompt);
    const text = result.response.text();
    const jsonMatch = text.match(/\{[\s\S]*\}/);

    if (jsonMatch) {
      const data = JSON.parse(jsonMatch[0]);
      return {
        competitors: (data.competitors || []).slice(0, 5).map((c: Competitor) => ({
          name: c.name || 'Unknown',
          description: c.description || '',
          weakness: c.weakness || 'Not specified',
        })),
        gaps: (data.gaps || []).slice(0, 4).map((g: Gap) => ({
          gap: g.gap || '',
          impact: ['low', 'medium', 'high'].includes(g.impact) ? g.impact : 'medium',
          evidence: g.evidence || '',
        })),
        analyzedAt: new Date().toISOString(),
      };
    }
  } catch (error) {
    console.error('[ORCHESTRATOR] Competitor research failed:', error);
  }

  // Fallback
  return {
    competitors: [
      { name: 'Market incumbents', description: 'Existing solutions in this space', weakness: 'Analysis unavailable' }
    ],
    gaps: [
      { gap: 'Market research unavailable', impact: 'medium', evidence: 'Analysis could not be completed' }
    ],
    analyzedAt: new Date().toISOString(),
  };
}

// ============================================
// PIPELINE STEP 2: Extract Idea State Vector
// ============================================
async function extractStateVector(idea: string): Promise<{
  stateVector: IdeaStateVector;
  reasoning: Record<string, string>;
  confidence: number;
}> {
  const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

  const prompt = `You are a quantitative analyst. Extract measurable parameters from this idea.

IDEA: "${idea}"

Rate each dimension on a 0-100 scale based on the idea description:

- cost (0-100): Implementation cost. 0=very cheap (<$5K), 50=moderate ($50-200K), 100=very expensive (>$1M)
- impact (0-100): Market reach/effect. 0=niche (hundreds), 50=moderate (tens of thousands), 100=massive (millions)
- feasibility (0-100): Technical feasibility. 0=cutting-edge/unproven, 50=moderate, 100=off-the-shelf
- complexity (0-100): System complexity. 0=very simple, 50=moderate, 100=highly complex distributed systems
- time (0-100): Time to market. 0=<1 month, 50=3-6 months, 100=>1 year
- risk (0-100): Business/technical risk. 0=very safe/proven, 50=moderate, 100=highly speculative

Also provide:
- reasoning: One sentence per dimension explaining your score
- confidence: 0-100 how confident you are in these estimates

Return ONLY valid JSON:
{
  "stateVector": {
    "cost": <number>,
    "impact": <number>,
    "feasibility": <number>,
    "complexity": <number>,
    "time": <number>,
    "risk": <number>
  },
  "reasoning": {
    "cost": "<reason>",
    "impact": "<reason>",
    "feasibility": "<reason>",
    "complexity": "<reason>",
    "time": "<reason>",
    "risk": "<reason>"
  },
  "confidence": <number>
}`;

  try {
    const result = await model.generateContent(prompt);
    const text = result.response.text();
    const jsonMatch = text.match(/\{[\s\S]*\}/);

    if (jsonMatch) {
      const data = JSON.parse(jsonMatch[0]);
      return {
        stateVector: validateStateVector(data.stateVector),
        reasoning: data.reasoning || {},
        confidence: data.confidence || 70,
      };
    }
  } catch (error) {
    console.error('[ORCHESTRATOR] State vector extraction failed:', error);
  }

  return {
    stateVector: createDefaultStateVector(),
    reasoning: { note: 'Using default parameters due to extraction error' },
    confidence: 50,
  };
}

// ============================================
// PIPELINE STEP 4: Generate Human Explanations
// ============================================
async function generateExplanations(
  originalIdea: string,
  baseState: IdeaStateVector,
  variants: OptimizedVariant[],
  recommendation: RecommendationReasoning
): Promise<OptimizedVariant[]> {
  const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

  const variantDescriptions = variants.map((v, i) => {
    const d = v.deltas;
    return `
Variant ${i + 1} (${v.strategy.toUpperCase()}):
- Energy: ${v.energy.toFixed(4)} (lower = better trade-offs)
- Changes: Cost ${d.cost >= 0 ? '+' : ''}${d.cost.toFixed(0)}, Impact ${d.impact >= 0 ? '+' : ''}${d.impact.toFixed(0)}, Feasibility ${d.feasibility >= 0 ? '+' : ''}${d.feasibility.toFixed(0)}, Time ${d.time >= 0 ? '+' : ''}${d.time.toFixed(0)}, Risk ${d.risk >= 0 ? '+' : ''}${d.risk.toFixed(0)}
- Recommended: ${v.isRecommended ? 'YES' : 'NO'}`;
  }).join('\n');

  const prompt = `You are explaining optimization results. The quantum-inspired optimizer already generated these variants. Your job is ONLY to explain them clearly.

ORIGINAL IDEA: "${originalIdea}"

BASE STATE: Cost=${baseState.cost}, Impact=${baseState.impact}, Feasibility=${baseState.feasibility}, Complexity=${baseState.complexity}, Time=${baseState.time}, Risk=${baseState.risk}

OPTIMIZED VARIANTS:
${variantDescriptions}

For each variant, write:
1. title: 4-6 word title describing this approach
2. summary: One sentence summary
3. description: 2-3 sentences on what this means practically
4. strengths: 2-3 specific advantages
5. tradeoffs: 2-3 specific trade-offs
6. explanation: Why the optimizer chose these parameter values

IMPORTANT: You are EXPLAINING variants the optimizer created. Do NOT invent new ideas.

Return ONLY valid JSON:
{
  "explanations": [
    {
      "title": "string",
      "summary": "string",
      "description": "string",
      "strengths": ["string", "string"],
      "tradeoffs": ["string", "string"],
      "explanation": "string"
    }
  ]
}`;

  try {
    const result = await model.generateContent(prompt);
    const text = result.response.text();
    const jsonMatch = text.match(/\{[\s\S]*\}/);

    if (jsonMatch) {
      const data = JSON.parse(jsonMatch[0]);

      return variants.map((variant, i) => ({
        ...variant,
        title: data.explanations[i]?.title || getFallbackTitle(variant.strategy),
        summary: data.explanations[i]?.summary || getFallbackSummary(variant.strategy),
        description: data.explanations[i]?.description || '',
        strengths: data.explanations[i]?.strengths || getFallbackStrengths(variant),
        tradeoffs: data.explanations[i]?.tradeoffs || getFallbackTradeoffs(variant),
        explanation: data.explanations[i]?.explanation || '',
      }));
    }
  } catch (error) {
    console.error('[ORCHESTRATOR] Explanation generation failed:', error);
  }

  // Fallback
  return variants.map(v => ({
    ...v,
    title: getFallbackTitle(v.strategy),
    summary: getFallbackSummary(v.strategy),
    description: `Optimized for ${v.strategy} with energy score ${v.energy.toFixed(4)}.`,
    strengths: getFallbackStrengths(v),
    tradeoffs: getFallbackTradeoffs(v),
    explanation: `This variant minimizes the energy function for the ${v.strategy} objective.`,
  }));
}

// Fallback content generators
function getFallbackTitle(strategy: OptimizationStrategy): string {
  return {
    impact: 'Maximum Impact Approach',
    cost: 'Lean Cost-Efficient Path',
    balanced: 'Balanced Optimization',
  }[strategy];
}

function getFallbackSummary(strategy: OptimizationStrategy): string {
  return {
    impact: 'Prioritizes market reach and user acquisition.',
    cost: 'Minimizes resource requirements and budget.',
    balanced: 'Balances all factors for sustainable execution.',
  }[strategy];
}

function getFallbackStrengths(v: OptimizedVariant): string[] {
  const s: string[] = [];
  if (v.state.impact > 70) s.push('High market impact potential');
  if (v.state.cost < 40) s.push('Cost-efficient implementation');
  if (v.state.feasibility > 70) s.push('Highly feasible execution');
  if (v.state.risk < 40) s.push('Lower risk profile');
  if (v.state.time < 40) s.push('Faster time-to-market');
  return s.length >= 2 ? s.slice(0, 3) : [`Optimized for ${v.strategy}`, `Energy: ${v.energy.toFixed(4)}`];
}

function getFallbackTradeoffs(v: OptimizedVariant): string[] {
  const t: string[] = [];
  if (v.state.cost > 60) t.push('Higher implementation costs');
  if (v.state.risk > 60) t.push('Elevated risk factors');
  if (v.state.time > 60) t.push('Longer development timeline');
  if (v.state.impact < 40) t.push('Limited initial reach');
  return t.length >= 2 ? t.slice(0, 3) : ['Requires careful execution'];
}

// ============================================
// MAIN ORCHESTRATOR
// ============================================
export async function POST(request: Request) {
  const startTime = Date.now();

  try {
    const { idea, goal } = await request.json();

    if (!idea || typeof idea !== 'string' || idea.trim().length < 10) {
      return NextResponse.json(
        { error: 'Please provide a valid idea (at least 10 characters)' },
        { status: 400 }
      );
    }

    if (!['impact', 'cost', 'balanced'].includes(goal)) {
      return NextResponse.json(
        { error: 'Invalid goal. Must be: impact, cost, or balanced' },
        { status: 400 }
      );
    }

    const strategy = goal as OptimizationStrategy;
    const pipelineLog: string[] = [];

    // ====== STEP 1 & 2: Research and Extract (LLM - parallel) ======
    pipelineLog.push('Researching competitors and extracting state vector...');

    // Run competitor research and state vector extraction in parallel
    const [competitorAnalysis, extractionResult] = await Promise.all([
      extractCompetitorsAndGaps(idea),
      extractStateVector(idea),
    ]);

    const { stateVector: baseStateVector, reasoning, confidence } = extractionResult;
    pipelineLog.push(`Found ${competitorAnalysis.competitors.length} competitors, ${competitorAnalysis.gaps.length} gaps`);
    pipelineLog.push(`State vector extracted (confidence: ${confidence}%)`);

    // ====== STEP 3: Run Optimization (NO LLM) ======
    pipelineLog.push('Running quantum-inspired trade-off simulation...');
    const { variants: rawVariants, metadata } = optimizeIdea(baseStateVector, strategy);
    pipelineLog.push(`Optimization complete: ${metadata.statesExplored} states explored`);

    // ====== STEP 4: Generate Recommendation (NO LLM) ======
    pipelineLog.push('The optimizer is generating recommendation...');
    const recommendation = generateRecommendation(rawVariants, baseStateVector, strategy);
    pipelineLog.push(`Optimizer recommends: ${recommendation.variantId}`);

    // ====== STEP 5: Generate Explanations (LLM) ======
    pipelineLog.push('Generating human-readable explanations...');
    const explainedVariants = await generateExplanations(idea, baseStateVector, rawVariants, recommendation);
    pipelineLog.push('Explanations complete');

    // ====== Build Response ======
    const processingTime = Date.now() - startTime;

    // Convert to frontend-compatible format
    const variants = explainedVariants.map(v => ({
      title: v.title || getFallbackTitle(v.strategy),
      summary: v.summary || getFallbackSummary(v.strategy),
      description: v.description || '',
      explanation: v.explanation || '',
      strengths: v.strengths || [],
      tradeoffs: v.tradeoffs || [],
      scores: {
        impact: Math.round(v.state.impact),
        cost: Math.round(100 - v.state.cost), // Invert for display (high = efficient)
        feasibility: Math.round(v.state.feasibility),
      },
      stateVector: v.state,
      energy: v.energy,
      isRecommended: v.isRecommended,
      deltas: v.deltas,
      strategy: v.strategy,
    }));

    return NextResponse.json({
      success: true,

      // User's idea
      idea: idea.trim(),
      goal: strategy,

      // Core decision data
      baseStateVector,
      variants,
      recommendation,

      // Market research
      competitorAnalysis,

      // Metadata
      optimizationMetadata: {
        ...metadata,
        processingTimeMs: processingTime,
        extractionConfidence: confidence,
      },
      extractionReasoning: reasoning,

      // Pipeline transparency
      pipeline: pipelineLog,
    });

  } catch (error) {
    console.error('[ORCHESTRATOR] Fatal error:', error);

    // Even on error, try to return something useful
    const fallbackBase = createDefaultStateVector();
    const { variants, metadata } = optimizeIdea(fallbackBase, 'balanced');
    const recommendation = generateRecommendation(variants, fallbackBase, 'balanced');

    return NextResponse.json({
      success: false,
      error: 'Processing error - using fallback optimization',

      baseStateVector: fallbackBase,
      variants: variants.map(v => ({
        title: getFallbackTitle(v.strategy),
        summary: getFallbackSummary(v.strategy),
        description: `Fallback variant optimized for ${v.strategy}.`,
        explanation: 'Generated using default parameters.',
        strengths: getFallbackStrengths(v),
        tradeoffs: getFallbackTradeoffs(v),
        scores: {
          impact: Math.round(v.state.impact),
          cost: Math.round(100 - v.state.cost),
          feasibility: Math.round(v.state.feasibility),
        },
        stateVector: v.state,
        energy: v.energy,
        isRecommended: v.isRecommended,
        deltas: v.deltas,
        strategy: v.strategy,
      })),
      recommendation,
      competitorAnalysis: {
        competitors: [],
        gaps: [],
        analyzedAt: new Date().toISOString(),
      },
      optimizationMetadata: metadata,
      isFallback: true,
    });
  }
}
