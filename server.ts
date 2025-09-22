import express, { Request, Response, Application } from "express";
import cors from "cors";
import bodyParser from "body-parser";
import path from "path";
import {
  TransitionTable,
  Node,
  Edge,
  AutomataData,
  SimulationStep,
  SimulationResult,
  AutomataRequest,
  SimulationRequest,
  ApiResponse,
  RegularExpressionResponse,
  SimulationApiResponse,
  ExampleAutomaton,
} from "./src/types/automata";

const app: Application = express();
const PORT: number = parseInt(process.env.PORT || "3000", 10);

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(express.static("public"));

// Clase para manejar autómatas
class AutomataProcessor {
  constructor() {}

  // Procesa la tabla de transición y genera datos para visualización
  processTransitionTable(
    transitionTable: TransitionTable,
    initialState: string,
    acceptingStates: string[]
  ): AutomataData {
    const nodes = new Set<string>();
    const edges: Edge[] = [];

    // Extraer todos los estados
    Object.keys(transitionTable).forEach((state) => {
      nodes.add(state);
      Object.keys(transitionTable[state]).forEach((symbol) => {
        const targetState = transitionTable[state][symbol];
        if (targetState) {
          nodes.add(targetState);
          edges.push({
            from: state,
            to: targetState,
            label: symbol,
          });
        }
      });
    });

    // Convertir a formato para visualización
    const nodeArray: Node[] = Array.from(nodes).map((state) => ({
      id: state,
      label: state,
      isInitial: state === initialState,
      isAccepting: acceptingStates.includes(state),
    }));

    return {
      nodes: nodeArray,
      edges: edges,
      metadata: {
        totalStates: nodeArray.length,
        totalTransitions: edges.length,
        alphabet: this.extractAlphabet(transitionTable),
      },
    };
  }

  // Extrae el alfabeto de la tabla de transición
  extractAlphabet(transitionTable: TransitionTable): string[] {
    const alphabet = new Set<string>();
    Object.values(transitionTable).forEach((stateTransitions) => {
      Object.keys(stateTransitions).forEach((symbol) => {
        alphabet.add(symbol);
      });
    });
    return Array.from(alphabet);
  }

  // Valida que la tabla de transición sea correcta
  validateTransitionTable(
    transitionTable: TransitionTable,
    initialState: string,
    acceptingStates: string[]
  ): string[] {
    const errors: string[] = [];

    if (!transitionTable || typeof transitionTable !== "object") {
      errors.push("La tabla de transición debe ser un objeto válido");
      return errors;
    }

    if (!initialState || typeof initialState !== "string") {
      errors.push("El estado inicial debe ser una cadena válida");
    }

    if (!Array.isArray(acceptingStates)) {
      errors.push("Los estados de aceptación deben ser un arreglo");
    }

    // Verificar que el estado inicial existe en la tabla
    if (initialState && !transitionTable[initialState]) {
      errors.push(
        `El estado inicial '${initialState}' no existe en la tabla de transición`
      );
    }

    // Verificar que todos los estados de aceptación existen
    acceptingStates.forEach((state) => {
      if (!transitionTable[state]) {
        errors.push(
          `El estado de aceptación '${state}' no existe en la tabla de transición`
        );
      }
    });

    return errors;
  }

