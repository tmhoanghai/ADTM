import React, { useState, useEffect, useRef } from 'react';
import { MarketEngine } from '../engine/MarketEngine';
import { Trade, MarketTick, MarketState } from '../engine/types';
import { TrendingUp, TrendingDown, Activity, DollarSign } from 'lucide-react';
import LightweightChart from './LightweightChart';

export default function TradingTerminal() {
  const [engine] = useState(() => new MarketEngine(0.2));
  const [marketState, setMarketState] = useState<MarketState>(engine.getState());
  const [trades, setTrades] = useState<Trade[]>([]);
  const [balance, setBalance] = useState<number>(20);
  const [userName, setUserName] = useState<string>('');
  const [isLoaded, setIsLoaded] = useState(false);
  
  // Order Form State
  const [size, setSize] = useState<number>(10);
  const [sl, setSl] = useState<string>('');
  const [tp, setTp] = useState<string>('');

  useEffect(() => {
    const saved = localStorage.getItem('adusd_trading_save');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.userName) setUserName(parsed.userName);
        if (parsed.balance !== undefined) setBalance(parsed.balance);
        if (parsed.trades) {
          setTrades(parsed.trades);
          engine.updateTrades(parsed.trades);
        }
        if (parsed.engineState) {
          engine.importState(parsed.engineState);
          setMarketState(engine.getState());
        }
      } catch (e) {
        console.error("Failed to load save", e);
      }
    }
    setIsLoaded(true);
  }, [engine]);

  useEffect(() => {
    if (!isLoaded) return;
    localStorage.setItem('adusd_trading_save', JSON.stringify({
      userName,
      balance,
      trades,
      engineState: engine.exportState()
    }));
  }, [isLoaded, userName, balance, trades, engine, marketState]);

  useEffect(() => {
    if (!isLoaded) return;
    const interval = setInterval(() => {
      // Update trades PnL and check SL/TP
      setTrades(currentTrades => {
        let updatedTrades = currentTrades.map(trade => {
          const currentPrice = engine.getState().currentPrice;
          const pnl = trade.direction === 'BUY' 
            ? ((currentPrice - trade.entryPrice) / trade.entryPrice) * trade.size 
            : ((trade.entryPrice - currentPrice) / trade.entryPrice) * trade.size;
            
          return { ...trade, pnl };
        });

        // Check SL/TP
        const currentPrice = engine.getState().currentPrice;
        let closedPnL = 0;
        
        updatedTrades = updatedTrades.filter(trade => {
          let shouldClose = false;
          if (trade.stopLoss !== null) {
            if (trade.direction === 'BUY' && currentPrice <= trade.stopLoss) shouldClose = true; // Hit SL
            if (trade.direction === 'SELL' && currentPrice >= trade.stopLoss) shouldClose = true; // Hit SL
          }
          if (trade.takeProfit !== null) {
            if (trade.direction === 'BUY' && currentPrice >= trade.takeProfit) shouldClose = true; // Hit TP
            if (trade.direction === 'SELL' && currentPrice <= trade.takeProfit) shouldClose = true; // Hit TP
          }
          
          if (shouldClose) {
            closedPnL += trade.size + trade.pnl;
            return false;
          }
          return true;
        });

        if (closedPnL !== 0) {
          setBalance(b => b + closedPnL);
        }

        engine.updateTrades(updatedTrades);
        return updatedTrades;
      });

      engine.tick();
      setMarketState({ ...engine.getState() });
    }, 1000);

    return () => clearInterval(interval);
  }, [engine, isLoaded]);

  const handleTrade = (direction: 'BUY' | 'SELL') => {
    if (size <= 0 || size > balance) return;
    
    const currentPrice = marketState.currentPrice;
    const newTrade: Trade = {
      id: Math.random().toString(36).substring(7),
      direction,
      entryPrice: currentPrice,
      entryTime: marketState.history[marketState.history.length - 1].timestamp,
      size,
      stopLoss: sl ? parseFloat(sl) : null,
      takeProfit: tp ? parseFloat(tp) : null,
      pnl: 0,
    };
    
    setBalance(b => b - size);
    setTrades([...trades, newTrade]);
    engine.updateTrades([...trades, newTrade]);
    
    // Reset inputs
    setSl('');
    setTp('');
  };

  const closeTrade = (id: string) => {
    const tradeToClose = trades.find(t => t.id === id);
    if (tradeToClose) {
      setBalance(b => b + tradeToClose.size + tradeToClose.pnl);
    }
    const updatedTrades = trades.filter(t => t.id !== id);
    setTrades(updatedTrades);
    engine.updateTrades(updatedTrades);
  };

  const formatPrice = (price: number) => price.toFixed(4);

  const chartData = marketState.history.map(tick => ({
    time: new Date(tick.timestamp).toLocaleTimeString(),
    wick: [tick.low, tick.high],
    ...tick
  }));

  const totalPnL = trades.reduce((sum, t) => sum + t.pnl, 0);

  if (!isLoaded) {
    return <div className="min-h-screen bg-slate-950 flex items-center justify-center text-white">Loading...</div>;
  }

  if (!userName) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4 font-sans">
        <div className="bg-slate-900 p-8 rounded-xl border border-slate-800 max-w-md w-full">
          <div className="flex items-center justify-center gap-3 mb-6">
            <div className="flex items-center justify-center w-12 h-12 bg-indigo-600 rounded-lg font-bold text-white shadow-lg shadow-indigo-500/20 text-xl">
              TM
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">ADUSD</h1>
              <p className="text-sm text-slate-400">TheMaster</p>
            </div>
          </div>
          <p className="text-slate-400 mb-6 text-center">Please enter your name to continue.</p>
          <input 
            type="text" 
            id="nameInput"
            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-indigo-500 mb-4"
            placeholder="Your Name"
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                setUserName(e.currentTarget.value);
              }
            }}
          />
          <button 
            onClick={() => {
              const input = document.getElementById('nameInput') as HTMLInputElement;
              if (input.value) setUserName(input.value);
            }}
            className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-3 rounded-lg transition-colors"
          >
            Start Trading
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 p-4 font-sans">
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-4">
        
        {/* Header / Market Info */}
        <div className="col-span-1 lg:col-span-3 flex flex-wrap items-center justify-between bg-slate-900 p-4 rounded-xl border border-slate-800">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-8 h-8 bg-indigo-600 rounded font-bold text-white shadow-lg shadow-indigo-500/20">
              TM
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">ADUSD</h1>
              <p className="text-sm text-slate-400">TheMaster</p>
            </div>
          </div>
          
          <div className="flex gap-6">
            <div className="text-right">
              <p className="text-sm text-slate-400">Balance</p>
              <div className="flex items-center gap-2">
                <p className={`text-2xl font-mono font-bold ${balance + totalPnL < 0 ? 'text-rose-500' : 'text-white'}`}>
                  ${formatPrice(balance)}
                </p>
                {balance + trades.reduce((sum, t) => sum + t.size + t.pnl, 0) < 5 && (
                  <button 
                    onClick={() => {
                      setBalance(20);
                      setTrades([]);
                      engine.updateTrades([]);
                    }}
                    className="text-xs bg-indigo-600 hover:bg-indigo-500 text-white px-2 py-1 rounded"
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>
            <div className="text-right">
              <p className="text-sm text-slate-400">Current Price</p>
              <p className={`text-2xl font-mono font-bold ${marketState.history.length > 1 && marketState.currentPrice >= marketState.history[marketState.history.length - 2].close ? 'text-emerald-400' : 'text-rose-400'}`}>
                ${formatPrice(marketState.currentPrice)}
              </p>
            </div>
            <div className="text-right">
              <p className="text-sm text-slate-400">Trader</p>
              <p className="text-lg font-semibold text-indigo-400">
                {userName}
              </p>
            </div>
          </div>
        </div>

        {/* Chart Area */}
        <div className="col-span-1 lg:col-span-2 bg-slate-900 p-4 rounded-xl border border-slate-800 h-[500px]">
          <LightweightChart data={marketState.history} trades={trades} />
        </div>

        {/* Order Panel */}
        <div className="col-span-1 bg-slate-900 p-4 rounded-xl border border-slate-800 flex flex-col gap-4">
          <h2 className="text-lg font-semibold text-white border-b border-slate-800 pb-2">Place Order</h2>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm text-slate-400 mb-1">Investment ($)</label>
              <input 
                type="number" 
                value={size} 
                onChange={e => setSize(Number(e.target.value))}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
                min="0.1"
                step="0.1"
              />
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm text-slate-400 mb-1">Stop Loss</label>
                <input 
                  type="number" 
                  value={sl} 
                  onChange={e => setSl(e.target.value)}
                  placeholder="Optional"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-rose-500"
                />
              </div>
              <div>
                <label className="block text-sm text-slate-400 mb-1">Take Profit</label>
                <input 
                  type="number" 
                  value={tp} 
                  onChange={e => setTp(e.target.value)}
                  placeholder="Optional"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <button 
                onClick={() => handleTrade('BUY')}
                disabled={size <= 0 || size > balance}
                className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold py-3 rounded-lg flex items-center justify-center gap-2 transition-colors"
              >
                <TrendingUp className="w-5 h-5" /> BUY
              </button>
              <button 
                onClick={() => handleTrade('SELL')}
                disabled={size <= 0 || size > balance}
                className="bg-rose-600 hover:bg-rose-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold py-3 rounded-lg flex items-center justify-center gap-2 transition-colors"
              >
                <TrendingDown className="w-5 h-5" /> SELL
              </button>
            </div>
          </div>
        </div>

        {/* Positions Panel */}
        <div className="col-span-1 lg:col-span-3 bg-slate-900 p-4 rounded-xl border border-slate-800">
          <div className="flex justify-between items-center border-b border-slate-800 pb-3 mb-3">
            <h2 className="text-lg font-semibold text-white">Active Positions</h2>
            <div className="text-sm">
              <span className="text-slate-400 mr-2">Total PnL:</span>
              <span className={`font-mono font-bold ${totalPnL >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                ${totalPnL.toFixed(2)}
              </span>
            </div>
          </div>
          
          {trades.length === 0 ? (
            <div className="text-center py-8 text-slate-500">
              No active positions. Place a trade to start.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="text-slate-400 border-b border-slate-800">
                    <th className="pb-2 font-medium">Type</th>
                    <th className="pb-2 font-medium">Investment</th>
                    <th className="pb-2 font-medium">Entry</th>
                    <th className="pb-2 font-medium">Current</th>
                    <th className="pb-2 font-medium">SL</th>
                    <th className="pb-2 font-medium">TP</th>
                    <th className="pb-2 font-medium text-right">PnL</th>
                    <th className="pb-2 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {trades.map(trade => (
                    <tr key={trade.id} className="border-b border-slate-800/50 hover:bg-slate-800/30">
                      <td className="py-3">
                        <span className={`px-2 py-1 rounded text-xs font-bold ${trade.direction === 'BUY' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'}`}>
                          {trade.direction}
                        </span>
                      </td>
                      <td className="py-3 text-slate-300">${trade.size.toFixed(2)}</td>
                      <td className="py-3 font-mono text-slate-300">${formatPrice(trade.entryPrice)}</td>
                      <td className="py-3 font-mono text-slate-300">${formatPrice(marketState.currentPrice)}</td>
                      <td className="py-3 font-mono text-slate-400">{trade.stopLoss ? `$${formatPrice(trade.stopLoss)}` : '-'}</td>
                      <td className="py-3 font-mono text-slate-400">{trade.takeProfit ? `$${formatPrice(trade.takeProfit)}` : '-'}</td>
                      <td className={`py-3 font-mono font-bold text-right ${trade.pnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        ${trade.pnl.toFixed(2)}
                      </td>
                      <td className="py-3 text-right">
                        <button 
                          onClick={() => closeTrade(trade.id)}
                          className="text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 py-1 rounded transition-colors"
                        >
                          Close
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
