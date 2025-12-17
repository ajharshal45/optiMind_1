/**
 * OPEN-MIND: Idea State Vector Extraction API
 * 
 * This endpoint uses LLM to extract structured parameters from raw idea text
 * and convert them into an Idea State Vector (ISV).
 * 
 * The LLM's role is ONLY parameter extraction, not optimization.
 */

import { GoogleGenerativeAI } from '@google/generative-ai';
import { NextResponse } from 'next/server';
import type { IdeaStateVector } from '@/types';
import { validateStateVector, createDefaultStateVector } from '@/lib/optimizer';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

export async function POST(request: Request) {
  try {
    const { idea } = await request.json();

    if (!idea || idea.length < 10) {
      return NextResponse.json(
        { error: 'Idea too short for analysis' },
        { status: 400 }
      );
    }

    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

    const prompt = `You are an expert business analyst. Your task is to extract quantitative parameters from this idea description and convert them into an Idea State Vector.

IDEA: "${idea}"

Analyze the idea and estimate each dimension on a 0-100 scale:

1. **cost** (0-100): Estimated implementation cost
   - 0-20: Very low cost (< $5K, can bootstrap)
   - 21-40: Low cost ($5K-$50K)
   - 41-60: Moderate cost ($50K-$200K)
   - 61-80: High cost ($200K-$1M)
   - 81-100: Very high cost (> $1M)

2. **impact** (0-100): Potential market impact and reach
   - 0-20: Niche impact (hundreds of users)
   - 21-40: Small impact (thousands)
   - 41-60: Moderate impact (tens of thousands)
   - 61-80: High impact (hundreds of thousands)
   - 81-100: Massive impact (millions+)

3. **feasibility** (0-100): Technical and operational feasibility
   - 0-20: Very hard (cutting-edge tech, unproven)
   - 21-40: Hard (significant technical challenges)
   - 41-60: Moderate (known solutions exist)
   - 61-80: Easy (straightforward implementation)
   - 81-100: Very easy (off-the-shelf solutions)

4. **complexity** (0-100): System architecture complexity
   - 0-20: Very simple (single component)
   - 21-40: Simple (few components)
   - 41-60: Moderate (multiple integrated systems)
   - 61-80: Complex (many dependencies)
   - 81-100: Very complex (distributed, multi-region)

5. **time** (0-100): Time to market
   - 0-20: Very fast (< 1 month)
   - 21-40: Fast (1-3 months)
   - 41-60: Moderate (3-6 months)
   - 61-80: Slow (6-12 months)
   - 81-100: Very slow (> 1 year)

6. **risk** (0-100): Business and technical risk
   - 0-20: Very low risk (proven market, simple tech)
   - 21-40: Low risk (some unknowns)
   - 41-60: Moderate risk (market validation needed)
   - 61-80: High risk (unproven concept)
   - 81-100: Very high risk (speculative)

Also provide:
- **reasoning**: Brief explanation (1-2 sentences per dimension) of why you assigned each score
- **constraints**: Any key constraints or dependencies identified
- **assumptions**: Assumptions made during analysis

Return ONLY valid JSON in this exact format:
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
    "cost": "<string>",
    "impact": "<string>",
    "feasibility": "<string>",
    "complexity": "<string>",
    "time": "<string>",
    "risk": "<string>"
  },
  "constraints": ["<string>", "<string>"],
  "assumptions": ["<string>", "<string>"]
}`;

    const result = await model.generateContent(prompt);
    const response = result.response;
    const text = response.text();

    // Parse JSON from response
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error('No valid JSON in response');
    }

    const data = JSON.parse(jsonMatch[0]);

    // Validate and normalize the state vector
    const validatedStateVector = validateStateVector(data.stateVector);

    return NextResponse.json({
      stateVector: validatedStateVector,
      reasoning: data.reasoning || {},
      constraints: data.constraints || [],
      assumptions: data.assumptions || [],
      extractedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error('ISV Extraction error:', error);
    
    // Return a sensible default state vector on error
    // The optimization can still proceed with defaults
    return NextResponse.json({
      stateVector: createDefaultStateVector(),
      reasoning: {
        cost: 'Default estimate due to analysis error',
        impact: 'Default estimate due to analysis error',
        feasibility: 'Default estimate due to analysis error',
        complexity: 'Default estimate due to analysis error',
        time: 'Default estimate due to analysis error',
        risk: 'Default estimate due to analysis error',
      },
      constraints: ['Analysis incomplete - using default parameters'],
      assumptions: ['Default values applied'],
      extractedAt: new Date().toISOString(),
      isDefault: true,
    });
  }
}