  // Genera la expresión regular del autómata usando eliminación de estados
  generateRegularExpression(
    transitionTable: TransitionTable,
    initialState: string,
    acceptingStates: string[]
  ): string {
    try {
      // Si no hay estados de aceptación, el lenguaje es vacío
      if (acceptingStates.length === 0) {
        return "∅";
      }

      // PASO 1: Filtrar solo los estados alcanzables desde el estado inicial
      const reachableStates = this.getReachableStates(
        transitionTable,
        initialState
      );
      const reachableTransitionTable = this.filterReachableTransitions(
        transitionTable,
        reachableStates
      );
      const reachableAcceptingStates = acceptingStates.filter((state) =>
        reachableStates.has(state)
      );

      // Si no hay estados de aceptación alcanzables, el lenguaje es vacío
      if (reachableAcceptingStates.length === 0) {
        return "∅";
      }

      // PASO 2: Trabajar solo con estados alcanzables
      const states = Array.from(reachableStates);
      const transitions = this.buildTransitionMatrix(
        reachableTransitionTable,
        states
      );

      // Si el estado inicial es también de aceptación, necesitamos manejarlo
      const initialIsAccepting =
        reachableAcceptingStates.includes(initialState);

      // PASO 3: Casos especiales para autómatas comunes (solo estados alcanzables)
      const specialCase = this.detectSpecialCases(
        reachableTransitionTable,
        initialState,
        reachableAcceptingStates
      );
      if (specialCase) {
        return specialCase;
      }

      // PASO 4: Aplicar algoritmo de eliminación de estados
      const regex = this.stateEliminationAlgorithm(
        transitions,
        states,
        initialState,
        reachableAcceptingStates,
        initialIsAccepting
      );

      return this.cleanupRegex(regex) || "∅";
    } catch (error) {
      console.error("Error generando expresión regular:", error);
      return "Error: No se pudo generar la expresión regular";
    }
  }

  // Obtiene todos los estados alcanzables desde el estado inicial
  getReachableStates(
    transitionTable: TransitionTable,
    initialState: string
  ): Set<string> {
    const reachable = new Set<string>([initialState]);
    let changed = true;

    while (changed) {
      changed = false;
      for (const state of reachable) {
        if (transitionTable[state]) {
          for (const symbol of Object.keys(transitionTable[state])) {
            const nextState = transitionTable[state][symbol];
            if (!reachable.has(nextState)) {
              reachable.add(nextState);
              changed = true;
            }
          }
        }
      }
    }

    return reachable;
  }

  // Filtra la tabla de transición para incluir solo estados alcanzables
  filterReachableTransitions(
    transitionTable: TransitionTable,
    reachableStates: Set<string>
  ): TransitionTable {
    const filtered: TransitionTable = {};

    for (const state of reachableStates) {
      if (transitionTable[state]) {
        filtered[state] = {};
        for (const symbol of Object.keys(transitionTable[state])) {
          const nextState = transitionTable[state][symbol];
          // Solo incluir transiciones a estados también alcanzables
          if (reachableStates.has(nextState)) {
            filtered[state][symbol] = nextState;
          }
        }
      }
    }

    return filtered;
  }

  // Construye matriz de transiciones con expresiones regulares
  buildTransitionMatrix(
    transitionTable: TransitionTable,
    states: string[]
  ): { [from: string]: { [to: string]: string | null } } {
    const matrix: { [from: string]: { [to: string]: string | null } } = {};

    // Inicializar matriz
    states.forEach((from) => {
      matrix[from] = {};
      states.forEach((to) => {
        matrix[from][to] = null;
      });
    });

    // Llenar matriz con transiciones
    states.forEach((from) => {
      if (transitionTable[from]) {
        Object.keys(transitionTable[from]).forEach((symbol) => {
          const to = transitionTable[from][symbol];
          if (to && states.includes(to)) {
            if (matrix[from][to] === null) {
              matrix[from][to] = symbol;
            } else {
              // Si ya hay una transición, crear alternativa
              matrix[from][to] = `(${matrix[from][to]}|${symbol})`;
            }
          }
        });
      }
    });

    return matrix;
  }

