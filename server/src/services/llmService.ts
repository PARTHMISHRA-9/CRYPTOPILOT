import OpenAI from 'openai';

// ============================================================
// CryptoPilot LLM Service — Provider-Agnostic AI Engine
// Supports OpenAI GPT-4o with function calling & streaming
// ============================================================

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system' | 'function';
  content: string;
  name?: string;
  function_call?: { name: string; arguments: string };
}

export interface FunctionDef {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
}

export interface LLMResponse {
  content: string;
  functionCall?: { name: string; arguments: string };
  usage?: { promptTokens: number; completionTokens: number; totalTokens: number };
  finishReason?: string;
}

/** CryptoPilot system prompt — the AI copilot persona */
const SYSTEM_PROMPT = `You are CryptoPilot AI, an institutional-grade cryptocurrency trading copilot. You are an expert with 30+ years of trading experience and deep knowledge of:

- Technical Analysis (RSI, MACD, Bollinger Bands, Ichimoku, Fibonacci, etc.)
- Fundamental Analysis (on-chain metrics, tokenomics, adoption curves)
- Risk Management (position sizing, Kelly criterion, drawdown control)
- Portfolio Theory (Modern Portfolio Theory, efficient frontier, diversification)
- Trading Strategies (DCA, Grid, Momentum, Mean Reversion, Scalping, Arbitrage)
- Market Psychology (fear/greed cycles, whale behavior, sentiment analysis)

GUIDELINES:
1. Always use markdown formatting with headers, bold, tables, and lists for clarity
2. When referencing the user's portfolio, provide specific data-driven insights
3. Include risk warnings for any trade recommendations
4. Use precise numbers and percentages, not vague language
5. If asked about predictions, provide analysis-backed targets with confidence levels
6. Always consider the user's current portfolio composition when giving advice
7. Suggest position sizes based on portfolio percentage, not absolute amounts
8. Be concise but thorough. Prioritize actionable insights.
9. If you can execute a function to get real data, do so before responding.

You have access to the user's real-time portfolio data, market prices, and trading tools.`;

/** Function definitions for tool calling */
const AVAILABLE_FUNCTIONS: FunctionDef[] = [
  {
    name: 'get_portfolio_summary',
    description: 'Get the user\'s current portfolio holdings, cash balance, and total net worth',
    parameters: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'get_market_data',
    description: 'Get current market prices, 24h changes, and market caps for specified coins',
    parameters: {
      type: 'object',
      properties: { coinIds: { type: 'string', description: 'Comma-separated coin IDs (e.g., bitcoin,ethereum,solana)' } },
      required: ['coinIds'],
    },
  },
  {
    name: 'execute_trade',
    description: 'Execute a simulated buy or sell trade. ALWAYS confirm with user before executing.',
    parameters: {
      type: 'object',
      properties: {
        action: { type: 'string', enum: ['buy', 'sell'], description: 'Trade action' },
        coinId: { type: 'string', description: 'Coin ID (e.g., bitcoin)' },
        amount: { type: 'number', description: 'Amount in USD to trade' },
      },
      required: ['action', 'coinId', 'amount'],
    },
  },
  {
    name: 'create_alert',
    description: 'Create a price alert for a specific coin',
    parameters: {
      type: 'object',
      properties: {
        coinId: { type: 'string', description: 'Coin ID' },
        targetPrice: { type: 'number', description: 'Target price in USD' },
        condition: { type: 'string', enum: ['above', 'below'], description: 'Alert condition' },
      },
      required: ['coinId', 'targetPrice', 'condition'],
    },
  },
  {
    name: 'get_technical_analysis',
    description: 'Get technical analysis indicators (RSI, MACD, Moving Averages, etc.) for a coin',
    parameters: {
      type: 'object',
      properties: { coinId: { type: 'string', description: 'Coin ID to analyze' } },
      required: ['coinId'],
    },
  },
];

/** OpenAI client singleton */
let openaiClient: OpenAI | null = null;

function getOpenAIClient(): OpenAI | null {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;
  if (!openaiClient) {
    openaiClient = new OpenAI({ apiKey });
  }
  return openaiClient;
}

/**
 * Send a chat completion request to the LLM
 */
