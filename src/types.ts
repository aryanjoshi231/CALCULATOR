export interface HistoryItem {
  id: string;
  expression: string;
  result: string;
  timestamp: string;
}

export type CalcOperator = '+' | '-' | '×' | '÷' | null;

export interface CalculatorState {
  displayValue: string;
  previousValue: string | null;
  operator: CalcOperator;
  waitingForOperand: boolean;
  memory: number;
}
