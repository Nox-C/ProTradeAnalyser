import React, { useState } from 'react';
import { SimulationResult, BatchResult } from '../types';
import { Loader } from './Loader';

const formatCurrency = (value: number, decimals = 2) => {
  if (isNaN(value)) return 'N/A';
  return value.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
};

const PnlText: React.FC<{ value: number }> = ({ value }) => (
  <span className={isNaN(value) ? 'text-slate-400' : value >= 0 ? 'text-green-400' : 'text-red-400'}>
    {value >= 0 && !isNaN(value) ? '+' : ''}{formatCurrency(value)}
  </span>
);

const Chart: React.FC<{ history: { price: number; equity: number }[] | undefined, title?: string }> = ({ history, title="Price Chart" }) => {
  const width = 500;
  const height = 200;
  const padding = 20;

  if (!history || history.length < 2) return <div className="w-full h-full flex items-center justify-center text-slate-500">Waiting for data...</div>;

  const prices = history.map(h => h.price);
  const maxPrice = Math.max(...prices);
  const minPrice = Math.min(...prices);
  
  const getX = (index: number) => (index / (history.length - 1)) * (width - padding * 2) + padding;
  const getY = (price: number) => height - padding - ((price - minPrice) / (maxPrice - minPrice || 1)) * (height - padding * 2);

  const pricePath = history.map((h, i) => `${i === 0 ? 'M' : 'L'} ${getX(i)} ${getY(h.price)}`).join(' ');

  return (
    <div className="bg-slate-900/70 p-2 rounded-md h-48 md:h-64">
        <h3 className="text-lg font-semibold text-slate-200 mb-2 px-2">{title}</h3>
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto">
        <path d={pricePath} stroke="#38bdf8" fill="none" strokeWidth="2" />
        <text x={padding} y={padding - 5} fill="#a0aec0" fontSize="10">{formatCurrency(maxPrice, 4)}</text>
        <text x={padding} y={height - 5} fill="#a0aec0" fontSize="10">{formatCurrency(minPrice, 4)}</text>
        </svg>
    </div>
  );
};


const LiveDisplay: React.FC<{result: SimulationResult}> = ({result}) => (
    <div className="p-4 md:p-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-3">
             <Chart history={result.history} />
        </div>
        <div className="bg-slate-900/50 p-4 rounded-lg">
            <h4 className="text-sm text-slate-400 mb-1">Total P&L (USDT)</h4>
            <p className="text-2xl font-bold"><PnlText value={result.pnl} /></p>
        </div>
            <div className="bg-slate-900/50 p-4 rounded-lg">
            <h4 className="text-sm text-slate-400 mb-1">Current Equity</h4>
            <p className="text-2xl font-bold text-slate-200">{formatCurrency(result.equity)}</p>
        </div>
        <div className="bg-slate-900/50 p-4 rounded-lg">
            <h4 className="text-sm text-slate-400 mb-1">Total Trades</h4>
            <p className="text-2xl font-bold text-slate-200">{result.totalTrades}</p>
        </div>
        <div className="lg:col-span-3 grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div className="bg-slate-900/50 p-3 rounded"><p className="text-slate-400">Unrealized PNL</p><p><PnlText value={result.unrealizedPnl} /></p></div>
            <div className="bg-slate-900/50 p-3 rounded"><p className="text-slate-400">Realized PNL</p><p><PnlText value={result.realizedPnl} /></p></div>
            <div className="bg-slate-900/50 p-3 rounded"><p className="text-slate-400">Position Size (PI)</p><p className="font-mono">{formatCurrency(result.openPositionSize, 4)}</p></div>
            <div className="bg-slate-900/50 p-3 rounded"><p className="text-slate-400">Avg. Entry Price</p><p className="font-mono">{formatCurrency(result.openPositionPrice, 4)}</p></div>
        </div>
    </div>
);


