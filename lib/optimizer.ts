/**
 * OPEN-MIND Quantum-Inspired Optimization Engine
 * 
 * This module implements the core optimization logic using principles inspired
 * by quantum mechanics and multi-objective optimization theory.
 * 
 * Key concepts:
 * - Idea State Vector (ISV): Mathematical representation of an idea's properties
 * - Energy Function (Hamiltonian): Measures how well a state matches goals
 * - Mutation: Small perturbations to explore solution space
 * - Simulated Annealing: Temperature-based acceptance of worse states
 * - Pareto Optimization: Finding non-dominated solutions across objectives
 * 
 * THIS MODULE DOES NOT USE LLM - It is pure mathematical optimization.
 */

import type { 
  IdeaStateVector, 
  OptimizedVariant, 
  OptimizationStrategy,
  RecommendationReasoning 
} from '@/types';

// ============================================
// CONFIGURATION
// ============================================

const CONFIG = {
  // Optimization parameters
  POPULATION_SIZE: 30,         // Number of states to explore
  ITERATIONS: 50,              // Optimization iterations
  INITIAL_TEMPERATURE: 100,    // Starting temperature for annealing
  COOLING_RATE: 0.95,          // Temperature reduction per iteration
  MUTATION_STRENGTH: 8,        // Base mutation magnitude (±)
  
  // Convergence detection
  CONVERGENCE_THRESHOLD: 0.001,
  CONVERGENCE_WINDOW: 10,
  
  // Output
  TOP_VARIANTS: 3,             // Number of variants to return
};

// ============================================
// WEIGHT MATRICES FOR OPTIMIZATION GOALS
// ============================================

/**
 * Weight vectors for different optimization strategies
 * Positive weights = maximize, Negative weights = minimize
 * 
 * Energy = Σ(weight_i * normalized_value_i)
 * Lower energy = better solution
 */
const STRATEGY_WEIGHTS: Record<OptimizationStrategy, Record<keyof IdeaStateVector, number>> = {
  impact: {
    cost: 0.15,        // Slight penalty for high cost
    impact: -0.35,     // Strongly reward high impact (negative = minimize negative impact = maximize impact)
    feasibility: -0.15, // Reward feasibility
    complexity: 0.10,  // Slight penalty for complexity
    time: 0.10,        // Slight penalty for time
    risk: 0.15,        // Moderate penalty for risk
  },
  cost: {
    cost: -0.35,       // Strongly reward low cost
    impact: -0.10,     // Some reward for impact
    feasibility: -0.20, // Reward feasibility
    complexity: -0.15, // Reward simplicity (low complexity)
    time: -0.15,       // Reward fast time
    risk: 0.05,        // Minor penalty for risk
  },
  balanced: {
    cost: -0.15,       // Balanced cost consideration
    impact: -0.20,     // Balanced impact consideration
    feasibility: -0.20, // Balanced feasibility
    complexity: -0.15, // Balanced complexity
    time: -0.15,       // Balanced time
    risk: -0.15,       // Balanced risk
  },
};

// ============================================
// ENERGY / HAMILTONIAN FUNCTION
// ============================================

/**
 * Calculate the "energy" of an Idea State Vector
 * Lower energy = better alignment with optimization goal
 * 
 * This is analogous to a Hamiltonian in quantum mechanics,
 * where the system seeks to minimize total energy.
 * 
 * @param state - The Idea State Vector to evaluate
 * @param strategy - The optimization goal
 * @returns Energy value (lower is better)
 */
export function calculateEnergy(
  state: IdeaStateVector,
  strategy: OptimizationStrategy
): number {
  const weights = STRATEGY_WEIGHTS[strategy];
  
  let energy = 0;
  const dimensions = Object.keys(state) as (keyof IdeaStateVector)[];
  
  for (const dim of dimensions) {
    // Normalize to 0-1 range
    const normalizedValue = state[dim] / 100;
    energy += weights[dim] * normalizedValue;
  }
  
  // Add interaction terms (non-linear effects)
  // High impact + low cost = bonus
  const impactCostInteraction = (state.impact / 100) * (1 - state.cost / 100);
  energy -= 0.1 * impactCostInteraction;
  
  // High feasibility + low complexity = bonus
  const feasibilityComplexityInteraction = (state.feasibility / 100) * (1 - state.complexity / 100);
  energy -= 0.05 * feasibilityComplexityInteraction;
  
  // Low risk + low time = bonus
  const riskTimeInteraction = (1 - state.risk / 100) * (1 - state.time / 100);
  energy -= 0.05 * riskTimeInteraction;
  
  return energy;
}