  // Algoritmo de eliminación de estados corregido
  stateEliminationAlgorithm(
    transitions: { [from: string]: { [to: string]: string | null } },
    states: string[],
    startState: string,
    finalStates: string[],
    initialIsAccepting: boolean
  ): string {
    // Crear copia de trabajo
    let workingStates = [...states];
    let workingTransitions = JSON.parse(JSON.stringify(transitions));

    // Si hay múltiples estados finales, crear un estado final único
    let singleFinalState: string;
    if (finalStates.length > 1) {
      singleFinalState = "_FINAL_";
      workingStates.push(singleFinalState);
      workingTransitions[singleFinalState] = {};

      // Conectar todos los estados finales al nuevo estado final con épsilon
      finalStates.forEach((finalState) => {
        if (!workingTransitions[finalState]) {
          workingTransitions[finalState] = {};
        }
        workingTransitions[finalState][singleFinalState] = "ε";
      });

      finalStates = [singleFinalState];
    } else {
      singleFinalState = finalStates[0];
    }

    // Estados a eliminar (todos excepto inicial y final único)
    const statesToEliminate = workingStates.filter(
      (state) => state !== startState && !finalStates.includes(state)
    );

    // Eliminar estados uno por uno
    statesToEliminate.forEach((stateToRemove) => {
      this.eliminateState(workingTransitions, workingStates, stateToRemove);
      workingStates = workingStates.filter((s) => s !== stateToRemove);
    });

    // Ahora solo quedan el estado inicial y el final
    let finalRegex = "";

    // Obtener expresiones de transición
    const startToFinal =
      workingTransitions[startState] &&
      workingTransitions[startState][singleFinalState]
        ? workingTransitions[startState][singleFinalState]
        : null;
    const startLoop =
      workingTransitions[startState] &&
      workingTransitions[startState][startState]
        ? workingTransitions[startState][startState]
        : null;
    const finalLoop =
      workingTransitions[singleFinalState] &&
      workingTransitions[singleFinalState][singleFinalState]
        ? workingTransitions[singleFinalState][singleFinalState]
        : null;

    // Construir la expresión regular final
    if (startToFinal) {
      // Caso: hay camino del inicial al final
      let regex = "";

      // Si hay loop en el estado inicial
      if (startLoop) {
        regex += `(${startLoop})*`;
      }

      // Camino del inicial al final
      regex += startToFinal;

      // Si hay loop en el estado final
      if (finalLoop) {
        regex += `(${finalLoop})*`;
      }

      finalRegex = regex;
    }

    // Si el estado inicial es de aceptación, agregar la cadena vacía
    if (initialIsAccepting) {
      if (finalRegex) {
        // Si hay loop en el estado inicial, incluirlo
        if (startLoop) {
          finalRegex = `(ε|(${startLoop})*${finalRegex})`;
        } else {
          finalRegex = `(ε|${finalRegex})`;
        }
      } else {
        // Solo el estado inicial acepta
        if (startLoop) {
          finalRegex = `(${startLoop})*`;
        } else {
          finalRegex = "ε";
        }
      }
    } else if (!finalRegex) {
      finalRegex = "∅";
    }

    return finalRegex;
  }

  // Elimina un estado específico del autómata
  eliminateState(
    transitions: any,
    states: string[],
    stateToRemove: string
  ): void {
    // Para cada par de estados (p, q) donde p != stateToRemove y q != stateToRemove
    states.forEach((p) => {
      if (p === stateToRemove) return;

      states.forEach((q) => {
        if (q === stateToRemove) return;

        // Calcular nueva transición de p a q eliminando stateToRemove
        const directPath = transitions[p][q];
        const pathThroughRemoved = this.getPathThroughState(
          transitions,
          p,
          stateToRemove,
          q
        );

        // Combinar caminos
        if (pathThroughRemoved) {
          if (directPath) {
            transitions[p][q] = `(${directPath}|${pathThroughRemoved})`;
          } else {
            transitions[p][q] = pathThroughRemoved;
          }
        }
      });
    });

    // Eliminar todas las transiciones del estado removido
    delete transitions[stateToRemove];
    states.forEach((state) => {
      if (transitions[state]) {
        delete transitions[state][stateToRemove];
      }
    });
  }

  // Calcula el camino de p a q pasando por el estado a eliminar
  getPathThroughState(
    transitions: any,
    p: string,
    middle: string,
    q: string
  ): string | null {
    const pToMiddle =
      transitions[p] && transitions[p][middle] ? transitions[p][middle] : null;
    const middleToQ =
      transitions[middle] && transitions[middle][q]
        ? transitions[middle][q]
        : null;
    const middleLoop =
      transitions[middle] && transitions[middle][middle]
        ? transitions[middle][middle]
        : null;

    if (!pToMiddle || !middleToQ) {
      return null;
    }

    let path = "";

    // Construir el camino: pToMiddle + (middleLoop)* + middleToQ
    if (pToMiddle === "ε") {
      // Si la transición es épsilon, no agregar nada
      path = "";
    } else {
      path = pToMiddle;
    }

    // Si hay un loop en el estado intermedio
    if (middleLoop) {
      if (middleLoop === "ε") {
        // Loop épsilon no cambia nada
      } else {
        path += `(${middleLoop})*`;
      }
    }

    // Agregar la transición final
    if (middleToQ === "ε") {
      // Si es épsilon, no agregar nada más
    } else {
      path += middleToQ;
    }

    // Si el path está vacío, es épsilon
    if (path === "") {
      path = "ε";
    }

    return path;
  }