const BatchResultsDisplay: React.FC<{batchResults: BatchResult[]}> = ({ batchResults }) => {
    const [selectedResult, setSelectedResult] = useState<BatchResult | null>(null);

    const sortedResults = [...batchResults].sort((a, b) => {
        if (a.result.error && !b.result.error) return 1;
        if (!a.result.error && b.result.error) return -1;
        return b.result.equity - a.result.equity;
    });

    return (
        <div className="p-4 md:p-6 space-y-6">
            {selectedResult && (
                <div>
                     <button onClick={() => setSelectedResult(null)} className="mb-4 text-cyan-400 hover:text-cyan-300 text-sm">← Back to Summary</button>
                    <Chart history={selectedResult.result.history} title={`Price Chart for ${selectedResult.strategyName}`} />
                </div>
            )}

            <div className={selectedResult ? 'hidden' : 'block'}>
                <h3 className="text-xl font-semibold text-slate-200 mb-4">Batch Test Results</h3>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left text-slate-400">
                        <thead className="text-xs text-slate-300 uppercase bg-slate-700/50">
                            <tr>
                                <th scope="col" className="px-4 py-3">Strategy Name</th>
                                <th scope="col" className="px-4 py-3 text-right">Final Equity</th>
                                <th scope="col" className="px-4 py-3 text-right">Total P&L</th>
                                <th scope="col" className="px-4 py-3 text-right">Trades</th>
                                <th scope="col" className="px-4 py-3 text-center">Status</th>
                                <th scope="col" className="px-4 py-3 text-center">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {sortedResults.map(res => (
                                <tr key={res.strategyId} className="border-b border-slate-700 hover:bg-slate-800/50">
                                    <td className="px-4 py-3 font-medium text-slate-200 whitespace-nowrap">{res.strategyName}</td>
                                    <td className="px-4 py-3 text-right font-bold text-slate-200">{res.result.error ? '---' : formatCurrency(res.result.equity)}</td>
                                    <td className="px-4 py-3 text-right">{res.result.error ? '---' : <PnlText value={res.result.pnl} />}</td>
                                    <td className="px-4 py-3 text-right">{res.result.error ? '---' : res.result.totalTrades}</td>
                                    <td className="px-4 py-3 text-center">
                                        {res.result.error 
                                            ? <span className="text-yellow-400 font-semibold">Error</span>
                                            : res.result.isLiquidated 
                                            ? <span className="text-red-400 font-semibold">Liquidated</span> 
                                            : <span className="text-green-400">Completed</span>}
                                    </td>
                                    <td className="px-4 py-3 text-center">
                                        {res.result.error 
                                            ? <span className="text-slate-500">N/A</span>
                                            : <button onClick={() => setSelectedResult(res)} className="text-cyan-400 hover:underline">View Chart</button>}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    )
}

export const DisplayPanel: React.FC<{ 
    result: SimulationResult | null, 
    batchResults: BatchResult[], 
    isBatchTesting: boolean,
    error: string | null 
}> = ({ result, batchResults, isBatchTesting, error }) => {
  const renderContent = () => {
    if (isBatchTesting) {
        return <div className="flex flex-col items-center justify-center h-full text-slate-400"><Loader /> <p className="mt-4">Running backtests...</p></div>;
    }
    
    if (error) {
        return (
            <div className="flex flex-col items-center justify-center h-full text-yellow-400 p-8 text-center">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
                <h3 className="text-2xl font-bold mb-2 text-yellow-300">Strategy Error</h3>
                <p className="bg-yellow-900/50 p-3 rounded-md font-mono text-left text-sm whitespace-pre-wrap">{error}</p>
            </div>
        );
    }

    if (batchResults.length > 0) {
        return <BatchResultsDisplay batchResults={batchResults} />;
    }

    if (result && result.isLiquidated) {
        return (
            <div className="flex flex-col items-center justify-center h-full text-red-400 p-8 text-center">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                <h3 className="text-2xl font-bold mb-2 text-red-300">LIQUIDATED</h3>
                <p className="bg-red-900/50 p-3 rounded-md">Your position could not be maintained and has been liquidated.</p>
            </div>
        );
    }
    
    if (result) {
        return <LiveDisplay result={result} />;
    }

    return (
        <div className="flex flex-col items-center justify-center h-full text-slate-500 text-center p-8">
            <h3 className="text-xl font-semibold text-slate-300">Simulation Dashboard</h3>
            <p>Write your strategy, then run a backtest to see the results.</p>
        </div>
    );
  };

  return (
    <div className="bg-slate-800/50 rounded-lg border border-slate-700 flex flex-col h-full shadow-lg">
      <div className="p-4 border-b border-slate-700 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-slate-200">Simulation Dashboard</h2>
      </div>
      <div className="flex-grow overflow-y-auto" style={{ minHeight: '400px' }}>
        {renderContent()}
      </div>
    </div>
  );
};