// ============================================
// MUTATION FUNCTION
// ============================================

/**
 * Mutate an Idea State Vector by applying small random perturbations
 * 
 * Uses Gaussian-like distribution centered around current values
 * Respects bounds [0, 100] for all dimensions
 * 
 * @param state - The base state to mutate
 * @param temperature - Current temperature (affects mutation strength)
 * @returns A new mutated state
 */
export function mutate(
  state: IdeaStateVector,
  temperature: number = CONFIG.INITIAL_TEMPERATURE
): IdeaStateVector {
  const temperatureFactor = temperature / CONFIG.INITIAL_TEMPERATURE;
  const mutationStrength = CONFIG.MUTATION_STRENGTH * temperatureFactor;
  
  const mutated: IdeaStateVector = { ...state };
  const dimensions = Object.keys(state) as (keyof IdeaStateVector)[];
  
  for (const dim of dimensions) {
    // Gaussian-like perturbation using Box-Muller transform approximation
    const u1 = Math.random();
    const u2 = Math.random();
    const gaussian = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    
    const delta = gaussian * mutationStrength;
    const newValue = state[dim] + delta;
    
    // Clamp to valid range [0, 100]
    mutated[dim] = Math.max(0, Math.min(100, newValue));
  }
  
  return mutated;
}

/**
 * Generate a targeted mutation based on strategy
 * Biases mutations toward improving specific dimensions
 * 
 * @param state - Base state
 * @param strategy - Optimization goal
 * @param temperature - Current temperature
 * @returns Strategically mutated state
 */
export function strategicMutate(
  state: IdeaStateVector,
  strategy: OptimizationStrategy,
  temperature: number
): IdeaStateVector {
  const mutated = mutate(state, temperature);
  
  // Apply strategic bias
  const biasStrength = 0.3 * (temperature / CONFIG.INITIAL_TEMPERATURE);
  
  switch (strategy) {
    case 'impact':
      // Bias toward higher impact
      mutated.impact = Math.min(100, mutated.impact + Math.random() * 10 * biasStrength);
      break;
    case 'cost':
      // Bias toward lower cost and complexity
      mutated.cost = Math.max(0, mutated.cost - Math.random() * 10 * biasStrength);
      mutated.complexity = Math.max(0, mutated.complexity - Math.random() * 5 * biasStrength);
      break;
    case 'balanced':
      // Push all dimensions toward moderate values (60-75 range)
      const dimensions = Object.keys(mutated) as (keyof IdeaStateVector)[];
      for (const dim of dimensions) {
        const target = dim === 'impact' || dim === 'feasibility' ? 75 : 35;
        const current = mutated[dim];
        mutated[dim] = current + (target - current) * 0.1 * biasStrength;
      }
      break;
  }
  
  return mutated;
}

// ============================================
// PARETO DOMINANCE
// ============================================

/**
 * Check if state A dominates state B (Pareto dominance)
 * A dominates B if A is better or equal in all dimensions and strictly better in at least one
 */
function dominates(a: IdeaStateVector, b: IdeaStateVector, strategy: OptimizationStrategy): boolean {
  let dominated = false;
  let strictlyBetter = false;
  
  const aEnergy = calculateEnergy(a, strategy);
  const bEnergy = calculateEnergy(b, strategy);
  
  // Simple energy-based dominance for primary objective
  if (aEnergy < bEnergy) {
    strictlyBetter = true;
  }
  
  // Also check multi-objective criteria
  const dimensions = Object.keys(a) as (keyof IdeaStateVector)[];
  let betterCount = 0;
  let worseCount = 0;
  
  for (const dim of dimensions) {
    const aVal = a[dim];
    const bVal = b[dim];
    
    // For cost, complexity, time, risk: lower is better
    // For impact, feasibility: higher is better
    const isLowerBetter = ['cost', 'complexity', 'time', 'risk'].includes(dim);
    
    if (isLowerBetter) {
      if (aVal < bVal) betterCount++;
      if (aVal > bVal) worseCount++;
    } else {
      if (aVal > bVal) betterCount++;
      if (aVal < bVal) worseCount++;
    }
  }
  
  // A dominates B if better in more dimensions and not worse in too many
  dominated = strictlyBetter || (betterCount > worseCount && worseCount <= 1);
  
  return dominated;
}