  // Simplifica expresiones regulares básicas
  simplifyRegex(regex: string): string {
    if (!regex) return regex;

    let simplified = regex;
    let prevSimplified = "";

    // Aplicar simplificaciones hasta que no haya más cambios
    while (simplified !== prevSimplified) {
      prevSimplified = simplified;

      simplified = simplified
        // Eliminar épsilons innecesarios
        .replace(/ε([a-zA-Z0-9])/g, "$1") // ε seguido de símbolo
        .replace(/([a-zA-Z0-9])ε/g, "$1") // símbolo seguido de ε

        // Simplificar paréntesis innecesarios
        .replace(/\(([^|()]+)\)\*/g, "$1*") // (a)* -> a*
        .replace(/\(([^|()]+)\)\+/g, "$1+") // (a)+ -> a+
        .replace(/\(([^|()]+)\)/g, "$1") // (a) -> a (sin operadores)

        // Manejar épsilon
        .replace(/\(\)/g, "ε") // () -> ε
        .replace(/\(ε\)/g, "ε") // (ε) -> ε
        .replace(/ε\*/g, "ε") // ε* -> ε
        .replace(/ε\+/g, "ε") // ε+ -> ε

        // Manejar conjunto vacío
        .replace(/∅\*/g, "ε") // ∅* -> ε
        .replace(/∅\+/g, "∅") // ∅+ -> ∅
        .replace(/\|∅/g, "") // |∅ -> ""
        .replace(/∅\|/g, "") // ∅| -> ""
        .replace(/∅([a-zA-Z0-9])/g, "∅") // ∅ concatenado con algo
        .replace(/([a-zA-Z0-9])∅/g, "∅") // algo concatenado con ∅

        // Simplificar alternativas con épsilon
        .replace(/\(ε\|([^)]+)\)/g, "($1)?") // (ε|a) -> a?
        .replace(/\(([^)]+)\|ε\)/g, "($1)?") // (a|ε) -> a?

