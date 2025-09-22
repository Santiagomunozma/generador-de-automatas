// Visualizador de Autómatas - TypeScript Frontend
// Los tipos se definen directamente aquí para compatibilidad con navegadores

// Tipos para D3.js
interface D3Node extends d3.SimulationNodeDatum {
  id: string;
  label: string;
  isInitial: boolean;
  isAccepting: boolean;
  x?: number;
  y?: number;
  fx?: number | null;
  fy?: number | null;
}

interface D3Edge extends d3.SimulationLinkDatum<D3Node> {
  source: string | D3Node;
  target: string | D3Node;
  label: string;
}

// Tipos para datos del autómata
interface AutomataData {
  nodes: Array<{
    id: string;
    label: string;
    isInitial: boolean;
    isAccepting: boolean;
    x?: number;
    y?: number;
  }>;
  edges: Array<{
    from: string;
    to: string;
    label: string;
  }>;
  metadata: {
    totalStates: number;
    totalTransitions: number;
    alphabet: string[];
    regularExpression?: string;
  };
}

// Otros tipos necesarios
interface VisualizationConfig {
  width: number;
  height: number;
  nodeRadius: number;
  linkDistance: number;
  chargeStrength: number;
  collisionRadius: number;
}

interface ColorConfig {
  stateColor: string;
  transitionColor: string;
  initialStateColor: string;
  acceptingStateColor: string;
}

// Tipos adicionales
interface ExampleAutomaton {
  name: string;
  transitionTable: { [state: string]: { [symbol: string]: string } };
  initialState: string;
  acceptingStates: string[];
}

interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  errors?: string[];
}

interface SimulationApiResponse {
  success: boolean;
  word: string;
  wordDisplay: string;
  accepted: boolean;
  finalState: string;
  reason: string;
  steps: Array<{
    step: number;
    symbol: string | null;
    fromState: string | null;
    toState: string | null;
    remainingInput: string;
    description: string;
    error?: boolean;
    final?: boolean;
    accepted?: boolean;
  }>;
  totalSteps: number;
  metadata: {
    message: string;
    alphabet: string[];
    states: string[];
    acceptingStates: string[];
  };
}

// Tipos para D3 selections
type SVGSelection = d3.Selection<SVGSVGElement, unknown, HTMLElement, any>;
type GroupSelection = d3.Selection<SVGGElement, unknown, HTMLElement, any>;

class AutomataVisualizer {
  private svg: SVGSelection | null = null;
  private g: GroupSelection | null = null;
  private zoom: d3.ZoomBehavior<SVGSVGElement, unknown> | null = null;
  private simulation: d3.Simulation<D3Node, D3Edge> | null = null;
  private currentData: AutomataData | null = null;
  private currentAutomaton: {
    transitionTable: { [state: string]: { [symbol: string]: string } };
    initialState: string;
    acceptingStates: string[];
  } | null = null;
  private config: VisualizationConfig;

  constructor() {
    this.config = {
      width: 800,
      height: 500,
      nodeRadius: 30,
      linkDistance: 150,
      chargeStrength: -500,
      collisionRadius: 60,
    };

    this.initializeEventListeners();
    this.initializeVisualization();
  }

