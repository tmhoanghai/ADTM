export type TradeDirection = 'BUY' | 'SELL';

export interface Trade {
  id: string;
  direction: TradeDirection;
  entryPrice: number;
  entryTime: number;
  size: number;
  stopLoss: number | null;
  takeProfit: number | null;
  pnl: number;
}

export type MarketPhase = 'calm' | 'fear' | 'greed' | 'panic';

export type ManipulationType = 
  | 'none'
  | 'stop_loss_hunt'
  | 'bull_trap'
  | 'bear_trap'
  | 'fake_trend'
  | 'liquidity_sweep'
  | 'short_squeeze'
  | 'long_squeeze'
  | 'flash_crash'
  | 'smart_reversal';

export interface MarketTick {
  timestamp: number;
  price: number;
  open: number;
  high: number;
  low: number;
  close: number;
  phase: MarketPhase;
  activeManipulation: ManipulationType;
}

export interface MarketState {
  currentPrice: number;
  history: MarketTick[];
  phase: MarketPhase;
  activeManipulation: ManipulationType;
  manipulationTicksLeft: number;
  trendDirection: number; // -1 to 1
}