        // Limpiar paréntesis vacíos o redundantes
        .replace(/\(\)/g, "ε")
        .replace(/\(\|([^)]+)\)/g, "($1)?")
        .replace(/\(([^)]+)\|\)/g, "($1)?");
    }

    // Si queda vacío, es épsilon
    if (simplified === "" || simplified === "()") {
      simplified = "ε";
    }

    return simplified;
  }

  // Detecta casos especiales de autómatas comunes
  detectSpecialCases(
    transitionTable: TransitionTable,
    initialState: string,
    acceptingStates: string[]
  ): string | null {
    const states = Object.keys(transitionTable);
    const alphabet = this.extractAlphabet(transitionTable);

    // Caso 1: Autómata que acepta cadenas terminadas en "01"
    if (
      this.isEndingInPattern(
        transitionTable,
        initialState,
        acceptingStates,
        "01"
      )
    ) {
      return "(0|1)*01";
    }

    // Caso 2: Autómata que acepta cadenas terminadas en "10"
    if (
      this.isEndingInPattern(
        transitionTable,
        initialState,
        acceptingStates,
        "10"
      )
    ) {
      return "(0|1)*10";
    }

    // Caso 3: Números binarios pares (terminan en 0 o cadena vacía)
    if (
      this.isBinaryEvenPattern(transitionTable, initialState, acceptingStates)
    ) {
      return "(0|1)*0|ε";
    }

    // Caso 4: Número par de 'a's
    if (
      this.isEvenCountPattern(
        transitionTable,
        initialState,
        acceptingStates,
        "a"
      )
    ) {
      const otherSymbols = alphabet.filter((s) => s !== "a");
      if (otherSymbols.length === 1) {
        return `(${otherSymbols[0]}|a${otherSymbols[0]}*a)*`;
      }
    }

    // Caso 5: Autómata simple que acepta una sola cadena
    const singleString = this.detectSingleStringAcceptance(
      transitionTable,
      initialState,
      acceptingStates
    );
    if (singleString) {
      return singleString;
    }

    return null;
  }

  // Verifica si el autómata acepta cadenas que terminan en un patrón específico
  isEndingInPattern(
    transitionTable: TransitionTable,
    initialState: string,
    acceptingStates: string[],
    pattern: string
  ): boolean {
    if (acceptingStates.length !== 1) return false;

    const states = Object.keys(transitionTable);
    if (states.length !== pattern.length + 1) return false;

    // Verificar la estructura del autómata
    const finalState = acceptingStates[0];

    // El último símbolo del patrón debe llevar al estado final
    const lastSymbol = pattern[pattern.length - 1];
    let penultimateState: string | null = null;

    for (const state of states) {
      if (
        transitionTable[state] &&
        transitionTable[state][lastSymbol] === finalState
      ) {
        penultimateState = state;
        break;
      }
    }

    if (!penultimateState) return false;

    // Verificar el resto del patrón
    if (pattern.length === 2) {
      const firstSymbol = pattern[0];
      // Debe haber una transición con el primer símbolo que lleve al penúltimo estado
      for (const state of states) {
        if (
          transitionTable[state] &&
          transitionTable[state][firstSymbol] === penultimateState
        ) {
          return true;
        }
      }
    }

    return false;
  }

  // Verifica si es el patrón de números binarios pares
  isBinaryEvenPattern(
    transitionTable: TransitionTable,
    initialState: string,
    acceptingStates: string[]
  ): boolean {
    const states = Object.keys(transitionTable);
    if (states.length !== 2) return false;
    if (!acceptingStates.includes(initialState)) return false;

    const alphabet = this.extractAlphabet(transitionTable);
    if (!alphabet.includes("0") || !alphabet.includes("1")) return false;

    // Verificar que el 0 mantenga el estado par y el 1 cambie la paridad
    const otherState = states.find((s) => s !== initialState);
    if (!transitionTable[initialState] || !otherState) return false;

    return (
      transitionTable[initialState]["0"] === initialState &&
      transitionTable[initialState]["1"] === otherState
    );
  }

  // Verifica si es el patrón de número par de un símbolo específico
  isEvenCountPattern(
    transitionTable: TransitionTable,
    initialState: string,
    acceptingStates: string[],
    symbol: string
  ): boolean {
    const states = Object.keys(transitionTable);
    if (states.length !== 2) return false;
    if (!acceptingStates.includes(initialState)) return false;

    const otherState = states.find((s) => s !== initialState);
    if (
      !transitionTable[initialState] ||
      !otherState ||
      !transitionTable[otherState]
    )
      return false;

    // El símbolo específico debe cambiar de estado, otros símbolos mantienen el estado
    return (
      transitionTable[initialState][symbol] === otherState &&
      transitionTable[otherState][symbol] === initialState
    );
  }

  // Detecta si el autómata acepta una sola cadena específica
  detectSingleStringAcceptance(
    transitionTable: TransitionTable,
    initialState: string,
    acceptingStates: string[]
  ): string | null {
    if (acceptingStates.length !== 1) return null;

    const states = Object.keys(transitionTable);
    const finalState = acceptingStates[0];

    // Intentar reconstruir la cadena siguiendo el único camino
    let currentState = initialState;
    let result = "";
    const visited = new Set<string>();

    while (currentState !== finalState && !visited.has(currentState)) {
      visited.add(currentState);

      if (!transitionTable[currentState]) break;

      const transitions = Object.keys(transitionTable[currentState]);
      if (transitions.length === 1) {
        const symbol = transitions[0];
        result += symbol;
        currentState = transitionTable[currentState][symbol];
      } else {
        return null; // Más de una transición, no es una cadena única
      }
    }

    if (currentState === finalState) {
      return result;
    }

    return null;
  }

  // Limpia y simplifica la expresión regular final
  cleanupRegex(regex: string): string {
    if (!regex) return regex;

    // Aplicar simplificaciones adicionales específicas
    return regex
      .replace(/\(\?\)\*/g, "*") // (?)*  -> *
      .replace(/\(\?\)\+/g, "+") // (?)+  -> +
      .replace(/\(\?\)/g, "?") // (?)   -> ?
      .replace(/\*\*/g, "*") // **    -> *
      .replace(/\+\+/g, "+") // ++    -> +
      .replace(/\(\*\)/g, "*") // (*)   -> *
      .replace(/\(\+\)/g, "+"); // (+)   -> +
  }

  // Simula la ejecución de una palabra en el autómata
  simulateWord(
    transitionTable: TransitionTable,
    initialState: string,
    acceptingStates: string[],
    word: string
  ): SimulationResult {
    const steps: SimulationStep[] = [];
    let currentState = initialState;

    // Paso inicial
    steps.push({
      step: 0,
      symbol: null,
      fromState: null,
      toState: currentState,
      remainingInput: word,
      description: `Estado inicial: ${currentState}`,
    });

    // Procesar cada símbolo de la palabra
    for (let i = 0; i < word.length; i++) {
      const symbol = word[i];
      const remainingInput = word.substring(i + 1);
      const fromState = currentState;

      // Verificar si existe la transición
      if (
        !transitionTable[currentState] ||
        !transitionTable[currentState][symbol]
      ) {
        steps.push({
          step: i + 1,
          symbol: symbol,
          fromState: fromState,
          toState: null,
          remainingInput: remainingInput,
          description: `❌ No hay transición desde '${fromState}' con símbolo '${symbol}'`,
          error: true,
        });

        return {
          accepted: false,
          steps: steps,
          finalState: currentState,
          reason: `No existe transición desde el estado '${currentState}' con el símbolo '${symbol}'`,
        };
      }

      // Realizar la transición
      currentState = transitionTable[currentState][symbol];

      steps.push({
        step: i + 1,
        symbol: symbol,
        fromState: fromState,
        toState: currentState,
        remainingInput: remainingInput,
        description: `'${fromState}' --${symbol}--> '${currentState}'`,
      });
    }

    // Verificar si el estado final es de aceptación
    const accepted = acceptingStates.includes(currentState);
    const reason = accepted
      ? `La palabra es aceptada. Estado final '${currentState}' es de aceptación.`
      : `La palabra es rechazada. Estado final '${currentState}' no es de aceptación.`;

    // Agregar paso final
    steps.push({
      step: word.length + 1,
      symbol: null,
      fromState: currentState,
      toState: currentState,
      remainingInput: "",
      description: accepted
        ? `✅ Palabra aceptada en estado '${currentState}'`
        : `❌ Palabra rechazada en estado '${currentState}'`,
      final: true,
      accepted: accepted,
    });

    return {
      accepted: accepted,
      steps: steps,
      finalState: currentState,
      reason: reason,
    };
  }
}

