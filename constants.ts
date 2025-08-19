import { SimulationSettings } from './types';

export const DEFAULT_SIM_SETTINGS: SimulationSettings = {
  pair: 'PI/USDT',
  leverage: 125,
  initialCapital: 1000,
};

export const DEFAULT_STRATEGY_CODE = `
/**
 * Strategy must be a class named 'Strategy'.
 * It must have a constructor and an onPriceUpdate method.
 * The engine will instantiate it and call onPriceUpdate for each price tick.
 */
class Strategy {
  // --- User-definable properties ---
  // These can be configured within the constructor.
  upperBound;
  lowerBound;
  gridLevels;
  
  // --- Internal state ---
  // The engine does not interact with these.
  gridStep;
  grids; // Array to hold our grid levels
  amountPerGrid;

  /**
   * The constructor is called once when the simulation starts.
   * @param {object} context - Contains initial state and settings.
   * @param {number} context.initialPrice - The starting price of the asset.
   * @param {object} context.settings - The core settings from the UI (initialCapital, leverage).
   */
  constructor(context) {
    // --- Strategy Parameters ---
    this.upperBound = 4.5;
    this.lowerBound = 3.5;
    this.gridLevels = 20;
    
    const { initialPrice, settings } = context;
    
    // --- Initialization Logic ---
    this.gridStep = (this.upperBound - this.lowerBound) / (this.gridLevels - 1);
    this.grids = Array.from({ length: this.gridLevels }, (_, i) => {
      const gridPrice = this.lowerBound + i * this.gridStep;
      return {
        price: gridPrice,
        type: gridPrice < initialPrice ? 'buy' : 'sell',
        triggered: false,
      };
    });
    
    // Calculate the size of each grid trade
    const capitalForGrid = settings.initialCapital * settings.leverage;
    this.amountPerGrid = (capitalForGrid / this.gridLevels) / initialPrice;
  }

  /**
   * Called on every price tick.
   * @param {object} state - The current state of the simulation.
   * @param {number} state.price - The current asset price.
   * @param {object} state.portfolio - Your current portfolio state.
   * @returns {Array<object>|null} - An array of actions to take, or null/undefined for no action.
   */
  onPriceUpdate(state) {
    const { price } = state;
    const actions = [];

    for (const grid of this.grids) {
      // Check for buy triggers
      if (grid.type === 'buy' && !grid.triggered && price <= grid.price) {
        grid.triggered = true;
        // Find a corresponding sell grid above to reset, enabling re-buying
        const sellGridToReset = this.grids.find(g => g.type === 'sell' && g.triggered && g.price > grid.price);
        if (sellGridToReset) sellGridToReset.triggered = false;
        
        actions.push({ action: 'BUY', amount: this.amountPerGrid });
      } 
      // Check for sell triggers
      else if (grid.type === 'sell' && !grid.triggered && price >= grid.price) {
        grid.triggered = true;
        // Find a corresponding buy grid below to reset, enabling re-selling
        const buyGridToReset = this.grids.find(g => g.type === 'buy' && g.triggered && g.price < grid.price);
        if (buyGridToReset) buyGridToReset.triggered = false;

        actions.push({ action: 'SELL', amount: this.amountPerGrid });
      }
    }
    
    return actions.length > 0 ? actions : null;
  }
}
`;