  private initializeEventListeners(): void {
    // Botón generar
    const generateBtn = document.getElementById("generateBtn");
    if (generateBtn) {
      generateBtn.addEventListener("click", () => {
        this.generateAutomata();
      });
    }

    // Botón ejemplos
    const examplesBtn = document.getElementById("examplesBtn");
    if (examplesBtn) {
      examplesBtn.addEventListener("click", () => {
        this.loadExamples();
      });
    }

    // Botón limpiar
    const clearBtn = document.getElementById("clearBtn");
    if (clearBtn) {
      clearBtn.addEventListener("click", () => {
        this.clearForm();
      });
    }

    // Controles de zoom
    const zoomInBtn = document.getElementById("zoomInBtn");
    if (zoomInBtn) {
      zoomInBtn.addEventListener("click", () => {
        this.zoomIn();
      });
    }

    const zoomOutBtn = document.getElementById("zoomOutBtn");
    if (zoomOutBtn) {
      zoomOutBtn.addEventListener("click", () => {
        this.zoomOut();
      });
    }

    const resetZoomBtn = document.getElementById("resetZoomBtn");
    if (resetZoomBtn) {
      resetZoomBtn.addEventListener("click", () => {
        this.resetZoom();
      });
    }

    // Ejemplo por defecto al cargar
    this.loadDefaultExample();

    // Event listener para copiar expresión regular
    const copyRegexBtn = document.getElementById("copyRegexBtn");
    if (copyRegexBtn) {
      copyRegexBtn.addEventListener("click", () => {
        this.copyRegularExpression();
      });
    }

    // Event listeners para cambios de color
    const stateColorEl = document.getElementById(
      "stateColor"
    ) as HTMLInputElement;
    if (stateColorEl) {
      stateColorEl.addEventListener("change", () => {
        if (this.currentData) this.visualizeAutomata(this.currentData);
      });
    }

    const transitionColorEl = document.getElementById(
      "transitionColor"
    ) as HTMLInputElement;
    if (transitionColorEl) {
      transitionColorEl.addEventListener("change", () => {
        if (this.currentData) this.visualizeAutomata(this.currentData);
      });
    }

    const initialStateColorEl = document.getElementById(
      "initialStateColor"
    ) as HTMLInputElement;
    if (initialStateColorEl) {
      initialStateColorEl.addEventListener("change", () => {
        if (this.currentData) this.visualizeAutomata(this.currentData);
      });
    }

    const acceptingStateColorEl = document.getElementById(
      "acceptingStateColor"
    ) as HTMLInputElement;
    if (acceptingStateColorEl) {
      acceptingStateColorEl.addEventListener("change", () => {
        if (this.currentData) this.visualizeAutomata(this.currentData);
      });
    }

    // Event listeners para simulación
    const simulateBtn = document.getElementById("simulateBtn");
    const wordInput = document.getElementById("wordInput") as HTMLInputElement;

    if (simulateBtn) {
      simulateBtn.addEventListener("click", () => this.simulateWord());
    }

    if (wordInput) {
      wordInput.addEventListener("keypress", (e: KeyboardEvent) => {
        if (e.key === "Enter") {
          this.simulateWord();
        }
      });
    }
  }