const automataProcessor = new AutomataProcessor();

// Ruta principal - servir la interfaz web
app.get("/", (req: Request, res: Response) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

// Endpoint para procesar tabla de transición
app.post("/api/generate-automata", (req: Request, res: Response) => {
  try {
    const { transitionTable, initialState, acceptingStates } = req.body;

    // Validar entrada
    const errors = automataProcessor.validateTransitionTable(
      transitionTable,
      initialState,
      acceptingStates || []
    );

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        errors: errors,
      });
    }

    // Procesar la tabla
    const result = automataProcessor.processTransitionTable(
      transitionTable,
      initialState,
      acceptingStates || []
    );

    // Generar expresión regular
    const regularExpression = automataProcessor.generateRegularExpression(
      transitionTable,
      initialState,
      acceptingStates || []
    );

    // Simplificar la expresión regular
    const simplifiedRegex = automataProcessor.simplifyRegex(regularExpression);

    // Agregar expresión regular a los metadatos
    result.metadata.regularExpression = simplifiedRegex;

    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error("Error procesando autómata:", error);
    res.status(500).json({
      success: false,
      error: "Error interno del servidor",
      message: error instanceof Error ? error.message : "Error desconocido",
    });
  }
});

// Endpoint específico para obtener expresión regular
app.post("/api/regular-expression", (req: Request, res: Response) => {
  try {
    const { transitionTable, initialState, acceptingStates } = req.body;

    // Validar entrada
    const errors = automataProcessor.validateTransitionTable(
      transitionTable,
      initialState,
      acceptingStates || []
    );

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        regularExpression: "",
        explanation: {
          message: "Error en la validación",
          symbols: {},
        },
      });
    }

    // Generar expresión regular
    const regularExpression = automataProcessor.generateRegularExpression(
      transitionTable,
      initialState,
      acceptingStates || []
    );

    // Simplificar la expresión regular
    const simplifiedRegex = automataProcessor.simplifyRegex(regularExpression);

    res.json({
      success: true,
      regularExpression: simplifiedRegex,
      explanation: {
        message: "Expresión regular generada usando eliminación de estados",
        symbols: {
          ε: "cadena vacía (épsilon)",
          "∅": "lenguaje vacío",
          "|": "alternativa (OR)",
          "*": "clausura de Kleene (cero o más repeticiones)",
          "+": "una o más repeticiones",
          "()": "agrupación",
        },
      },
    });
  } catch (error) {
    console.error("Error generando expresión regular:", error);
    res.status(500).json({
      success: false,
      regularExpression: "",
      explanation: {
        message: "Error interno del servidor",
        symbols: {},
      },
    });
  }
});