/**
 * Extract Pareto front from a population of states
 */
function getParetoFront(
  population: { state: IdeaStateVector; energy: number }[],
  strategy: OptimizationStrategy
): { state: IdeaStateVector; energy: number }[] {
  const paretoFront: { state: IdeaStateVector; energy: number }[] = [];
  
  for (const candidate of population) {
    let isDominated = false;
    
    for (const other of population) {
      if (candidate !== other && dominates(other.state, candidate.state, strategy)) {
        isDominated = true;
        break;
      }
    }
    
    if (!isDominated) {
      paretoFront.push(candidate);
    }
  }
  
  return paretoFront;
}

// ============================================
// MAIN OPTIMIZATION LOOP
// ============================================

/**
 * Quantum-Inspired Multi-Objective Optimization
 * 
 * Uses simulated annealing combined with Pareto optimization
 * to explore the solution space and find optimal trade-offs.
 * 
 * @param base - The initial Idea State Vector (extracted from raw idea)
 * @param strategy - The optimization goal
 * @returns Array of optimized variants
 */
export function optimizeIdea(
  base: IdeaStateVector,
  strategy: OptimizationStrategy
): { variants: OptimizedVariant[]; metadata: { iterationsRun: number; statesExplored: number; paretoFrontSize: number; convergenceScore: number } } {
  // Track all explored states
  const allStates: { state: IdeaStateVector; energy: number }[] = [];
  
  // Initialize population with base state and random mutations
  let population: { state: IdeaStateVector; energy: number }[] = [];
  
  // Add base state
  population.push({ state: base, energy: calculateEnergy(base, strategy) });
  
  // Generate initial population through mutations
  for (let i = 0; i < CONFIG.POPULATION_SIZE - 1; i++) {
    const mutated = strategicMutate(base, strategy, CONFIG.INITIAL_TEMPERATURE);
    population.push({ state: mutated, energy: calculateEnergy(mutated, strategy) });
  }
  
  // Track convergence
  let temperature = CONFIG.INITIAL_TEMPERATURE;
  const energyHistory: number[] = [];
  let iterationsRun = 0;
  
  // Main optimization loop
  for (let iter = 0; iter < CONFIG.ITERATIONS; iter++) {
    iterationsRun++;
    const newPopulation: { state: IdeaStateVector; energy: number }[] = [];
    
    for (const individual of population) {
      // Generate candidate through strategic mutation
      const candidate = strategicMutate(individual.state, strategy, temperature);
      const candidateEnergy = calculateEnergy(candidate, strategy);
      
      // Simulated annealing acceptance criteria
      const deltaEnergy = candidateEnergy - individual.energy;
      
      if (deltaEnergy < 0) {
        // Better solution - always accept
        newPopulation.push({ state: candidate, energy: candidateEnergy });
      } else {
        // Worse solution - accept with probability based on temperature
        const acceptanceProbability = Math.exp(-deltaEnergy / (temperature * 0.01));
        if (Math.random() < acceptanceProbability) {
          newPopulation.push({ state: candidate, energy: candidateEnergy });
        } else {
          newPopulation.push(individual);
        }
      }
      
      allStates.push({ state: candidate, energy: candidateEnergy });
    }
    
    population = newPopulation;
    
    // Cool down temperature
    temperature *= CONFIG.COOLING_RATE;
    
    // Track average energy for convergence detection
    const avgEnergy = population.reduce((sum, p) => sum + p.energy, 0) / population.length;
    energyHistory.push(avgEnergy);
    
    // Check for convergence
    if (energyHistory.length >= CONFIG.CONVERGENCE_WINDOW) {
      const recentEnergies = energyHistory.slice(-CONFIG.CONVERGENCE_WINDOW);
      const variance = calculateVariance(recentEnergies);
      if (variance < CONFIG.CONVERGENCE_THRESHOLD) {
        break; // Converged
      }
    }
  }
  
  // Get Pareto front
  const paretoFront = getParetoFront(population, strategy);
  
  // Sort by energy and select top variants
  const sortedStates = [...population].sort((a, b) => a.energy - b.energy);
  
  // Select diverse top variants for each strategy angle
  const selectedVariants = selectDiverseVariants(sortedStates, paretoFront, base, strategy);
  
  // Calculate convergence score
  const finalEnergies = population.map(p => p.energy);
  const convergenceScore = 1 - (calculateVariance(finalEnergies) / (calculateVariance([...Array(10)].map(() => Math.random())) + 0.001));
  
  // Build OptimizedVariant objects
  const variants: OptimizedVariant[] = selectedVariants.map((s, index) => ({
    id: generateVariantId(strategy, index),
    state: s.state,
    baseState: base,
    energy: s.energy,
    strategy: getVariantStrategy(index, strategy),
    deltas: calculateDeltas(base, s.state),
    isRecommended: index === 0, // Lowest energy is recommended
  }));
  
  return {
    variants,
    metadata: {
      iterationsRun,
      statesExplored: allStates.length,
      paretoFrontSize: paretoFront.length,
      convergenceScore: Math.max(0, Math.min(1, convergenceScore)),
    },
  };
}

