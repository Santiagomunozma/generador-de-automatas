// Tipos específicos para el frontend

import * as d3 from "d3";
import {
  AutomataData,
  SimulationApiResponse,
  ExampleAutomaton,
  ApiResponse,
} from "./automata";

// Tipos para D3.js
export interface D3Node extends d3.SimulationNodeDatum {
  id: string;
  label: string;
  isInitial: boolean;
  isAccepting: boolean;
  x?: number;
  y?: number;
  fx?: number | null;
  fy?: number | null;
}

export interface D3Edge extends d3.SimulationLinkDatum<D3Node> {
  source: string | D3Node;
  target: string | D3Node;
  label: string;
}

// Tipos para elementos DOM
export interface HTMLElementWithDataset extends HTMLElement {
  dataset: {
    regex?: string;
    [key: string]: string | undefined;
  };
}

// Tipos para configuración de visualización
export interface VisualizationConfig {
  width: number;
  height: number;
  nodeRadius: number;
  linkDistance: number;
  chargeStrength: number;
  collisionRadius: number;
}

// Tipos para colores personalizables
export interface ColorConfig {
  stateColor: string;
  transitionColor: string;
  initialStateColor: string;
  acceptingStateColor: string;
}

// Tipos para respuestas de API específicas del frontend
export interface ExamplesApiResponse extends ApiResponse {
  success: true;
  examples: ExampleAutomaton[];
}

// Tipos para eventos del visualizador
export interface ZoomEvent extends d3.D3ZoomEvent<SVGSVGElement, unknown> {}
export interface DragEvent
  extends d3.D3DragEvent<SVGGElement, D3Node, unknown> {}

// Tipos para simulación D3
export interface D3Simulation extends d3.Simulation<D3Node, D3Edge> {}

// Tipos para elementos SVG
export interface SVGSelection
  extends d3.Selection<SVGSVGElement, unknown, HTMLElement, any> {}
export interface GroupSelection
  extends d3.Selection<SVGGElement, unknown, HTMLElement, any> {}

// Tipos para Bootstrap Modal
declare global {
  interface Window {
    bootstrap: {
      Modal: {
        new (element: Element): BootstrapModal;
        getInstance(element: Element): BootstrapModal | null;
      };
    };
  }
}

export interface BootstrapModal {
  show(): void;
  hide(): void;
}
