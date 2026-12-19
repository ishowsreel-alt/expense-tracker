import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '512kb' }));

// Reject unexpected cross-origin mutations on API routes when Origin header is present
app.use('/api', (req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const FinancialContextSchema = z.object({
  studentName: z.string().max(80).default('Student'),
  currency: z.string().max(8).default('INR'),
  currencySymbol: z.string().max(4).default('₹'),
  monthlyAllowance: z.number().nonnegative().max(10000000),
  totalSpent: z.number().nonnegative().max(10000000),
  remainingBalance: z.number().min(-10000000).max(10000000),
  totalSavings: z.number().nonnegative().max(10000000),
  dailyAverage: z.number().nonnegative().max(1000000),
  dailyLimit: z.number().nonnegative().max(1000000),
  daysRemainingInMonth: z.number().int().min(0).max(31),
  savingsTarget: z.number().nonnegative().max(10000000),
  essentialSpent: z.number().nonnegative().max(10000000),
  nonEssentialSpent: z.number().nonnegative().max(10000000),
  categoryBreakdown: z
    .array(
      z.object({
        category: z.string().max(60),
        spent: z.number().nonnegative(),
        budget: z.number().nonnegative(),
      })
    )
    .max(15),
  recurringLeaks: z
    .array(
      z.object({
        label: z.string().max(80),
        count: z.number().int().nonnegative(),
        monthlyTotal: z.number().nonnegative(),
        yearlyEstimate: z.number().nonnegative(),
        potentialMonthlySaving: z.number().nonnegative(),
      })
    )
    .max(12),
  subscriptions: z
    .array(
      z.object({
        name: z.string().max(80),
        monthlyCost: z.number().nonnegative(),
        usageFrequency: z.string().max(24),
      })
    )
    .max(25),
  goals: z
    .array(
      z.object({
        name: z.string().max(80),
        targetAmount: z.number().nonnegative(),
        currentAmount: z.number().nonnegative(),
        targetDate: z.string().max(16),
      })
    )
    .max(15),
  recentExpenses: z
    .array(
      z.object({
        description: z.string().max(120),
        category: z.string().max(60),
        amount: z.number().nonnegative(),
        date: z.string().max(16),
        isEssential: z.boolean(),
      })
    )
    .max(25),
});

const ChatRequestSchema = z.object({
  message: z.string().trim().min(1).max(1000),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().max(2000),
      })
    )
    .max(12)
    .optional(),
  context: FinancialContextSchema,
});

const AffordabilityRequestSchema = z.object({
  itemName: z.string().trim().min(1).max(100),
  price: z.number().positive().max(10000000),
  context: FinancialContextSchema,
});

