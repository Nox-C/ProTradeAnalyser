import { Strategy, SimulationResult, Trade } from '../types';

// --- Price Data Generation ---
export function generatePriceData(
  numTicks: number, 
  initialPrice: number, 
  volatility: number = 0.015
): number[] {
  const prices: number[] = [initialPrice];
  let currentPrice = initialPrice;
  for (let i = 1; i < numTicks; i++) {
    const drift = -0.0005 * (currentPrice - initialPrice) / initialPrice; // Mean reversion
    const diffusion = volatility * (Math.random() - 0.5);
    currentPrice += currentPrice * (drift + diffusion);
    currentPrice = Math.max(0.0001, currentPrice);
    prices.push(currentPrice);
  }
  return prices;
}

// --- Core Backtesting Engine ---
export function runBacktest(strategyConfig: Strategy, priceData: number[]): SimulationResult {
  const { initialCapital, leverage, code } = strategyConfig;
  const initialPrice = priceData[0];
  const emptyResult = {
      pnl: 0, realizedPnl: 0, unrealizedPnl: 0, equity: initialCapital,
      totalTrades: 0, openPositionSize: 0, openPositionPrice: 0,
      history: [{ price: initialPrice, equity: initialCapital }],
      trades: [], isLiquidated: false,
  };

  // --- Safely instantiate user strategy ---
  let strategyInstance;
  try {
    const StrategyClass = new Function('return ' + code)();
    if (typeof StrategyClass !== 'function' || !StrategyClass.prototype.onPriceUpdate) {
        throw new Error("Code must define a class 'Strategy' with an 'onPriceUpdate' method.");
    }
    strategyInstance = new StrategyClass({ initialPrice, settings: { initialCapital, leverage } });
  } catch (e: any) {
    return { ...emptyResult, error: `Strategy Initialization Error: ${e.message}` };
  }

  // --- State initialization ---
  const trades: Trade[] = [];
  const history: { price: number; equity: number }[] = [];
  let realizedPnl = 0;
  let tradeId = 0;
  
  let portfolio = {
    cash: initialCapital,
    positionSize: 0,
    positionValue: 0,
    avgEntryPrice: 0,
  };

  // --- Main Simulation Loop ---
  for (const [index, price] of priceData.entries()) {
    // 1. Calculate Unrealized PNL & Equity
    const unrealizedPnl = (price * portfolio.positionSize) - portfolio.positionValue;
    const equity = initialCapital + realizedPnl + unrealizedPnl;
    
    history.push({ price, equity });

    // 2. Liquidation Check
    if (equity <= 0) {
      return {
        pnl: realizedPnl + unrealizedPnl,
        realizedPnl, unrealizedPnl, equity: 0,
        totalTrades: trades.length, openPositionSize: portfolio.positionSize,
        openPositionPrice: portfolio.avgEntryPrice, history, trades, isLiquidated: true,
      };
    }

    // 3. Get actions from user's strategy
    let actions;
    try {
        actions = strategyInstance.onPriceUpdate({ price, portfolio: { ...portfolio } }); // Pass a copy
    } catch(e: any) {
        return { ...emptyResult, equity, history, trades, error: `Runtime Error at tick ${index}: ${e.message}` };
    }

    // 4. Execute trades if actions are returned
    if (actions && Array.isArray(actions)) {
      for (const order of actions) {
        if (!order || !order.action || !order.amount || order.amount <= 0) continue;

        const tradeValue = order.amount * price;
        tradeId++;
        
        if (order.action === 'BUY') {
          if (portfolio.positionSize < 0) {
            realizedPnl += (portfolio.avgEntryPrice - price) * Math.min(order.amount, Math.abs(portfolio.positionSize));
          }
          portfolio.positionValue += tradeValue;
          portfolio.positionSize += order.amount;
          trades.push({ id: tradeId, type: 'buy', price, size: order.amount, time: index });
        } else if (order.action === 'SELL') {
          if (portfolio.positionSize > 0) {
            realizedPnl += (price - portfolio.avgEntryPrice) * Math.min(order.amount, portfolio.positionSize);
          }
          portfolio.positionValue -= tradeValue;
          portfolio.positionSize -= order.amount;
          trades.push({ id: tradeId, type: 'sell', price, size: order.amount, time: index });
        }

        portfolio.avgEntryPrice = portfolio.positionSize !== 0 ? Math.abs(portfolio.positionValue / portfolio.positionSize) : 0;
      }
    }
  }

  // --- Final Result ---
  const finalUnrealizedPnl = (priceData[priceData.length - 1] * portfolio.positionSize) - portfolio.positionValue;
  const finalEquity = initialCapital + realizedPnl + finalUnrealizedPnl;

  return {
    pnl: realizedPnl + finalUnrealizedPnl,
    realizedPnl,
    unrealizedPnl: finalUnrealizedPnl,
    equity: finalEquity,
    totalTrades: trades.length,
    openPositionSize: portfolio.positionSize,
    openPositionPrice: portfolio.avgEntryPrice,
    history,
    trades,
    isLiquidated: false,
  };
}