// ============================================
// HELPER FUNCTIONS
// ============================================

function calculateVariance(values: number[]): number {
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  return values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / values.length;
}

function calculateDeltas(base: IdeaStateVector, variant: IdeaStateVector): IdeaStateVector {
  return {
    cost: Math.round((variant.cost - base.cost) * 10) / 10,
    impact: Math.round((variant.impact - base.impact) * 10) / 10,
    feasibility: Math.round((variant.feasibility - base.feasibility) * 10) / 10,
    complexity: Math.round((variant.complexity - base.complexity) * 10) / 10,
    time: Math.round((variant.time - base.time) * 10) / 10,
    risk: Math.round((variant.risk - base.risk) * 10) / 10,
  };
}

function generateVariantId(strategy: OptimizationStrategy, index: number): string {
  return `${strategy}-v${index + 1}-${Date.now().toString(36)}`;
}

function getVariantStrategy(index: number, baseStrategy: OptimizationStrategy): OptimizationStrategy {
  // Assign different strategic labels to variants for diversity
  const strategies: OptimizationStrategy[] = ['impact', 'cost', 'balanced'];
  if (baseStrategy === 'balanced') {
    return strategies[index % 3];
  }
  // First variant matches base strategy, others explore alternatives
  if (index === 0) return baseStrategy;
  if (index === 1) return 'balanced';
  return baseStrategy === 'impact' ? 'cost' : 'impact';
}

function selectDiverseVariants(
  sortedStates: { state: IdeaStateVector; energy: number }[],
  paretoFront: { state: IdeaStateVector; energy: number }[],
  base: IdeaStateVector,
  strategy: OptimizationStrategy
): { state: IdeaStateVector; energy: number }[] {
  const selected: { state: IdeaStateVector; energy: number }[] = [];
  
  // Always include the best by energy
  if (sortedStates.length > 0) {
    selected.push(sortedStates[0]);
  }
  
  // Add a cost-optimized variant (lowest cost with acceptable impact)
  const costOptimized = [...sortedStates]
    .sort((a, b) => {
      const costDiff = a.state.cost - b.state.cost;
      if (Math.abs(costDiff) > 5) return costDiff;
      return b.state.impact - a.state.impact;
    })
    .find(s => !selected.some(sel => stateDistance(sel.state, s.state) < 10));
  
  if (costOptimized) {
    selected.push(costOptimized);
  }
  
  // Add an impact-optimized variant (highest impact with acceptable cost)
  const impactOptimized = [...sortedStates]
    .sort((a, b) => {
      const impactDiff = b.state.impact - a.state.impact;
      if (Math.abs(impactDiff) > 5) return impactDiff;
      return a.state.cost - b.state.cost;
    })
    .find(s => !selected.some(sel => stateDistance(sel.state, s.state) < 10));
  
  if (impactOptimized) {
    selected.push(impactOptimized);
  }
  
  // Fill remaining slots from Pareto front
  for (const p of paretoFront) {
    if (selected.length >= CONFIG.TOP_VARIANTS) break;
    if (!selected.some(sel => stateDistance(sel.state, p.state) < 10)) {
      selected.push(p);
    }
  }
  
  // Ensure we have exactly 3 variants
  while (selected.length < CONFIG.TOP_VARIANTS && sortedStates.length > selected.length) {
    const next = sortedStates.find(s => !selected.includes(s));
    if (next) selected.push(next);
    else break;
  }
  
  return selected.slice(0, CONFIG.TOP_VARIANTS);
}