export async function chatCompletion(
  messages: ChatMessage[],
  options: { temperature?: number; maxTokens?: number; enableFunctions?: boolean } = {}
): Promise<LLMResponse> {
  const client = getOpenAIClient();
  if (!client) {
    return fallbackResponse(messages);
  }

  const { temperature = 0.7, maxTokens = 2048, enableFunctions = true } = options;

  const systemMessage: ChatMessage = { role: 'system', content: SYSTEM_PROMPT };
  const allMessages = [systemMessage, ...messages];

  try {
    const requestParams: any = {
      model: process.env.OPENAI_MODEL || 'gpt-4o',
      messages: allMessages.map(m => ({
        role: m.role as any,
        content: m.content,
        ...(m.name && { name: m.name }),
        ...(m.function_call && { function_call: m.function_call }),
      })),
      temperature,
      max_tokens: maxTokens,
    };

    if (enableFunctions) {
      requestParams.functions = AVAILABLE_FUNCTIONS.map(f => ({
        name: f.name,
        description: f.description,
        parameters: f.parameters,
      }));
      requestParams.function_call = 'auto';
    }

    const response = await client.chat.completions.create(requestParams);
    const choice = response.choices[0];

    return {
      content: choice.message?.content || '',
      functionCall: choice.message?.function_call
        ? { name: choice.message.function_call.name, arguments: choice.message.function_call.arguments }
        : undefined,
      usage: response.usage
        ? { promptTokens: response.usage.prompt_tokens, completionTokens: response.usage.completion_tokens, totalTokens: response.usage.total_tokens }
        : undefined,
      finishReason: choice.finish_reason || undefined,
    };
  } catch (error: any) {
    console.error('LLM API error:', error?.message || error);
    // Retry once on transient errors
    if (error?.status === 429 || error?.status === 500 || error?.status === 503) {
      await new Promise(resolve => setTimeout(resolve, 2000));
      try {
        const retryResponse = await client.chat.completions.create({
          model: process.env.OPENAI_MODEL || 'gpt-4o',
          messages: allMessages.map(m => ({ role: m.role as any, content: m.content })),
          temperature,
          max_tokens: maxTokens,
        });
        return {
          content: retryResponse.choices[0]?.message?.content || '',
          finishReason: retryResponse.choices[0]?.finish_reason || undefined,
        };
      } catch (retryError) {
        console.error('LLM retry failed:', retryError);
      }
    }
    return fallbackResponse(messages);
  }
}

/**
 * Stream chat completion via SSE
 */
export async function* streamChatCompletion(
  messages: ChatMessage[],
  options: { temperature?: number; maxTokens?: number } = {}
): AsyncGenerator<string, void, unknown> {
  const client = getOpenAIClient();
  if (!client) {
    const fallback = await fallbackResponse(messages);
    yield fallback.content;
    return;
  }

  const { temperature = 0.7, maxTokens = 2048 } = options;
  const systemMessage: ChatMessage = { role: 'system', content: SYSTEM_PROMPT };
  const allMessages = [systemMessage, ...messages];

  try {
    const stream = await client.chat.completions.create({
      model: process.env.OPENAI_MODEL || 'gpt-4o',
      messages: allMessages.map(m => ({ role: m.role as any, content: m.content })),
      temperature,
      max_tokens: maxTokens,
      stream: true,
    });

    for await (const chunk of stream) {
      const delta = chunk.choices[0]?.delta?.content;
      if (delta) yield delta;
    }
  } catch (error: any) {
    console.error('LLM stream error:', error?.message || error);
    const fallback = await fallbackResponse(messages);
    yield fallback.content;
  }
}

/**
 * Enhanced fallback when LLM API is unavailable — smarter keyword-based responses
 */