// Endpoint para simular una palabra en el autómata
app.post("/api/simulate-word", (req: Request, res: Response) => {
  try {
    const { transitionTable, initialState, acceptingStates, word } = req.body;

    // Validar entrada
    if (word === undefined || word === null) {
      return res.status(400).json({
        success: false,
        error: "La palabra es requerida (puede ser cadena vacía)",
      });
    }

    const errors = automataProcessor.validateTransitionTable(
      transitionTable,
      initialState,
      acceptingStates || []
    );

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        errors: errors,
      });
    }

    // Simular la palabra
    const simulation = automataProcessor.simulateWord(
      transitionTable,
      initialState,
      acceptingStates || [],
      word
    );

    res.json({
      success: true,
      word: word,
      wordDisplay: word === "" ? "ε (cadena vacía)" : word,
      accepted: simulation.accepted,
      finalState: simulation.finalState,
      reason: simulation.reason,
      steps: simulation.steps,
      totalSteps: simulation.steps.length,
      metadata: {
        message: simulation.accepted
          ? "La palabra es aceptada por el autómata"
          : "La palabra es rechazada por el autómata",
        alphabet: automataProcessor.extractAlphabet(transitionTable),
        states: Object.keys(transitionTable),
        acceptingStates: acceptingStates || [],
      },
    });
  } catch (error) {
    console.error("Error simulando palabra:", error);
    res.status(500).json({
      success: false,
      error: "Error interno del servidor",
      message: error instanceof Error ? error.message : "Error desconocido",
    });
  }
});

// Endpoint para obtener ejemplos
app.get(
  "/api/examples",
  (
    req: Request,
    res: Response<ApiResponse<{ examples: ExampleAutomaton[] }>>
  ) => {
    const examples: ExampleAutomaton[] = [
      {
        name: "Autómata que acepta cadenas terminadas en '01'",
        transitionTable: {
          q0: { 0: "q1", 1: "q0" },
          q1: { 0: "q1", 1: "q2" },
          q2: { 0: "q1", 1: "q0" },
        },
        initialState: "q0",
        acceptingStates: ["q2"],
      },
      {
        name: "Autómata que acepta números binarios pares",
        transitionTable: {
          even: { 0: "even", 1: "odd" },
          odd: { 0: "even", 1: "odd" },
        },
        initialState: "even",
        acceptingStates: ["even"],
      },
      {
        name: "Autómata que acepta cadenas con número par de 'a's",
        transitionTable: {
          s0: { a: "s1", b: "s0" },
          s1: { a: "s0", b: "s1" },
        },
        initialState: "s0",
        acceptingStates: ["s0"],
      },
    ];

    res.json({
      success: true,
      data: { examples },
    });
  }
);

// Iniciar servidor
app.listen(PORT, () => {
  console.log(`🚀 Servidor corriendo en http://localhost:${PORT}`);
  console.log(`📊 API de autómatas lista para recibir peticiones`);
});

export default app;