function stateDistance(a: IdeaStateVector, b: IdeaStateVector): number {
  const dimensions = Object.keys(a) as (keyof IdeaStateVector)[];
  let sum = 0;
  for (const dim of dimensions) {
    sum += Math.pow(a[dim] - b[dim], 2);
  }
  return Math.sqrt(sum);
}

// ============================================
// RECOMMENDATION ENGINE
// ============================================

/**
 * Generate recommendation reasoning for the best variant
 * This is deterministic and does not use LLM
 */
export function generateRecommendation(
  variants: OptimizedVariant[],
  baseState: IdeaStateVector,
  strategy: OptimizationStrategy
): RecommendationReasoning {
  // Find the recommended variant (lowest energy)
  const recommended = variants.find(v => v.isRecommended) || variants[0];
  
  // Calculate metrics
  const costEfficiency = (100 - recommended.state.cost) / 100;
  const impactRatio = recommended.state.impact / Math.max(recommended.state.cost, 1);
  const riskAdjustedScore = (recommended.state.impact * (100 - recommended.state.risk)) / 100;
  const timeToValue = (100 - recommended.state.time) * (recommended.state.feasibility / 100);
  
  // Generate primary reason based on strategy and state
  let primaryReason: string;
  const deltas = recommended.deltas;
  
  if (strategy === 'impact') {
    primaryReason = `Maximizes market impact (${recommended.state.impact.toFixed(0)}%) while maintaining ${costEfficiency > 0.6 ? 'acceptable' : 'manageable'} costs.`;
  } else if (strategy === 'cost') {
    primaryReason = `Achieves ${(costEfficiency * 100).toFixed(0)}% cost efficiency with ${recommended.state.impact.toFixed(0)}% impact retention.`;
  } else {
    primaryReason = `Optimal balance across all dimensions with impact-to-cost ratio of ${impactRatio.toFixed(2)}.`;
  }
  
  // Generate trade-off summary
  const improvements: string[] = [];
  const tradeoffs: string[] = [];
  
  if (deltas.impact > 0) improvements.push(`+${deltas.impact.toFixed(0)}% impact`);
  if (deltas.impact < 0) tradeoffs.push(`${deltas.impact.toFixed(0)}% impact`);
  
  if (deltas.cost < 0) improvements.push(`${deltas.cost.toFixed(0)}% cost`);
  if (deltas.cost > 0) tradeoffs.push(`+${deltas.cost.toFixed(0)}% cost`);
  
  if (deltas.risk < 0) improvements.push(`${deltas.risk.toFixed(0)}% risk`);
  if (deltas.risk > 0) tradeoffs.push(`+${deltas.risk.toFixed(0)}% risk`);
  
  if (deltas.time < 0) improvements.push(`${deltas.time.toFixed(0)}% time`);
  if (deltas.feasibility > 0) improvements.push(`+${deltas.feasibility.toFixed(0)}% feasibility`);
  
  const tradeoffSummary = `Gains: ${improvements.join(', ') || 'stable'}. Trade-offs: ${tradeoffs.join(', ') || 'minimal'}.`;
  
  return {
    variantId: recommended.id,
    primaryReason,
    tradeoffSummary,
    metrics: {
      costEfficiency: Math.round(costEfficiency * 100),
      impactRatio: Math.round(impactRatio * 100) / 100,
      riskAdjustedScore: Math.round(riskAdjustedScore),
      timeToValue: Math.round(timeToValue),
    },
  };
}

// ============================================
// STATE VECTOR VALIDATION
// ============================================

/**
 * Validate and normalize an Idea State Vector
 */
export function validateStateVector(state: Partial<IdeaStateVector>): IdeaStateVector {
  const defaults: IdeaStateVector = {
    cost: 50,
    impact: 50,
    feasibility: 50,
    complexity: 50,
    time: 50,
    risk: 50,
  };
  
  const validated: IdeaStateVector = { ...defaults };
  
  for (const key of Object.keys(defaults) as (keyof IdeaStateVector)[]) {
    if (state[key] !== undefined && typeof state[key] === 'number') {
      validated[key] = Math.max(0, Math.min(100, state[key]));
    }
  }
  
  return validated;
}

/**
 * Create a default state vector for fallback scenarios
 */
export function createDefaultStateVector(): IdeaStateVector {
  return {
    cost: 50,
    impact: 50,
    feasibility: 50,
    complexity: 50,
    time: 50,
    risk: 50,
  };
}