  private initializeVisualization(): void {
    const container = document.getElementById("visualization");
    if (!container) return;

    // Limpiar contenido anterior
    container.innerHTML = "";

    // Configurar dimensiones
    const rect = container.getBoundingClientRect();
    this.config.width = rect.width - 20;
    this.config.height = rect.height - 20;

    // Crear SVG
    this.svg = d3
      .select("#visualization")
      .append("svg")
      .attr("width", this.config.width)
      .attr("height", this.config.height);

    // Configurar zoom
    this.zoom = d3
      .zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.1, 3])
      .on("zoom", (event: d3.D3ZoomEvent<SVGSVGElement, unknown>) => {
        if (this.g) {
          this.g.attr("transform", event.transform.toString());
        }
      });

    this.svg.call(this.zoom);

    // Grupo principal para el contenido
    this.g = this.svg.append("g");

    // Definir marcadores de flecha
    this.svg
      .append("defs")
      .append("marker")
      .attr("id", "arrowhead")
      .attr("viewBox", "-0 -6 12 12")
      .attr("refX", 32)
      .attr("refY", 0)
      .attr("orient", "auto")
      .attr("markerWidth", 10)
      .attr("markerHeight", 10)
      .attr("xoverflow", "visible")
      .append("path")
      .attr("d", "M 0,-6 L 12 ,0 L 0,6")
      .attr("fill", "#6c757d")
      .style("stroke", "none");
  }

  private async generateAutomata(): Promise<void> {
    try {
      // Obtener datos del formulario
      const transitionTableEl = document.getElementById(
        "transitionTable"
      ) as HTMLTextAreaElement;
      const initialStateEl = document.getElementById(
        "initialState"
      ) as HTMLInputElement;
      const acceptingStatesEl = document.getElementById(
        "acceptingStates"
      ) as HTMLInputElement;

      if (!transitionTableEl || !initialStateEl || !acceptingStatesEl) {
        this.showError("No se encontraron los elementos del formulario");
        return;
      }

      const transitionTableText = transitionTableEl.value.trim();
      const initialState = initialStateEl.value.trim();
      const acceptingStatesText = acceptingStatesEl.value.trim();

      // Validar entrada
      if (!transitionTableText) {
        this.showError("Por favor, ingresa una tabla de transición");
        return;
      }

      if (!initialState) {
        this.showError("Por favor, especifica el estado inicial");
        return;
      }

      // Parsear JSON
      let transitionTable: { [state: string]: { [symbol: string]: string } };
      try {
        transitionTable = JSON.parse(transitionTableText);
      } catch (e) {
        const error = e as Error;
        this.showError(
          "Error en el formato JSON de la tabla de transición: " + error.message
        );
        return;
      }

      // Parsear estados de aceptación
      const acceptingStates = acceptingStatesText
        ? acceptingStatesText
            .split(",")
            .map((s) => s.trim())
            .filter((s) => s)
        : [];

      // Enviar petición a la API
      const response = await fetch("/api/generate-automata", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          transitionTable,
          initialState,
          acceptingStates,
        }),
      });

      const result: ApiResponse<AutomataData> = await response.json();

      if (
        result.success &&
        result.data &&
        result.data.nodes &&
        result.data.edges
      ) {
        this.currentData = result.data;
        // Guardar el autómata actual para simulación
        this.currentAutomaton = {
          transitionTable,
          initialState,
          acceptingStates,
        };
        this.visualizeAutomata(result.data);
        this.showAutomataInfo(result.data);
        this.showRegularExpression(result.data.metadata);
        this.showSuccess("¡Autómata generado exitosamente!");

        const visualizationEl = document.getElementById("visualization");
        if (visualizationEl) {
          visualizationEl.classList.add("active");
        }
      } else {
        const errorMessage = result.errors
          ? result.errors.join(", ")
          : "Error desconocido en la respuesta del servidor";
        this.showError("Errores encontrados: " + errorMessage);
      }
    } catch (error) {
      console.error("Error:", error);
      const errorMessage =
        error instanceof Error ? error.message : "Error desconocido";
      this.showError("Error de conexión con el servidor: " + errorMessage);
    }
  }

  private visualizeAutomata(data: AutomataData): void {
    if (!this.g) return;

    // Limpiar visualización anterior
    this.g.selectAll("*").remove();

    const { nodes, edges } = data;

    // Validar que los datos sean correctos
    if (!nodes || !Array.isArray(nodes) || nodes.length === 0) {
      this.showError("No se encontraron nodos válidos en los datos");
      return;
    }

    if (!edges || !Array.isArray(edges)) {
      this.showError("No se encontraron enlaces válidos en los datos");
      return;
    }

    // Obtener colores personalizados
    const colorConfig = this.getColorConfig();

    // Convertir nodos al formato D3
    const validNodes: D3Node[] = nodes.map((node) => ({
      ...node,
      x: node.x || this.config.width / 2 + (Math.random() - 0.5) * 100,
      y: node.y || this.config.height / 2 + (Math.random() - 0.5) * 100,
    }));

    // Agrupar múltiples transiciones entre los mismos nodos
    const edgeGroups = new Map<string, string[]>();

    edges.forEach((edge) => {
      if (
        edge.from &&
        edge.to &&
        validNodes.find((n) => n.id === edge.from) &&
        validNodes.find((n) => n.id === edge.to)
      ) {
        const key = `${edge.from}-${edge.to}`;
        if (!edgeGroups.has(key)) {
          edgeGroups.set(key, []);
        }
        edgeGroups.get(key)!.push(edge.label);
      }
    });

    // Crear enlaces agrupados con etiquetas combinadas
    const validEdges: D3Edge[] = Array.from(edgeGroups.entries()).map(
      ([key, labels]) => {
        const [from, to] = key.split("-");
        return {
          source: from,
          target: to,
          label: labels.join(", "), // Combinar múltiples símbolos con comas
        };
      }
    );

    console.log("Nodos válidos:", validNodes);
    console.log("Enlaces válidos:", validEdges);

    // Configurar simulación de fuerzas
    this.simulation = d3
      .forceSimulation<D3Node>(validNodes)
      .force(
        "link",
        d3
          .forceLink<D3Node, D3Edge>(validEdges)
          .id((d) => d.id)
          .distance(this.config.linkDistance)
      )
      .force("charge", d3.forceManyBody().strength(this.config.chargeStrength))
      .force(
        "center",
        d3.forceCenter(this.config.width / 2, this.config.height / 2)
      )
      .force(
        "collision",
        d3.forceCollide().radius(this.config.collisionRadius)
      );

    // Crear enlaces con color personalizado
    const link = this.g
      .append("g")
      .selectAll("path")
      .data(validEdges)
      .enter()
      .append("path")
      .attr("class", "link")
      .attr("stroke", colorConfig.transitionColor)
      .attr("stroke-width", 2)
      .attr("fill", "none")
      .attr("marker-end", "url(#arrowhead)");

    // Crear etiquetas de enlaces
    const linkLabels = this.g
      .append("g")
      .selectAll("g")
      .data(validEdges)
      .enter()
      .append("g")
      .attr("class", "link-label-group");

    linkLabels
      .append("rect")
      .attr("class", "link-label-bg")
      .attr("width", (d) => Math.max(d.label.length * 8 + 16, 30)) // Ancho dinámico mejorado
      .attr("height", 24) // Más alto para mejor legibilidad
      .attr("x", (d) => -Math.max(d.label.length * 8 + 16, 30) / 2)
      .attr("y", -12)
      .attr("rx", 4) // Esquinas redondeadas
      .attr("ry", 4)
      .style("fill", "white")
      .style("stroke", "#ccc")
      .style("stroke-width", 1)
      .style("opacity", 0.95); // Ligeramente transparente

    linkLabels
      .append("text")
      .attr("class", "link-label")
      .text((d) => d.label)
      .attr("text-anchor", "middle")
      .attr("dominant-baseline", "central")
      .style("font-size", "12px")
      .style("font-weight", "bold")
      .style("fill", "#333");

    // Crear nodos
    const node = this.g
      .append("g")
      .selectAll("g")
      .data(validNodes)
      .enter()
      .append("g")
      .attr("class", (d) => {
        let classes = "node";
        if (d.isInitial) classes += " initial";
        if (d.isAccepting) classes += " accepting";
        return classes;
      })
      .call(this.drag());

    // Actualizar color del marcador de flecha
    if (this.svg) {
      this.svg
        .select("#arrowhead path")
        .attr("fill", colorConfig.transitionColor);
    }

    // Círculos de nodos
    node
      .append("circle")
      .attr("r", this.config.nodeRadius)
      .attr("fill", (d) => {
        if (d.isInitial && d.isAccepting) return "#fd7e14";
        if (d.isInitial) return colorConfig.initialStateColor;
        if (d.isAccepting) return colorConfig.acceptingStateColor;
        return colorConfig.stateColor;
      })
      .attr("stroke", (d) => {
        if (d.isInitial && d.isAccepting) return "#fd7e14";
        if (d.isInitial) return colorConfig.initialStateColor;
        if (d.isAccepting) return colorConfig.acceptingStateColor;
        return colorConfig.stateColor;
      });

    // Círculo doble para estados de aceptación
    node
      .filter((d) => d.isAccepting)
      .append("circle")
      .attr("r", 25)
      .attr("fill", "none")
      .attr("stroke", (d) =>
        d.isInitial ? "#fd7e14" : colorConfig.acceptingStateColor
      )
      .attr("stroke-width", 2);

    // Etiquetas de nodos
    node
      .append("text")
      .text((d) => d.label)
      .attr("fill", "white");

    // Flecha de entrada para estado inicial
    const initialNode = validNodes.find((n) => n.isInitial);
    let initialArrow: d3.Selection<
      SVGPathElement,
      unknown,
      HTMLElement,
      any
    > | null = null;
    if (initialNode) {
      initialArrow = this.g
        .append("path")
        .attr("d", "M -30 0 L -5 0")
        .attr("stroke", colorConfig.initialStateColor)
        .attr("stroke-width", 3)
        .attr("marker-end", "url(#arrowhead)")
        .attr(
          "transform",
          `translate(${this.config.width / 2 - 50}, ${this.config.height / 2})`
        );
    }

    // Actualizar posiciones en cada tick de la simulación
    this.simulation.on("tick", () => {
      // Actualizar enlaces con curvas mejoradas
      link.attr("d", (d) => {
        const source = d.source as D3Node;
        const target = d.target as D3Node;

        if (
          !source ||
          !target ||
          source.x === undefined ||
          source.y === undefined ||
          target.x === undefined ||
          target.y === undefined
        ) {
          return "";
        }

        // Si es un bucle (mismo nodo)
        if (source.id === target.id) {
          const loopRadius = 25;
          const startX = source.x + loopRadius;
          const startY = source.y - loopRadius;
          return `M ${source.x + 15} ${source.y - 15} 
                  A ${loopRadius} ${loopRadius} 0 1 1 ${source.x - 15} ${
            source.y - 15
          }`;
        }

        const dx = target.x - source.x;
        const dy = target.y - source.y;
        const distance = Math.sqrt(dx * dx + dy * dy);

        // Calcular puntos en el borde de los círculos (no desde el centro)
        const sourceRadius = this.config.nodeRadius;
        const targetRadius = this.config.nodeRadius;

        const sourceX = source.x + (dx / distance) * sourceRadius;
        const sourceY = source.y + (dy / distance) * sourceRadius;
        const targetX = target.x - (dx / distance) * targetRadius;
        const targetY = target.y - (dy / distance) * targetRadius;

        // Curva más suave y consistente
        const midDistance = distance / 2;
        const curvature = Math.min(midDistance * 0.3, 50); // Curvatura limitada

        // Determinar dirección de la curva
        const sweep = source.id < target.id ? 0 : 1;

        const midX = (source.x + target.x) / 2 + curvature * (sweep ? 1 : -1);
        const midY = (source.y + target.y) / 2 + curvature * (sweep ? -1 : 1);

        return `M ${sourceX} ${sourceY} Q ${midX} ${midY} ${targetX} ${targetY}`;
      });

      // Actualizar etiquetas de enlaces con mejor posicionamiento
      linkLabels.attr("transform", (d) => {
        const source = d.source as D3Node;
        const target = d.target as D3Node;

        if (
          !source ||
          !target ||
          source.x === undefined ||
          source.y === undefined ||
          target.x === undefined ||
          target.y === undefined
        ) {
          return "translate(0, 0)";
        }

        // Si es un bucle
        if (source.id === target.id) {
          return `translate(${source.x}, ${source.y - 35})`;
        }

        // Para enlaces normales, posicionar en el punto medio de la curva
        const distance = Math.sqrt(
          Math.pow(target.x - source.x, 2) + Math.pow(target.y - source.y, 2)
        );
        const midDistance = distance / 2;
        const curvature = Math.min(midDistance * 0.3, 50);
        const sweep = source.id < target.id ? 0 : 1;

        const x =
          (source.x + target.x) / 2 + curvature * 0.5 * (sweep ? 1 : -1);
        const y =
          (source.y + target.y) / 2 + curvature * 0.5 * (sweep ? -1 : 1);

        return `translate(${x}, ${y})`;
      });

      // Actualizar nodos
      node.attr("transform", (d) => {
        if (d.x === undefined || d.y === undefined) {
          return "translate(0, 0)";
        }
        return `translate(${d.x}, ${d.y})`;
      });

      // Actualizar flecha inicial
      if (
        initialArrow &&
        initialNode &&
        initialNode.x !== undefined &&
        initialNode.y !== undefined
      ) {
        initialArrow.attr(
          "transform",
          `translate(${initialNode.x - 30}, ${initialNode.y})`
        );
      }
    });
  }

  private drag(): d3.DragBehavior<SVGGElement, D3Node, unknown> {
    return d3
      .drag<SVGGElement, D3Node>()
      .on(
        "start",
        (event: d3.D3DragEvent<SVGGElement, D3Node, unknown>, d: D3Node) => {
          if (!event.active && this.simulation) {
            this.simulation.alphaTarget(0.3).restart();
          }
          d.fx = d.x;
          d.fy = d.y;
        }
      )
      .on(
        "drag",
        (event: d3.D3DragEvent<SVGGElement, D3Node, unknown>, d: D3Node) => {
          d.fx = event.x;
          d.fy = event.y;
        }
      )
      .on(
        "end",
        (event: d3.D3DragEvent<SVGGElement, D3Node, unknown>, d: D3Node) => {
          if (!event.active && this.simulation) {
            this.simulation.alphaTarget(0);
          }
          d.fx = null;
          d.fy = null;
        }
      );
  }

  private async loadExamples(): Promise<void> {
    try {
      const response = await fetch("/api/examples");
      const result: ApiResponse<{ examples: ExampleAutomaton[] }> =
        await response.json();

      if (result.success && result.data) {
        this.showExamplesModal(result.data.examples);
      } else {
        this.showError("Error cargando ejemplos");
      }
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Error desconocido";
      this.showError("Error de conexión: " + errorMessage);
    }
  }

  private showExamplesModal(examples: ExampleAutomaton[]): void {
    const examplesList = document.getElementById("examplesList");
    if (!examplesList) return;

    examplesList.innerHTML = "";

    examples.forEach((example, index) => {
      const exampleDiv = document.createElement("div");
      exampleDiv.className = "example-item";
      exampleDiv.innerHTML = `
        <div class="example-title">${example.name}</div>
        <div class="example-description">
          <strong>Estados:</strong> ${Object.keys(example.transitionTable).join(
            ", "
          )}<br>
          <strong>Inicial:</strong> ${example.initialState}<br>
          <strong>Aceptación:</strong> ${example.acceptingStates.join(", ")}
        </div>
      `;

      exampleDiv.addEventListener("click", () => {
        this.loadExample(example);
        const modalElement = document.getElementById("examplesModal");
        if (modalElement && window.bootstrap) {
          const modal = window.bootstrap.Modal.getInstance(modalElement);
          if (modal) {
            modal.hide();
          }
        }
      });

      examplesList.appendChild(exampleDiv);
    });

    const modalElement = document.getElementById("examplesModal");
    if (modalElement && window.bootstrap) {
      const modal = new window.bootstrap.Modal(modalElement);
      modal.show();
    }
  }

  private loadExample(example: ExampleAutomaton): void {
    const transitionTableEl = document.getElementById(
      "transitionTable"
    ) as HTMLTextAreaElement;
    const initialStateEl = document.getElementById(
      "initialState"
    ) as HTMLInputElement;
    const acceptingStatesEl = document.getElementById(
      "acceptingStates"
    ) as HTMLInputElement;

    if (transitionTableEl) {
      transitionTableEl.value = JSON.stringify(
        example.transitionTable,
        null,
        2
      );
    }
    if (initialStateEl) {
      initialStateEl.value = example.initialState;
    }
    if (acceptingStatesEl) {
      acceptingStatesEl.value = example.acceptingStates.join(", ");
    }
  }

  private loadDefaultExample(): void {
    const defaultExample: ExampleAutomaton = {
      name: "Ejemplo por defecto",
      transitionTable: {
        q0: { 0: "q1", 1: "q0" },
        q1: { 0: "q1", 1: "q2" },
        q2: { 0: "q1", 1: "q0" },
      },
      initialState: "q0",
      acceptingStates: ["q2"],
    };
    this.loadExample(defaultExample);
  }

  private clearForm(): void {
    const transitionTableEl = document.getElementById(
      "transitionTable"
    ) as HTMLTextAreaElement;
    const initialStateEl = document.getElementById(
      "initialState"
    ) as HTMLInputElement;
    const acceptingStatesEl = document.getElementById(
      "acceptingStates"
    ) as HTMLInputElement;
    const errorArea = document.getElementById("errorArea");
    const automataInfo = document.getElementById("automataInfo");
    const regularExpressionInfo = document.getElementById(
      "regularExpressionInfo"
    );
    const copyRegexBtn = document.getElementById("copyRegexBtn");
    const visualization = document.getElementById("visualization");
    const wordInput = document.getElementById("wordInput") as HTMLInputElement;
    const simulationResult = document.getElementById("simulationResult");

    if (transitionTableEl) transitionTableEl.value = "";
    if (initialStateEl) initialStateEl.value = "";
    if (acceptingStatesEl) acceptingStatesEl.value = "";
    if (errorArea) errorArea.innerHTML = "";
    if (automataInfo) {
      automataInfo.innerHTML =
        '<p class="text-muted">Genera un autómata para ver su información</p>';
    }
    if (regularExpressionInfo) {
      regularExpressionInfo.innerHTML =
        '<p class="text-muted">La expresión regular aparecerá aquí</p>';
    }
    if (copyRegexBtn) copyRegexBtn.style.display = "none";
    if (visualization) visualization.classList.remove("active");
    if (wordInput) wordInput.value = "";
    if (simulationResult) simulationResult.style.display = "none";

    // Limpiar datos actuales
    this.currentData = null;
    this.currentAutomaton = null;

    if (this.g) {
      this.g.selectAll("*").remove();
    }

    const container = document.getElementById("visualization");
    if (container) {
      container.innerHTML = `
        <div class="d-flex align-items-center justify-content-center h-100 text-muted">
          <div class="text-center">
            <div class="fs-1">🤖</div>
            <p>Ingresa una tabla de transición para visualizar el autómata</p>
          </div>
        </div>
      `;
    }
  }

  private showError(message: string): void {
    const errorArea = document.getElementById("errorArea");
    if (errorArea) {
      errorArea.innerHTML = `
        <div class="error-message">
          <strong>❌ Error:</strong> ${message}
        </div>
      `;
    }
  }

  private showSuccess(message: string): void {
    const errorArea = document.getElementById("errorArea");
    if (errorArea) {
      errorArea.innerHTML = `
        <div class="success-message">
          <strong>✅ Éxito:</strong> ${message}
        </div>
      `;
    }
  }

  private showAutomataInfo(data: AutomataData): void {
    const infoDiv = document.getElementById("automataInfo");
    if (!infoDiv) return;

    const { nodes, edges, metadata } = data;

    const initialStates = nodes.filter((n) => n.isInitial).map((n) => n.id);
    const acceptingStates = nodes.filter((n) => n.isAccepting).map((n) => n.id);

    infoDiv.innerHTML = `
      <div class="row g-2">
        <div class="col-6">
          <small class="text-muted">Estados totales:</small>
          <div class="fw-bold">${metadata.totalStates}</div>
        </div>
        <div class="col-6">
          <small class="text-muted">Transiciones:</small>
          <div class="fw-bold">${metadata.totalTransitions}</div>
        </div>
        <div class="col-12">
          <small class="text-muted">Alfabeto:</small>
          <div class="fw-bold">{${metadata.alphabet.join(", ")}}</div>
        </div>
        <div class="col-12">
          <small class="text-muted">Estado inicial:</small>
          <div><span class="state-indicator initial"></span>${initialStates.join(
            ", "
          )}</div>
        </div>
        <div class="col-12">
          <small class="text-muted">Estados de aceptación:</small>
          <div><span class="state-indicator accepting"></span>${
            acceptingStates.join(", ") || "Ninguno"
          }</div>
        </div>
      </div>
    `;
  }

  private zoomIn(): void {
    if (this.svg && this.zoom) {
      this.svg.transition().call(this.zoom.scaleBy, 1.5);
    }
  }

  private zoomOut(): void {
    if (this.svg && this.zoom) {
      this.svg.transition().call(this.zoom.scaleBy, 1 / 1.5);
    }
  }

  private resetZoom(): void {
    if (this.svg && this.zoom) {
      this.svg.transition().call(this.zoom.transform, d3.zoomIdentity);
    }
  }

  private showRegularExpression(metadata: AutomataData["metadata"]): void {
    const regexDiv = document.getElementById("regularExpressionInfo");
    const copyBtn = document.getElementById("copyRegexBtn") as HTMLElement & {
      dataset: { regex?: string };
    };

    if (!regexDiv) return;

    if (metadata && metadata.regularExpression) {
      const regex = metadata.regularExpression;

      regexDiv.innerHTML = `
        <div class="mb-3">
          <label class="form-label fw-bold">Expresión Regular:</label>
          <div class="p-3 bg-light border rounded font-monospace fs-5 text-center" 
               style="word-break: break-all; line-height: 1.4;">
            ${regex}
          </div>
        </div>
        <div class="small text-muted">
          <strong>Símbolos:</strong><br>
          • <code>ε</code> = cadena vacía (épsilon)<br>
          • <code>∅</code> = lenguaje vacío<br>
          • <code>|</code> = alternativa (OR)<br>
          • <code>*</code> = clausura de Kleene (cero o más)<br>
          • <code>()</code> = agrupación
        </div>
      `;

      if (copyBtn) {
        copyBtn.style.display = "inline-block";
        copyBtn.dataset.regex = regex;
      }
    } else {
      regexDiv.innerHTML =
        '<p class="text-muted">No se pudo generar la expresión regular</p>';
      if (copyBtn) {
        copyBtn.style.display = "none";
      }
    }
  }

  private copyRegularExpression(): void {
    const copyBtn = document.getElementById("copyRegexBtn") as HTMLElement & {
      dataset: { regex?: string };
    };
    if (copyBtn && copyBtn.dataset.regex) {
      const regex = copyBtn.dataset.regex;

      // Intentar copiar al portapapeles
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard
          .writeText(regex)
          .then(() => {
            this.showTemporaryMessage(copyBtn, "¡Copiado!");
          })
          .catch(() => {
            this.fallbackCopyText(regex);
          });
      } else {
        this.fallbackCopyText(regex);
      }
    }
  }

  private fallbackCopyText(text: string): void {
    // Método de fallback para navegadores más antiguos
    const textArea = document.createElement("textarea");
    textArea.value = text;
    textArea.style.position = "fixed";
    textArea.style.left = "-999999px";
    textArea.style.top = "-999999px";
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();

    try {
      document.execCommand("copy");
      const copyBtn = document.getElementById("copyRegexBtn");
      if (copyBtn) {
        this.showTemporaryMessage(copyBtn, "¡Copiado!");
      }
    } catch (err) {
      console.error("Error copiando texto: ", err);
      const copyBtn = document.getElementById("copyRegexBtn");
      if (copyBtn) {
        this.showTemporaryMessage(copyBtn, "Error al copiar");
      }
    }

    document.body.removeChild(textArea);
  }

  private showTemporaryMessage(button: HTMLElement, message: string): void {
    const originalText = button.innerHTML;
    button.innerHTML = message;
    (button as HTMLButtonElement).disabled = true;

    setTimeout(() => {
      button.innerHTML = originalText;
      (button as HTMLButtonElement).disabled = false;
    }, 2000);
  }

  // Simular una palabra en el autómata
  private async simulateWord(): Promise<void> {
    const wordInput = document.getElementById("wordInput") as HTMLInputElement;
    const simulationResult = document.getElementById("simulationResult");
    const simulateBtn = document.getElementById(
      "simulateBtn"
    ) as HTMLButtonElement;

    if (!wordInput || !simulationResult || !simulateBtn) return;

    const word = wordInput.value;

    // Verificar que hay un autómata cargado
    if (!this.currentAutomaton) {
      this.showError("Primero debes generar un autómata");
      return;
    }

    // Mostrar estado de carga
    simulateBtn.disabled = true;
    simulateBtn.innerHTML = "⏳ Simulando...";

    try {
      const response = await fetch("/api/simulate-word", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...this.currentAutomaton,
          word: word,
        }),
      });

      const result: SimulationApiResponse = await response.json();

      if (result.success) {
        this.showSimulationResult(result);
        simulationResult.style.display = "block";
      } else {
        this.showError("Error en la simulación");
        simulationResult.style.display = "none";
      }
    } catch (error) {
      console.error("Error:", error);
      const errorMessage =
        error instanceof Error ? error.message : "Error desconocido";
      this.showError("Error de conexión con el servidor: " + errorMessage);
      simulationResult.style.display = "none";
    } finally {
      // Restaurar botón
      simulateBtn.disabled = false;
      simulateBtn.innerHTML = "▶️ Simular";
    }
  }

  // Mostrar el resultado de la simulación
  private showSimulationResult(result: SimulationApiResponse): void {
    const simulationResult = document.getElementById("simulationResult");
    if (!simulationResult) return;

    const statusClass = result.accepted ? "success" : "danger";
    const statusIcon = result.accepted ? "✅" : "❌";
    const statusText = result.accepted ? "ACEPTADA" : "RECHAZADA";

    let stepsHtml = "";
    result.steps.forEach((step, index) => {
      const stepClass = step.error
        ? "danger"
        : step.final
        ? step.accepted
          ? "success"
          : "danger"
        : "info";
      const stepIcon = step.error
        ? "❌"
        : step.final
        ? step.accepted
          ? "✅"
          : "❌"
        : "➡️";

      stepsHtml += `
        <div class="list-group-item list-group-item-${stepClass}">
          <div class="d-flex justify-content-between align-items-start">
            <div class="ms-2 me-auto">
              <div class="fw-bold">${stepIcon} Paso ${step.step}</div>
              ${step.description}
              ${
                step.remainingInput !== undefined
                  ? `<br><small class="text-muted">Entrada restante: ${
                      step.remainingInput || "ε"
                    }</small>`
                  : ""
              }
            </div>
            ${
              step.symbol
                ? `<span class="badge bg-primary rounded-pill">${step.symbol}</span>`
                : ""
            }
          </div>
        </div>
      `;
    });

    simulationResult.innerHTML = `
      <div class="alert alert-${statusClass} mb-3">
        <h6 class="alert-heading">${statusIcon} Resultado de la Simulación</h6>
        <p class="mb-1"><strong>Palabra:</strong> "${result.wordDisplay}"</p>
        <p class="mb-1"><strong>Estado:</strong> ${statusText}</p>
        <p class="mb-1"><strong>Estado final:</strong> ${result.finalState}</p>
        <hr>
        <p class="mb-0">${result.reason}</p>
      </div>

      <div class="mb-3">
        <h6>📋 Pasos de la Simulación:</h6>
        <div class="list-group">
          ${stepsHtml}
        </div>
      </div>

      <div class="row">
        <div class="col-md-6">
          <h6>📊 Estadísticas:</h6>
          <ul class="list-unstyled">
            <li><strong>Total de pasos:</strong> ${result.totalSteps}</li>
            <li><strong>Longitud de palabra:</strong> ${result.word.length}</li>
            <li><strong>Estados visitados:</strong> ${
              new Set(result.steps.map((s) => s.toState).filter((s) => s)).size
            }</li>
          </ul>
        </div>
        <div class="col-md-6">
          <h6>🔤 Información del Autómata:</h6>
          <ul class="list-unstyled">
            <li><strong>Alfabeto:</strong> {${result.metadata.alphabet.join(
              ", "
            )}}</li>
            <li><strong>Estados:</strong> {${result.metadata.states.join(
              ", "
            )}}</li>
            <li><strong>Estados de aceptación:</strong> {${result.metadata.acceptingStates.join(
              ", "
            )}}</li>
          </ul>
        </div>
      </div>
    `;
  }

  private getColorConfig(): ColorConfig {
    const stateColorEl = document.getElementById(
      "stateColor"
    ) as HTMLInputElement;
    const transitionColorEl = document.getElementById(
      "transitionColor"
    ) as HTMLInputElement;
    const initialStateColorEl = document.getElementById(
      "initialStateColor"
    ) as HTMLInputElement;
    const acceptingStateColorEl = document.getElementById(
      "acceptingStateColor"
    ) as HTMLInputElement;

    return {
      stateColor: stateColorEl ? stateColorEl.value : "#6c757d",
      transitionColor: transitionColorEl ? transitionColorEl.value : "#0d6efd",
      initialStateColor: initialStateColorEl
        ? initialStateColorEl.value
        : "#28a745",
      acceptingStateColor: acceptingStateColorEl
        ? acceptingStateColorEl.value
        : "#dc3545",
    };
  }
}

// Inicializar la aplicación cuando el DOM esté listo
document.addEventListener("DOMContentLoaded", () => {
  new AutomataVisualizer();
});
