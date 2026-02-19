import React, { createContext, useContext, useState } from 'react';

interface FinanceContextType {
  currentMonth: Date;
  setCurrentMonth: (date: Date) => void;
}

const FinanceContext = createContext<FinanceContextType | null>(null);

export const useFinance = () => {
  const ctx = useContext(FinanceContext);
  if (!ctx) throw new Error('useFinance must be used within FinanceProvider');
  return ctx;
};

export const FinanceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentMonth, setCurrentMonth] = useState(new Date());

  return (
    <FinanceContext.Provider value={{ currentMonth, setCurrentMonth }}>
      {children}
    </FinanceContext.Provider>
  );
};