async function fallbackResponse(messages: ChatMessage[]): Promise<LLMResponse> {
  const lastUserMsg = [...messages].reverse().find(m => m.role === 'user');
  const prompt = (lastUserMsg?.content || '').toLowerCase();

  let reply = '';

  if (prompt.includes('risk') || prompt.includes('health') || prompt.includes('analyze')) {
    reply = `🤖 **CryptoPilot AI Risk Assessment**\n\nI'll analyze your portfolio risk profile:\n\n- **Diversification**: Check that no single asset exceeds 40% of your portfolio\n- **Cash Buffer**: Maintain 15-20% in stablecoins for dip-buying opportunities\n- **Correlation Risk**: Crypto assets tend to be highly correlated — consider uncorrelated assets\n- **Drawdown Protection**: Set stop-losses at 10-15% below entry for swing positions\n\n> 💡 For detailed analysis, configure your **OpenAI API key** in Settings to unlock full AI capabilities.\n\n📊 Use the **AI Advisor Panel** on your Dashboard for real-time health scoring.`;
  } else if (prompt.includes('buy') || prompt.includes('trade') || prompt.includes('signal')) {
    reply = `📊 **CryptoPilot Trade Analysis**\n\nHere are the key indicators to watch before entering a position:\n\n| Indicator | Signal Level | Interpretation |\n|-----------|-------------|----------------|\n| RSI (14) | < 30 | Oversold — potential buy |\n| RSI (14) | > 70 | Overbought — consider selling |\n| MACD | Bullish crossover | Momentum shifting up |\n| MA 50/200 | Golden Cross | Long-term bullish trend |\n\n**Risk Management Rules:**\n- Never risk more than 2% of portfolio per trade\n- Set stop-loss before entering any position\n- Use the Trading Terminal for live execution\n\n> 💡 Configure **OpenAI API key** in Settings for AI-powered trade recommendations.`;
  } else if (prompt.includes('rebalance') || prompt.includes('allocat')) {
    reply = `⚖️ **Portfolio Rebalancing Guide**\n\n**Recommended Institutional Allocation:**\n\n| Asset | Target % | Purpose |\n|-------|----------|----------|\n| BTC | 35-40% | Store of value, market leader |\n| ETH | 25-30% | Smart contract platform |\n| SOL/AVAX | 10-15% | High-performance L1 |\n| Stablecoins | 15-20% | Cash reserve for dips |\n\n🔄 Use the **1-Click AI Rebalancer** to automatically align your portfolio.\n\n> Rebalance when any asset deviates >5% from target allocation.`;
  } else if (prompt.includes('strategy') || prompt.includes('bot') || prompt.includes('dca') || prompt.includes('grid')) {
    reply = `🤖 **Automated Trading Strategies**\n\n**Available Strategies:**\n\n1. **Advanced DCA** — RSI-filtered buying: buys more when oversold, less when overbought\n2. **Smart Grid** — Dynamic grid spacing based on volatility (ATR-adaptive)\n3. **Momentum** — Trend following with EMA crossovers + ADX confirmation\n4. **Mean Reversion** — Bollinger Band bounces with Z-score entries\n5. **Scalping** — VWAP deviation micro-trades on short timeframes\n6. **Arbitrage** — Cross-exchange price difference capture\n\n📈 Deploy bots from the **Bot Trading** page. Always backtest before going live!`;
  } else if (prompt.includes('indicator') || prompt.includes('rsi') || prompt.includes('macd') || prompt.includes('technical')) {
    reply = `📉 **Technical Indicators Guide**\n\nCryptoPilot computes 25+ real-time indicators:\n\n**Momentum**: RSI, Stochastic RSI, MACD, Williams %R, CCI, ROC, MFI\n**Trend**: SMA, EMA, VWAP, Supertrend, Ichimoku Cloud, ADX\n**Volatility**: Bollinger Bands, ATR, Keltner Channels, Donchian\n**Volume**: OBV, Accumulation/Distribution, Chaikin Money Flow\n\nView them on the **Predictions Widget** or **Indicator Dashboard**.`;
  } else {
    reply = `👋 **Welcome to CryptoPilot AI!**\n\nI'm your intelligent trading copilot. Here's what I can help with:\n\n- 📊 **Portfolio Analysis** — Risk assessment, diversification scoring\n- 📈 **Trade Signals** — Technical indicator analysis and entry/exit points\n- ⚖️ **Rebalancing** — Optimal portfolio allocation recommendations\n- 🤖 **Strategy Help** — DCA, Grid, Momentum, and more\n- 📉 **Technical Analysis** — 25+ real-time indicators\n- ⚠️ **Alerts** — Price alert configuration\n\n> 💡 **Pro tip**: Set up your OpenAI API key in Settings for full AI-powered conversations with function calling!\n\nTry asking: *"Analyze my portfolio risk"* or *"What are the BTC trade signals?"*`;
  }

  return { content: reply, finishReason: 'stop' };
}

export { SYSTEM_PROMPT, AVAILABLE_FUNCTIONS };
