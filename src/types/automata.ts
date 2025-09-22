// Tipos para el sistema de autómatas

export interface TransitionTable {
  [state: string]: {
    [symbol: string]: string;
  };
}

export interface Node {
  id: string;
  label: string;
  isInitial: boolean;
  isAccepting: boolean;
  x?: number;
  y?: number;
}

export interface Edge {
  from: string;
  to: string;
  label: string;
}

export interface AutomataData {
  nodes: Node[];
  edges: Edge[];
  metadata: {
    totalStates: number;
    totalTransitions: number;
    alphabet: string[];
    regularExpression?: string;
  };
}

export interface SimulationStep {
  step: number;
  symbol: string | null;
  fromState: string | null;
  toState: string | null;
  remainingInput: string;
  description: string;
  error?: boolean;
  final?: boolean;
  accepted?: boolean;
}

export interface SimulationResult {
  accepted: boolean;
  steps: SimulationStep[];
  finalState: string;
  reason: string;
}

export interface AutomataRequest {
  transitionTable: TransitionTable;
  initialState: string;
  acceptingStates: string[];
}

export interface SimulationRequest extends AutomataRequest {
  word: string;
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  errors?: string[];
  message?: string;
}

export interface RegularExpressionResponse {
  success: boolean;
  regularExpression: string;
  explanation: {
    message: string;
    symbols: {
      [key: string]: string;
    };
  };
}

export interface SimulationApiResponse {
  success: boolean;
  word: string;
  wordDisplay: string;
  accepted: boolean;
  finalState: string;
  reason: string;
  steps: SimulationStep[];
  totalSteps: number;
  metadata: {
    message: string;
    alphabet: string[];
    states: string[];
    acceptingStates: string[];
  };
}

export interface ExampleAutomaton {
  name: string;
  transitionTable: TransitionTable;
  initialState: string;
  acceptingStates: string[];
}
