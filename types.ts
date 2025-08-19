export interface Trade {
  id: number;
  type: 'buy' | 'sell';
  price: number;
  size: number;
  time: number;
}

export interface SimulationResult {
  pnl: number;
  realizedPnl: number;
  unrealizedPnl: number;
  equity: number;
  totalTrades: number;
  openPositionSize: number;
  openPositionPrice: number;
  history: { price: number; equity: number }[];
  trades: Trade[];
  isLiquidated: boolean;
  error?: string;
}

export interface SimulationSettings {
  pair: string;
  leverage: number;
  initialCapital: number;
}

export interface Strategy extends SimulationSettings {
  id: string;
  name: string;
  code: string;
}

export interface BatchResult {
  strategyId: string;
  strategyName: string;
  result: SimulationResult;
}