function formatContextForPrompt(ctx: z.infer<typeof FinancialContextSchema>): string {
  const sym = ctx.currencySymbol;
  const categories =
    ctx.categoryBreakdown
      .map((c) => `- ${c.category}: spent ${sym}${c.spent.toFixed(0)} of ${sym}${c.budget.toFixed(0)} budget`)
      .join('\n') || '- No category expenses logged yet';

  const leaks =
    ctx.recurringLeaks
      .map(
        (l) =>
          `- "${l.label}": ${l.count}x (~${sym}${l.monthlyTotal.toFixed(0)}/mo, ~${sym}${l.yearlyEstimate.toFixed(0)}/yr, could save ${sym}${l.potentialMonthlySaving.toFixed(0)}/mo)`
      )
      .join('\n') || '- No recurring micro-expense leaks detected yet';

  const subs =
    ctx.subscriptions
      .map((s) => `- ${s.name}: ${sym}${s.monthlyCost.toFixed(0)}/mo (usage: ${s.usageFrequency})`)
      .join('\n') || '- None';

  const goals =
    ctx.goals
      .map(
        (g) =>
          `- ${g.name}: ${sym}${g.currentAmount.toFixed(0)} / ${sym}${g.targetAmount.toFixed(0)} (by ${g.targetDate})`
      )
      .join('\n') || '- None';

  const recent =
    ctx.recentExpenses
      .slice(0, 12)
      .map(
        (e) =>
          `- ${e.date}: ${e.description} (${e.category}, ${e.isEssential ? 'Essential' : 'Non-essential'}) — ${sym}${e.amount.toFixed(0)}`
      )
      .join('\n') || '- None';

  return `Student Name: ${ctx.studentName}
Currency: ${ctx.currency} (${sym})
Monthly Allowance: ${sym}${ctx.monthlyAllowance.toFixed(0)}
Total Spent This Month: ${sym}${ctx.totalSpent.toFixed(0)} (Essential: ${sym}${ctx.essentialSpent.toFixed(0)}, Non-essential: ${sym}${ctx.nonEssentialSpent.toFixed(0)})
Remaining Balance: ${sym}${ctx.remainingBalance.toFixed(0)}
Days Remaining in Month: ${ctx.daysRemainingInMonth}
Daily Spending Average: ${sym}${ctx.dailyAverage.toFixed(0)} | Daily Limit: ${sym}${ctx.dailyLimit.toFixed(0)}
Total Savings: ${sym}${ctx.totalSavings.toFixed(0)} | Monthly Savings Target: ${sym}${ctx.savingsTarget.toFixed(0)}

Category Breakdown:
${categories}

Detected Recurring Micro-Expenses:
${leaks}

Active Subscriptions:
${subs}

Savings Goals:
${goals}

Recent Transactions:
${recent}`;
}

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.post('/api/coach/chat', async (req, res) => {
  if (!process.env.GEMINI_API_KEY) {
    res.status(503).json({
      error: 'GEMINI_API_KEY is not configured. Please add it in Settings > Secrets.',
    });
    return;
  }

  const parsed = ChatRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid request payload.', details: parsed.error.flatten() });
    return;
  }

  const { message, history = [], context } = parsed.data;
  const formattedContext = formatContextForPrompt(context);

  const systemInstruction = `You are PocketWise Coach, a warm, practical, encouraging personal finance mentor built specifically for college students.
Rules:
1. Ground EVERY answer in the student's actual numbers provided below. Cite exact currency amounts (${context.currencySymbol}), categories, recurring habits, subscriptions, and goals. Never give vague generic advice when data exists.
2. Keep responses concise, structured, and easy to skim on a student's phone: lead with the direct answer in 1-2 sentences, then 2-4 crisp bulleted action steps with exact savings amounts.
3. Be friendly and motivating—never judgmental or preachy.
4. Keep total length under 220 words unless the user asks for a detailed breakdown.
5. Never ask for passwords, bank numbers, or API keys.

CURRENT STUDENT FINANCIAL SNAPSHOT:
${formattedContext}`;

  const historyText = history
    .slice(-8)
    .map((h) => `${h.role === 'user' ? 'Student' : 'Coach'}: ${h.content}`)
    .join('\n');

  const promptInput = historyText
    ? `Previous conversation:\n${historyText}\n\nStudent: ${message}`
    : message;

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: promptInput,
      system_instruction: systemInstruction,
      generation_config: {
        thinking_level: 'low',
      },
      store: false,
    });

    const reply = interaction.output_text?.trim();
    if (!reply) {
      res.status(502).json({ error: 'The coach returned an empty response. Please try again.' });
      return;
    }

    res.json({ reply });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unable to reach AI coach service.';
    console.error('Gemini chat error:', msg);
    const isQuota = msg.includes('429') || msg.toLowerCase().includes('resource_exhausted');
    const isAuth = msg.includes('401') || msg.includes('403') || msg.toLowerCase().includes('api_key');
    res.status(isQuota ? 429 : isAuth ? 403 : 502).json({
      error: isQuota
        ? 'API quota reached. Please try again shortly or check your billing key in Settings > Secrets.'
        : isAuth
        ? 'Please check your Gemini API key in Settings > Secrets.'
        : 'AI Coach encountered an error while generating advice. Please try again.',
    });
  }
});

app.post('/api/coach/affordability', async (req, res) => {
  if (!process.env.GEMINI_API_KEY) {
    res.status(503).json({
      error: 'GEMINI_API_KEY is not configured. Please add it in Settings > Secrets.',
    });
    return;
  }

  const parsed = AffordabilityRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid affordability check request.' });
    return;
  }

  const { itemName, price, context } = parsed.data;
  const formattedContext = formatContextForPrompt(context);

  const systemInstruction = `You are PocketWise Coach evaluating whether a college student can safely afford a purchase right now.
Base your verdict strictly on their remaining balance, days left in month, daily limit, non-essential spending, and savings goals.

STUDENT SNAPSHOT:
${formattedContext}`;

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: `The student wants to buy "${itemName}" for ${context.currencySymbol}${price.toFixed(0)}. Evaluate if they can afford it today and return structured JSON.`,
      system_instruction: systemInstruction,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            verdict: {
              type: 'string',
              enum: ['affordable', 'cautious', 'skip'],
            },
            headline: { type: 'string' },
            reasoning: { type: 'string' },
            dailyBudgetImpact: { type: 'string' },
            savingPlan: { type: 'string' },
          },
          required: ['verdict', 'headline', 'reasoning', 'dailyBudgetImpact', 'savingPlan'],
        },
      },
    });

    const raw = interaction.output_text?.trim();
    if (!raw) {
      res.status(502).json({ error: 'Empty affordability evaluation returned.' });
      return;
    }

    const result = JSON.parse(raw);
    res.json(result);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unable to evaluate purchase.';
    console.error('Gemini affordability error:', msg);
    res.status(502).json({ error: 'Could not evaluate this purchase right now. Please try again.' });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`PocketWise server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
