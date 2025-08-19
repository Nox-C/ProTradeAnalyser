import React, { useState } from 'react';
import Editor from 'react-simple-code-editor';
import Prism from 'prismjs';
import 'prismjs/components/prism-clike';
import 'prismjs/components/prism-javascript';

import { SimulationSettings, Strategy } from '../types';

interface ControlPanelProps {
  settings: SimulationSettings;
  setSettings: React.Dispatch<React.SetStateAction<SimulationSettings>>;
  strategyCode: string;
  setStrategyCode: (code: string) => void;
  onRunTest: () => void;
  strategies: Strategy[];
  onSaveStrategy: (name: string) => void;
  onDeleteStrategy: (id: string) => void;
  onLoadStrategy: (id: string) => void;
  onRunBatchTest: () => void;
  isTesting: boolean;
}

export const ControlPanel: React.FC<ControlPanelProps> = ({
  settings,
  setSettings,
  strategyCode,
  setStrategyCode,
  onRunTest,
  strategies,
  onSaveStrategy,
  onDeleteStrategy,
  onLoadStrategy,
  onRunBatchTest,
  isTesting,
}) => {
  const [strategyName, setStrategyName] = useState('');

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setSettings(prev => ({ ...prev, [name]: name === 'pair' ? value : Number(value) }));
  };
  
  const handleSaveClick = () => {
    onSaveStrategy(strategyName);
    setStrategyName('');
  };

  const InputField = ({ label, name, value, type = "number", step = "any" }: { label: string, name: keyof SimulationSettings, value: string | number, type?: string, step?: string }) => (
    <div>
      <label htmlFor={name} className="block text-sm font-medium text-slate-400 mb-1">{label}</label>
      <input
        type={type} id={name} name={name} value={value}
        onChange={handleInputChange} disabled={isTesting}
        step={step}
        className="w-full bg-slate-700 border border-slate-600 rounded-md px-3 py-2 text-sm text-slate-200 focus:ring-2 focus:ring-cyan-500 focus:outline-none disabled:opacity-50"
      />
    </div>
  );

  return (
    <div className="bg-slate-800/50 rounded-lg border border-slate-700 flex flex-col h-full shadow-lg">
      <div className="p-4 border-b border-slate-700">
        <h2 className="text-lg font-semibold text-slate-200">Strategy & Configuration</h2>
      </div>
      
      {/* --- CORE SETTINGS --- */}
      <div className="p-4 space-y-4">
        <InputField label="Asset Pair" name="pair" value={settings.pair} type="text" />
        <InputField label="Initial Capital (USDT)" name="initialCapital" value={settings.initialCapital} />
        <div>
          <label htmlFor="leverage" className="block text-sm font-medium text-slate-400 mb-1">Leverage: <span className="font-bold text-cyan-400">{settings.leverage}x</span></label>
          <input
            type="range" id="leverage" name="leverage" min="1" max="125" value={settings.leverage}
            onChange={handleInputChange} disabled={isTesting}
            className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer disabled:opacity-50"
          />
        </div>
      </div>
      
      {/* --- CODE EDITOR --- */}
      <div className="p-4 border-t border-slate-700 flex-grow flex flex-col" style={{minHeight: '300px'}}>
        <label className="block text-sm font-medium text-slate-400 mb-2">Strategy Code</label>
        <div className="flex-grow font-mono text-sm bg-slate-900 rounded-md overflow-hidden relative border border-slate-700">
          <Editor
            value={strategyCode}
            onValueChange={code => setStrategyCode(code)}
            highlight={code => Prism.highlight(code, Prism.languages.javascript, 'javascript')}
            padding={10}
            style={{
              fontFamily: '"Fira code", "Fira Mono", monospace',
              fontSize: 14,
            }}
            className="h-full w-full absolute top-0 left-0 overflow-auto"
            disabled={isTesting}
          />
        </div>
      </div>
      
      {/* --- ACTIONS & STRATEGY MANAGER --- */}
      <div className="p-4 border-t border-slate-700 space-y-4 mt-auto">
        <button
          onClick={onRunTest}
          disabled={isTesting}
          className="w-full text-white font-bold py-2 px-4 rounded-lg bg-cyan-600 hover:bg-cyan-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-800 focus:ring-cyan-500 transition-colors duration-200 disabled:bg-slate-600 disabled:cursor-not-allowed"
        >
          {isTesting ? 'Running...' : 'Run Single Backtest'}
        </button>
        <h3 className="text-md font-semibold text-slate-300 pt-2 border-t border-slate-700/50">Strategy Manager</h3>
        <div className="flex space-x-2">
            <input 
                type="text" placeholder="New Strategy Name"
                value={strategyName}
                onChange={(e) => setStrategyName(e.target.value)}
                className="flex-grow bg-slate-700 border border-slate-600 rounded-md px-3 py-2 text-sm text-slate-200 focus:ring-2 focus:ring-cyan-500 focus:outline-none"
            />
            <button onClick={handleSaveClick} className="bg-slate-600 hover:bg-slate-500 text-slate-200 font-bold py-2 px-4 rounded-md text-sm transition-colors">Save</button>
        </div>
        <div className="space-y-2 max-h-48 overflow-y-auto pr-2">
            {strategies.map(strat => (
                <div key={strat.id} className="flex items-center justify-between bg-slate-700/50 p-2 rounded-md text-sm">
                    <span className="font-medium text-slate-300">{strat.name}</span>
                    <div className="space-x-2">
                        <button onClick={() => onLoadStrategy(strat.id)} className="text-cyan-400 hover:text-cyan-300 font-semibold">Load</button>
                        <button onClick={() => onDeleteStrategy(strat.id)} className="text-red-400 hover:text-red-300 font-semibold">Del</button>
                    </div>
                </div>
            ))}
        </div>
        <button
          onClick={onRunBatchTest}
          disabled={isTesting || strategies.length === 0}
          className="w-full text-white font-bold py-2 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-800 focus:ring-indigo-500 transition-colors duration-200 disabled:bg-indigo-800 disabled:cursor-not-allowed disabled:text-slate-400"
        >
          {isTesting ? 'Testing...' : `Run Batch Test (${strategies.length})`}
        </button>
      </div>
    </div>
  );
};