import React, { useState, useCallback, useRef, useEffect } from 'react';
import { Header } from './components/Header';
import { ControlPanel } from './components/CodeEditor';
import { DisplayPanel } from './components/FeedbackDisplay';
import { Disclaimer } from './components/Disclaimer';
import { runBacktest, generatePriceData } from './services/geminiService';
import { DEFAULT_SIM_SETTINGS, DEFAULT_STRATEGY_CODE } from './constants';
import { SimulationSettings, SimulationResult, Strategy, BatchResult } from './types';
import { v4 as uuidv4 } from 'uuid';

const App: React.FC = () => {
  const [settings, setSettings] = useState<SimulationSettings>(DEFAULT_SIM_SETTINGS);
  const [strategyCode, setStrategyCode] = useState<string>(DEFAULT_STRATEGY_CODE);
  const [strategies, setStrategies] = useState<Strategy[]>([]);
  const [isBatchTesting, setIsBatchTesting] = useState<boolean>(false);
  const [result, setResult] = useState<SimulationResult | null>(null);
  const [batchResults, setBatchResults] = useState<BatchResult[]>([]);
  const [simulationError, setSimulationError] = useState<string | null>(null);
  
  // Load strategies from localStorage on mount
  useEffect(() => {
    try {
      const savedStrategies = localStorage.getItem('cryptoGridStrategies');
      if (savedStrategies) {
        setStrategies(JSON.parse(savedStrategies));
      }
    } catch (error) {
      console.error("Failed to load strategies from localStorage", error);
    }
  }, []);

  // Save strategies to localStorage whenever they change
  useEffect(() => {
    try {
      localStorage.setItem('cryptoGridStrategies', JSON.stringify(strategies));
    } catch (error) {
      console.error("Failed to save strategies to localStorage", error);
    }
  }, [strategies]);

  const handleRunBatchTest = async () => {
    if (strategies.length === 0) {
      alert("Please save at least one strategy to run a batch test.");
      return;
    }
    setIsBatchTesting(true);
    setResult(null);
    setBatchResults([]);
    setSimulationError(null);
    
    // Generate one consistent price series for all tests
    const priceData = generatePriceData(2000, 4.0); // Start price around 4.0 for PI/USDT
    
    const results: BatchResult[] = [];
    for (const strategy of strategies) {
      const finalResult = runBacktest(strategy, priceData);
      results.push({
        strategyId: strategy.id,
        strategyName: strategy.name,
        result: finalResult,
      });
    }
    
    setBatchResults(results);
    setIsBatchTesting(false);
  };
  
  const handleRunSingleTest = () => {
    setIsBatchTesting(true); // Visually indicates a test is running
    setBatchResults([]);
    setResult(null);
    setSimulationError(null);

    const priceData = generatePriceData(2000, 4.0);
    const currentStrategy: Strategy = {
      id: 'current',
      name: 'Current Code',
      ...settings,
      code: strategyCode,
    };
    const testResult = runBacktest(currentStrategy, priceData);
    
    if (testResult.error) {
      setSimulationError(testResult.error);
    } else {
      setResult(testResult);
    }

    setIsBatchTesting(false);
  };


  const handleSaveStrategy = (name: string) => {
    if (!name.trim()) {
      alert("Please provide a name for the strategy.");
      return;
    }
    const newStrategy: Strategy = { id: uuidv4(), name, ...settings, code: strategyCode };
    setStrategies(prev => [...prev, newStrategy]);
  };

  const handleDeleteStrategy = (id: string) => {
    setStrategies(prev => prev.filter(s => s.id !== id));
  };

  const handleLoadStrategy = (id: string) => {
    const strategyToLoad = strategies.find(s => s.id === id);
    if (strategyToLoad) {
      const { name, id, code, ...simSettings } = strategyToLoad;
      setSettings(simSettings);
      setStrategyCode(code);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-200 flex flex-col">
      <Header />
      <Disclaimer />
      <main className="flex-grow container mx-auto p-4 md:p-6 lg:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 lg:gap-6 xl:gap-8 h-full">
          <div className="lg:col-span-1 flex flex-col h-full mb-6 lg:mb-0">
            <ControlPanel
              settings={settings}
              setSettings={setSettings}
              strategyCode={strategyCode}
              setStrategyCode={setStrategyCode}
              onRunTest={handleRunSingleTest}
              strategies={strategies}
              onSaveStrategy={handleSaveStrategy}
              onDeleteStrategy={handleDeleteStrategy}
              onLoadStrategy={handleLoadStrategy}
              onRunBatchTest={handleRunBatchTest}
              isTesting={isBatchTesting}
            />
          </div>
          <div className="lg:col-span-2 flex flex-col h-full">
            <DisplayPanel 
                result={result} 
                batchResults={batchResults} 
                isBatchTesting={isBatchTesting}
                error={simulationError}
            />
          </div>
        </div>
      </main>
      <footer className="text-center p-4 text-slate-500 text-sm">
        <p>This is a simulation. Not financial advice.</p>
      </footer>
    </div>
  );
};

export default App;