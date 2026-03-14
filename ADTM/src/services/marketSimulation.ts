import { MarketState, ManipulationEvent } from '../types';

export class MarketSimulator {
  private state: MarketState;
  private event: ManipulationEvent | null = null;

  constructor() {
    this.state = {
      price: 100,
      history: [100],
      phase: 'calm',
      traders: {
        buys: 0,
        sells: 0,
        stopLosses: [],
        takeProfits: [],
      }
    };
  }

  update(): MarketState {
    // 1. Update Psychology Waves
    this.updatePhase();

    // 2. Smart Money Engine Logic
    this.applySmartMoneyLogic();

    // 3. Apply Manipulation Events
    this.applyManipulationEvents();

    // 4. Update Price
    this.calculateNewPrice();

    return this.state;
  }

  private updatePhase() {
    const rand = Math.random();
    if (rand < 0.1) this.state.phase = 'calm';
    else if (rand < 0.4) this.state.phase = 'fear';
    else if (rand < 0.7) this.state.phase = 'greed';
    else this.state.phase = 'panic';
  }

  private applySmartMoneyLogic() {
    // Stop Loss Hunt
    if (this.shouldTriggerStopHunt()) {
      this.triggerStopHunt();
    }
    
    // Bull/Bear Traps
    if (Math.random() < 0.15) {
      this.triggerTrap();
    }
  }

  private shouldTriggerStopHunt(): boolean {
    // Logic to check if many stop losses are clustered
    return this.state.traders.stopLosses.length > 5 && Math.random() < 0.3;
  }

  private triggerStopHunt() {
    // Quick spike to trigger stops
    const direction = Math.random() > 0.5 ? 1 : -1;
    this.state.price += direction * 5;
    // Then reverse
    this.state.price -= direction * 2;
  }

  private triggerTrap() {
    // Fake breakout
    const direction = Math.random() > 0.5 ? 1 : -1;
    this.state.price += direction * 3;
    // Then reverse strongly
    this.state.price -= direction * 6;
  }

  private applyManipulationEvents() {
    if (Math.random() < 0.05) {
      // Trigger a random event
      console.log('Manipulation Event Triggered!');
    }
  }

  private calculateNewPrice() {
    let volatility = 1;
    if (this.state.phase === 'fear') volatility = 2;
    if (this.state.phase === 'panic') volatility = 4;

    const change = (Math.random() - 0.5) * volatility;
    this.state.price += change;
    this.state.history.push(this.state.price);
    if (this.state.history.length > 100) this.state.history.shift();
  }

  getState(): MarketState {
    return this.state;
  }
}
