import React from 'react';

export const Disclaimer: React.FC = () => {
  return (
    <div className="bg-yellow-900/50 border-t border-b border-yellow-700 text-yellow-200 text-center p-2 text-xs md:text-sm">
      <div className="container mx-auto">
        <strong className="font-bold">RISK WARNING:</strong> This is a simulator for educational purposes only. Live trading, especially with high leverage, involves substantial risk and can result in the complete loss of your capital. Do not use this as financial advice.
      </div>
    </div>
  );
};
