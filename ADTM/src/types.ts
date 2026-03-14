export interface MarketState {
  price: number;
  history: number[];
  phase: 'calm' | 'fear' | 'greed' | 'panic';
  traders: {
    buys: number;
    sells: number;
    stopLosses: number[];
    takeProfits: number[];
  };
}

export interface ManipulationEvent {
  type: 'liquidity_sweep' | 'short_squeeze' | 'long_squeeze' | 'flash_crash';
  active: boolean;
}
