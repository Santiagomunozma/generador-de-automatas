"use strict";
// =============================================================================
// VISUALIZADOR DE AUTÓMATAS - FRONTEND EN JAVASCRIPT
// =============================================================================
// Esta clase maneja toda la interfaz de usuario para crear, visualizar y
// simular autómatas finitos. Utiliza D3.js para la visualización gráfica.

class AutomataVisualizer {
  constructor() {
    // =======================================================================
    // INICIALIZACIÓN DE PROPIEDADES DE LA CLASE
    // =======================================================================

    // Referencias a elementos SVG de D3.js
    this.svg = null; // Elemento SVG principal donde se dibuja el autómata
    this.g = null; // Grupo principal dentro del SVG para organizar elementos
    this.zoom = null; // Objeto de zoom para hacer zoom in/out en la visualización
    this.simulation = null; // Simulación de fuerzas de D3 para posicionar nodos

    // Datos actuales del autómata
    this.currentData = null; // Datos del autómata actualmente visualizado
    this.currentAutomaton = null; // Información del autómata para simulación

    // Sistema de animación
    this.animationActive = false; // Estado de la animación
    this.animationInterval = null; // Intervalo de animación
    this.animationSpeed = 1500; // Velocidad de animación en ms
    this.animationStep = 0; // Paso actual de la animación
    this.animationPath = []; // Ruta de animación

    // Configuración visual del autómata
    this.config = {
      width: 800, // Ancho del área de visualización
      height: 500, // Alto del área de visualización
      nodeRadius: 30, // Radio de los círculos que representan estados
      linkDistance: 200, // Distancia entre nodos conectados (más espacio)
      chargeStrength: -300, // Fuerza de repulsión entre nodos (menos repulsión)
      collisionRadius: 80, // Radio para evitar que los nodos se superpongan (más espacio)
    };

    // Inicializar eventos y visualización al crear la instancia
    this.initializeEventListeners(); // Configurar todos los botones y eventos
    this.initializeVisualization(); // Crear el SVG y configurar D3.js
  }
  // =========================================================================
  // CONFIGURAR TODOS LOS EVENT LISTENERS (MANEJADORES DE EVENTOS)
  // =========================================================================
  // Esta función conecta todos los botones y elementos de la interfaz con
  // sus respectivas funciones de manejo
  initializeEventListeners() {
    // -----------------------------------------------------------------------
    // BOTÓN GENERAR AUTÓMATA
    // -----------------------------------------------------------------------
    const generateBtn = document.getElementById("generateBtn");
    if (generateBtn) {
      generateBtn.addEventListener("click", () => {
        this.generateAutomata(); // Llama a la función que genera el autómata
      });
    }

    // -----------------------------------------------------------------------
    // BOTÓN CARGAR EJEMPLOS
    // -----------------------------------------------------------------------
    const examplesBtn = document.getElementById("examplesBtn");
    if (examplesBtn) {
      examplesBtn.addEventListener("click", () => {
        this.loadExamples(); // Muestra modal con ejemplos predefinidos
      });
    }

    // -----------------------------------------------------------------------
    // BOTÓN LIMPIAR FORMULARIO
    // -----------------------------------------------------------------------
    const clearBtn = document.getElementById("clearBtn");
    if (clearBtn) {
      clearBtn.addEventListener("click", () => {
        this.clearForm(); // Limpia todos los campos y la visualización
      });
    }

    // -----------------------------------------------------------------------
    // CONTROLES DE ZOOM EN LA VISUALIZACIÓN
    // -----------------------------------------------------------------------
    const zoomInBtn = document.getElementById("zoomInBtn");
    if (zoomInBtn) {
      zoomInBtn.addEventListener("click", () => {
        this.zoomIn(); // Aumenta el zoom del autómata
      });
    }

    const zoomOutBtn = document.getElementById("zoomOutBtn");
    if (zoomOutBtn) {
      zoomOutBtn.addEventListener("click", () => {
        this.zoomOut(); // Disminuye el zoom del autómata
      });
    }

    const resetZoomBtn = document.getElementById("resetZoomBtn");
    if (resetZoomBtn) {
      resetZoomBtn.addEventListener("click", () => {
        this.resetZoom(); // Restaura el zoom a su nivel original
      });
    }

    // -----------------------------------------------------------------------
    // EJEMPLO POR DEFECTO AL CARGAR LA PÁGINA
    // -----------------------------------------------------------------------
    this.loadDefaultExample(); // Carga un ejemplo básico al inicio

    // -----------------------------------------------------------------------
    // BOTÓN COPIAR EXPRESIÓN REGULAR
    // -----------------------------------------------------------------------
    const copyRegexBtn = document.getElementById("copyRegexBtn");
    if (copyRegexBtn) {
      copyRegexBtn.addEventListener("click", () => {
        this.copyRegularExpression(); // Copia la expresión regular al portapapeles
      });
    }

    // -----------------------------------------------------------------------
    // CONTROLES DE COLOR PERSONALIZABLE
    // -----------------------------------------------------------------------
    // Cambiar color de estados normales
    const stateColorEl = document.getElementById("stateColor");
    if (stateColorEl) {
      stateColorEl.addEventListener("change", () => {
        // Re-dibuja el autómata con el nuevo color si hay datos cargados
        if (this.currentData) this.visualizeAutomata(this.currentData);
      });
    }

    // Cambiar color de transiciones (flechas)
    const transitionColorEl = document.getElementById("transitionColor");
    if (transitionColorEl) {
      transitionColorEl.addEventListener("change", () => {
        if (this.currentData) this.visualizeAutomata(this.currentData);
      });
    }

    // Cambiar color del estado inicial
    const initialStateColorEl = document.getElementById("initialStateColor");
    if (initialStateColorEl) {
      initialStateColorEl.addEventListener("change", () => {
        if (this.currentData) this.visualizeAutomata(this.currentData);
      });
    }

    // Cambiar color de estados de aceptación
    const acceptingStateColorEl = document.getElementById(
      "acceptingStateColor"
    );
    if (acceptingStateColorEl) {
      acceptingStateColorEl.addEventListener("change", () => {
        if (this.currentData) this.visualizeAutomata(this.currentData);
      });
    }

    // -----------------------------------------------------------------------
    // CONTROLES PARA SIMULACIÓN DE PALABRAS
    // -----------------------------------------------------------------------
    const simulateBtn = document.getElementById("simulateBtn");
    const wordInput = document.getElementById("wordInput");

    // Botón simular palabra
    if (simulateBtn) {
      simulateBtn.addEventListener("click", () => this.simulateWord());
    }

    // Input de palabra - simula al presionar Enter
    if (wordInput) {
      wordInput.addEventListener("keypress", (e) => {
        if (e.key === "Enter") {
          this.simulateWord(); // Simula la palabra ingresada
        }
      });
    }

    // -----------------------------------------------------------------------
    // CONTROLES PARA ANIMACIÓN DE TRANSICIONES
    // -----------------------------------------------------------------------
    const startAnimationBtn = document.getElementById("startAnimationBtn");
    const stopAnimationBtn = document.getElementById("stopAnimationBtn");

    // Botón iniciar animación
    if (startAnimationBtn) {
      startAnimationBtn.addEventListener("click", () => this.startAnimation());
    }

    // Botón detener animación
    if (stopAnimationBtn) {
      stopAnimationBtn.addEventListener("click", () => this.stopAnimation());
    }
  }
  // =========================================================================
  // INICIALIZAR EL ÁREA DE VISUALIZACIÓN CON D3.JS
  // =========================================================================
  // Configura el SVG y los elementos básicos necesarios para dibujar autómatas
  initializeVisualization() {
    // -----------------------------------------------------------------------
    // OBTENER CONTENEDOR Y LIMPIAR CONTENIDO ANTERIOR
    // -----------------------------------------------------------------------
    const container = document.getElementById("visualization");
    if (!container) return; // Si no existe el contenedor, salir
    container.innerHTML = ""; // Limpiar cualquier contenido previo

    // -----------------------------------------------------------------------
    // CONFIGURAR DIMENSIONES DEL ÁREA DE VISUALIZACIÓN
    // -----------------------------------------------------------------------
    const rect = container.getBoundingClientRect(); // Obtener tamaño del contenedor
    this.config.width = rect.width - 20; // Ancho menos margen
    this.config.height = rect.height - 20; // Alto menos margen

    // -----------------------------------------------------------------------
    // CREAR ELEMENTO SVG PRINCIPAL
    // -----------------------------------------------------------------------
    this.svg = d3
      .select("#visualization") // Seleccionar el contenedor HTML
      .append("svg") // Agregar elemento SVG
      .attr("width", this.config.width) // Establecer ancho
      .attr("height", this.config.height); // Establecer alto

    // -----------------------------------------------------------------------
    // CONFIGURAR FUNCIONALIDAD DE ZOOM
    // -----------------------------------------------------------------------
    this.zoom = d3
      .zoom() // Crear comportamiento de zoom
      .scaleExtent([0.1, 3]) // Límites de zoom: 0.1x a 3x
      .on("zoom", (event) => {
        // Función que se ejecuta al hacer zoom
        if (this.g) {
          // Aplicar transformación de zoom al grupo principal
          this.g.attr("transform", event.transform.toString());
        }
      });
    this.svg.call(this.zoom); // Aplicar zoom al SVG

    // -----------------------------------------------------------------------
    // CREAR GRUPO PRINCIPAL PARA ORGANIZAR ELEMENTOS
    // -----------------------------------------------------------------------
    this.g = this.svg.append("g"); // Grupo que contendrá todos los elementos del autómata

    // -----------------------------------------------------------------------
    // DEFINIR MARCADOR DE FLECHA PARA LAS TRANSICIONES
    // -----------------------------------------------------------------------
    this.svg
      .append("defs") // Sección de definiciones SVG
      .append("marker") // Crear marcador (flecha)
      .attr("id", "arrowhead") // ID para referenciar la flecha
      .attr("viewBox", "-0 -4 8 8") // Área visible del marcador (más pequeña)
      .attr("refX", 20) // Posición X de referencia (ajustada para mejor conexión)
      .attr("refY", 0) // Posición Y de referencia
      .attr("orient", "auto") // Orientación automática
      .attr("markerWidth", 6) // Ancho del marcador (más pequeño)
      .attr("markerHeight", 6) // Alto del marcador (más pequeño)
      .attr("xoverflow", "visible") // Permitir que se vea fuera del área
      .append("path") // Crear la forma de la flecha
      .attr("d", "M 0,-4 L 8,0 L 0,4") // Definir forma triangular (más pequeña)
      .attr("fill", "#6c757d") // Color gris
      .style("stroke", "none"); // Sin borde
  }
  // =========================================================================
  // GENERAR AUTÓMATA DESDE LOS DATOS DEL FORMULARIO
  // =========================================================================
  // Esta función toma los datos ingresados por el usuario y los envía al servidor
  // para generar la visualización del autómata
  async generateAutomata() {
    try {
      // -----------------------------------------------------------------------
      // OBTENER ELEMENTOS DEL FORMULARIO HTML
      // -----------------------------------------------------------------------
      const transitionTableEl = document.getElementById("transitionTable"); // Textarea con tabla JSON
      const initialStateEl = document.getElementById("initialState"); // Input con estado inicial
      const acceptingStatesEl = document.getElementById("acceptingStates"); // Input con estados de aceptación

      // Verificar que todos los elementos existen
      if (!transitionTableEl || !initialStateEl || !acceptingStatesEl) {
        this.showError("No se encontraron los elementos del formulario");
        return;
      }

      // -----------------------------------------------------------------------
      // EXTRAER VALORES DE LOS CAMPOS DEL FORMULARIO
      // -----------------------------------------------------------------------
      const transitionTableText = transitionTableEl.value.trim(); // Tabla de transición en texto
      const initialState = initialStateEl.value.trim(); // Estado inicial
      const acceptingStatesText = acceptingStatesEl.value.trim(); // Estados de aceptación separados por comas

      // -----------------------------------------------------------------------
      // VALIDAR QUE LOS CAMPOS OBLIGATORIOS NO ESTÉN VACÍOS
      // -----------------------------------------------------------------------
      if (!transitionTableText) {
        this.showError("Por favor, ingresa una tabla de transición");
        return;
      }
      if (!initialState) {
        this.showError("Por favor, especifica el estado inicial");
        return;
      }

      // -----------------------------------------------------------------------
      // PARSEAR LA TABLA DE TRANSICIÓN DESDE JSON
      // -----------------------------------------------------------------------
      let transitionTable;
      try {
        transitionTable = JSON.parse(transitionTableText); // Convertir texto JSON a objeto
      } catch (e) {
        const error = e;
        this.showError(
          "Error en el formato JSON de la tabla de transición: " + error.message
        );
        return;
      }

      // -----------------------------------------------------------------------
      // PARSEAR ESTADOS DE ACEPTACIÓN (SEPARADOS POR COMAS)
      // -----------------------------------------------------------------------
      const acceptingStates = acceptingStatesText
        ? acceptingStatesText
            .split(",") // Dividir por comas
            .map((s) => s.trim()) // Eliminar espacios en blanco
            .filter((s) => s) // Eliminar elementos vacíos
        : [];

      // -----------------------------------------------------------------------
      // ENVIAR PETICIÓN AL SERVIDOR PARA GENERAR EL AUTÓMATA
      // -----------------------------------------------------------------------
      const response = await fetch("/api/generate-automata", {
        method: "POST", // Método POST
        headers: {
          "Content-Type": "application/json", // Tipo de contenido JSON
        },
        body: JSON.stringify({
          // Convertir datos a JSON
          transitionTable, // Tabla de transición
          initialState, // Estado inicial
          acceptingStates, // Estados de aceptación
        }),
      });

      // -----------------------------------------------------------------------
      // PROCESAR RESPUESTA DEL SERVIDOR
      // -----------------------------------------------------------------------
      const result = await response.json();

      // Verificar que la respuesta es exitosa y contiene datos válidos
      if (
        result.success &&
        result.data &&
        result.data.nodes && // Nodos (estados) del autómata
        result.data.edges // Enlaces (transiciones) del autómata
      ) {
        // Guardar datos del autómata generado
        this.currentData = result.data;

        // Guardar información del autómata para simulación posterior
        this.currentAutomaton = {
          transitionTable,
          initialState,
          acceptingStates,
        };

        // Mostrar el autómata visualmente
        this.visualizeAutomata(result.data);

        // Mostrar información del autómata
        this.showAutomataInfo(result.data);

        // Mostrar expresión regular equivalente
        this.showRegularExpression(result.data.metadata);

        // Mostrar mensaje de éxito
        this.showSuccess("¡Autómata generado exitosamente!");

        // Activar visualización (mostrar área de dibujo)
        const visualizationEl = document.getElementById("visualization");
        if (visualizationEl) {
          visualizationEl.classList.add("active");
        }

        // Habilitar controles de animación
        this.updateAnimationControls(true);
      } else {
        // Mostrar errores del servidor
        const errorMessage = result.errors
          ? result.errors.join(", ")
          : "Error desconocido en la respuesta del servidor";
        this.showError("Errores encontrados: " + errorMessage);
      }
    } catch (error) {
      // Manejar errores de conexión o otros errores inesperados
      console.error("Error:", error);
      const errorMessage =
        error instanceof Error ? error.message : "Error desconocido";
      this.showError("Error de conexión con el servidor: " + errorMessage);
    }
  }
  // =========================================================================
  // VISUALIZAR EL AUTÓMATA EN EL SVG USANDO D3.JS
  // =========================================================================
  // Esta es la función principal que dibuja el autómata: nodos, enlaces, etiquetas
  // y configura la simulación de fuerzas para el posicionamiento
  visualizeAutomata(data) {
    // -----------------------------------------------------------------------
    // VERIFICAR QUE EL GRUPO SVG EXISTE
    // -----------------------------------------------------------------------
    if (!this.g) return; // Si no hay grupo SVG, no se puede dibujar

    // -----------------------------------------------------------------------
    // LIMPIAR VISUALIZACIÓN ANTERIOR
    // -----------------------------------------------------------------------
    this.g.selectAll("*").remove(); // Eliminar todos los elementos previos

    // -----------------------------------------------------------------------
    // EXTRAER DATOS DE NODOS Y ENLACES
    // -----------------------------------------------------------------------
    const { nodes, edges } = data; // Destructurar datos del autómata

    // -----------------------------------------------------------------------
    // VALIDAR QUE LOS DATOS SON CORRECTOS
    // -----------------------------------------------------------------------
    if (!nodes || !Array.isArray(nodes) || nodes.length === 0) {
      this.showError("No se encontraron nodos válidos en los datos");
      return;
    }
    if (!edges || !Array.isArray(edges)) {
      this.showError("No se encontraron enlaces válidos en los datos");
      return;
    }

    // -----------------------------------------------------------------------
    // OBTENER CONFIGURACIÓN DE COLORES PERSONALIZADOS
    // -----------------------------------------------------------------------
    const colorConfig = this.getColorConfig();

    // -----------------------------------------------------------------------
    // PREPARAR NODOS PARA D3.JS
    // -----------------------------------------------------------------------
    const validNodes = nodes.map((node) => ({
      ...node, // Copiar todas las propiedades del nodo
      // Asignar posiciones iniciales si no las tiene
      x: node.x || this.config.width / 2 + (Math.random() - 0.5) * 100,
      y: node.y || this.config.height / 2 + (Math.random() - 0.5) * 100,
    }));

    // -----------------------------------------------------------------------
    // AGRUPAR MÚLTIPLES TRANSICIONES ENTRE LOS MISMOS NODOS
    // -----------------------------------------------------------------------
    // Esto evita tener múltiples flechas entre los mismos estados
    const edgeGroups = new Map();
    edges.forEach((edge) => {
      // Verificar que el enlace es válido y conecta nodos existentes
      if (
        edge.from &&
        edge.to &&
        validNodes.find((n) => n.id === edge.from) &&
        validNodes.find((n) => n.id === edge.to)
      ) {
        const key = `${edge.from}-${edge.to}`; // Clave única para cada par de nodos
        if (!edgeGroups.has(key)) {
          edgeGroups.set(key, []); // Crear lista vacía si no existe
        }
        edgeGroups.get(key).push(edge.label); // Agregar símbolo a la lista
      }
    });

    // -----------------------------------------------------------------------
    // CREAR ENLACES AGRUPADOS CON ETIQUETAS COMBINADAS
    // -----------------------------------------------------------------------
    const validEdges = Array.from(edgeGroups.entries()).map(([key, labels]) => {
      const [from, to] = key.split("-"); // Separar IDs de nodos
      return {
        source: from, // Nodo origen
        target: to, // Nodo destino
        label: labels.join(", "), // Combinar múltiples símbolos con comas
      };
    });

    // Debug: mostrar datos procesados en consola
    console.log("Nodos válidos:", validNodes);
    console.log("Enlaces válidos:", validEdges);
    // -----------------------------------------------------------------------
    // CONFIGURAR SIMULACIÓN DE FUERZAS DE D3.JS PARA LAYOUT HORIZONTAL
    // -----------------------------------------------------------------------
    // La simulación de fuerzas posiciona automáticamente los nodos de manera
    // horizontal, evitando superposiciones y manteniendo distancias
    this.simulation = d3
      .forceSimulation(validNodes) // Crear simulación con los nodos
      .force(
        "link", // Fuerza de enlace: mantiene distancia entre nodos conectados
        d3
          .forceLink(validEdges) // Aplicar a los enlaces
          .id((d) => d.id) // Usar ID del nodo para identificar conexiones
          .distance(this.config.linkDistance) // Distancia deseada entre nodos
      )
      .force("charge", d3.forceManyBody().strength(this.config.chargeStrength)) // Fuerza de repulsión entre todos los nodos
      .force(
        "center", // Fuerza centrípeta: mantiene todo centrado horizontalmente
        d3.forceCenter(this.config.width / 2, this.config.height / 2)
      )
      .force(
        "collision", // Fuerza de colisión: evita que los nodos se superpongan
        d3.forceCollide().radius(this.config.collisionRadius)
      )
      .force(
        "x", // Fuerza horizontal: empuja los nodos hacia posiciones horizontales específicas
        d3
          .forceX(
            (d, i) =>
              100 +
              (i * (this.config.width - 200)) /
                Math.max(validNodes.length - 1, 1)
          )
          .strength(0.6)
      )
      .force(
        "y", // Fuerza vertical: mantiene los nodos centrados verticalmente
        d3.forceY(this.config.height / 2).strength(0.3)
      );

    // -----------------------------------------------------------------------
    // CREAR ENLACES (FLECHAS DE TRANSICIÓN)
    // -----------------------------------------------------------------------
    const link = this.g
      .append("g") // Crear grupo para enlaces
      .selectAll("path") // Seleccionar todos los paths (no existen aún)
      .data(validEdges) // Vincular datos de enlaces
      .enter() // Para cada nuevo enlace
      .append("path") // Crear elemento path SVG
      .attr("class", "link") // Clase CSS para estilos
      .attr("stroke", colorConfig.transitionColor) // Color de la flecha
      .attr("stroke-width", 2) // Grosor de la línea
      .attr("fill", "none") // Sin relleno (solo línea)
      .attr("marker-end", "url(#arrowhead)"); // Flecha al final

    // -----------------------------------------------------------------------
    // CREAR ETIQUETAS DE ENLACES (SÍMBOLOS DE TRANSICIÓN)
    // -----------------------------------------------------------------------
    const linkLabels = this.g
      .append("g") // Crear grupo para etiquetas
      .selectAll("g") // Seleccionar grupos (no existen aún)
      .data(validEdges) // Vincular datos de enlaces
      .enter() // Para cada nuevo enlace
      .append("g") // Crear grupo para cada etiqueta
      .attr("class", "link-label-group");

    // Crear fondo rectangular para las etiquetas (fondo blanco fuerte)
    linkLabels
      .append("rect") // Crear rectángulo de fondo
      .attr("class", "link-label-bg")
      .attr("width", (d) => Math.max(d.label.length * 8 + 16, 30)) // Ancho dinámico basado en texto
      .attr("height", 24) // Alto fijo
      .attr("x", (d) => -Math.max(d.label.length * 8 + 16, 30) / 2) // Centrar horizontalmente
      .attr("y", -12) // Centrar verticalmente
      .attr("rx", 4) // Esquinas redondeadas
      .attr("ry", 4)
      .style("fill", "white") // Fondo blanco sólido
      .style("stroke", "none") // Sin borde
      .style("stroke-width", 0)
      .style("opacity", 1) // Completamente opaco (sin transparencia)
      .style("outline", "none") // Sin outline
      .style("border", "none"); // Sin border

    // Crear texto de las etiquetas
    linkLabels
      .append("text") // Crear elemento de texto
      .attr("class", "link-label")
      .text((d) => d.label) // Contenido del texto (símbolos de transición)
      .attr("text-anchor", "middle") // Centrar texto horizontalmente
      .attr("dominant-baseline", "central") // Centrar texto verticalmente
      .style("font-size", "12px") // Tamaño de fuente
      .style("font-weight", "bold") // Texto en negrita
      .style("fill", "#333"); // Color del texto
    // -----------------------------------------------------------------------
    // CREAR NODOS (ESTADOS DEL AUTÓMATA)
    // -----------------------------------------------------------------------
    const node = this.g
      .append("g") // Crear grupo para nodos
      .selectAll("g") // Seleccionar grupos (no existen aún)
      .data(validNodes) // Vincular datos de nodos
      .enter() // Para cada nuevo nodo
      .append("g") // Crear grupo para cada nodo
      .attr("class", (d) => {
        // Asignar clases CSS según tipo de estado
        let classes = "node"; // Clase base para todos los nodos
        if (d.isInitial) classes += " initial"; // Si es estado inicial
        if (d.isAccepting) classes += " accepting"; // Si es estado de aceptación
        return classes;
      })
      .call(this.drag()); // Hacer los nodos arrastrables

    // -----------------------------------------------------------------------
    // ACTUALIZAR COLOR DEL MARCADOR DE FLECHA
    // -----------------------------------------------------------------------
    if (this.svg) {
      this.svg
        .select("#arrowhead path") // Seleccionar la flecha definida anteriormente
        .attr("fill", colorConfig.transitionColor); // Aplicar color personalizado
    }

    // -----------------------------------------------------------------------
    // CREAR CÍRCULOS DE NODOS
    // -----------------------------------------------------------------------
    node
      .append("circle") // Crear círculo para cada nodo
      .attr("r", this.config.nodeRadius) // Radio del círculo
      .attr("fill", (d) => {
        // Color de relleno según tipo de estado
        if (d.isInitial && d.isAccepting) return "#fd7e14"; // Naranja si es inicial y aceptación
        if (d.isInitial) return colorConfig.initialStateColor; // Verde si es inicial
        if (d.isAccepting) return colorConfig.acceptingStateColor; // Rojo si es aceptación
        return colorConfig.stateColor; // Color normal para estados regulares
      })
      .attr("stroke", (d) => {
        // Color del borde (mismo que relleno)
        if (d.isInitial && d.isAccepting) return "#fd7e14";
        if (d.isInitial) return colorConfig.initialStateColor;
        if (d.isAccepting) return colorConfig.acceptingStateColor;
        return colorConfig.stateColor;
      });

    // -----------------------------------------------------------------------
    // CREAR CÍRCULO DOBLE PARA ESTADOS DE ACEPTACIÓN
    // -----------------------------------------------------------------------
    // Los estados de aceptación tienen un círculo doble (convención estándar)
    node
      .filter((d) => d.isAccepting) // Solo para estados de aceptación
      .append("circle") // Crear segundo círculo
      .attr("r", 25) // Radio ligeramente menor
      .attr("fill", "none") // Sin relleno (solo borde)
      .attr(
        "stroke",
        (d) => (d.isInitial ? "#fd7e14" : colorConfig.acceptingStateColor) // Color del borde
      )
      .attr("stroke-width", 2); // Grosor del borde

    // -----------------------------------------------------------------------
    // CREAR ETIQUETAS DE NODOS (NOMBRES DE ESTADOS)
    // -----------------------------------------------------------------------
    node
      .append("text") // Crear texto para cada nodo
      .text((d) => d.label) // Contenido: nombre del estado
      .attr("fill", "white"); // Color blanco para contraste

    // -----------------------------------------------------------------------
    // CREAR FLECHA DE ENTRADA PARA ESTADO INICIAL (LAYOUT HORIZONTAL)
    // -----------------------------------------------------------------------
    const initialNode = validNodes.find((n) => n.isInitial); // Buscar estado inicial
    let initialArrow = null;
    if (initialNode) {
      initialArrow = this.g
        .append("path") // Crear línea de entrada
        .attr("d", "M -30 0 L -5 0") // Coordenadas de la línea
        .attr("stroke", colorConfig.initialStateColor) // Color verde
        .attr("stroke-width", 3) // Línea gruesa
        .attr("marker-end", "url(#arrowhead)"); // Flecha al final
    }
    // -----------------------------------------------------------------------
    // CONFIGURAR ACTUALIZACIÓN EN TIEMPO REAL DE POSICIONES
    // -----------------------------------------------------------------------
    // El evento "tick" se ejecuta en cada frame de la simulación de fuerzas
    // Aquí se actualizan las posiciones de todos los elementos visuales
    this.simulation.on("tick", () => {
      // ---------------------------------------------------------------------
      // ACTUALIZAR POSICIONES DE ENLACES (FLECHAS)
      // ---------------------------------------------------------------------
      link.attr("d", (d) => {
        const source = d.source; // Nodo origen del enlace
        const target = d.target; // Nodo destino del enlace

        // Verificar que ambos nodos tienen posiciones válidas
        if (
          !source ||
          !target ||
          source.x === undefined ||
          source.y === undefined ||
          target.x === undefined ||
          target.y === undefined
        ) {
          return ""; // Si no hay posiciones válidas, no dibujar
        }

        // -------------------------------------------------------------------
        // MANEJAR BUCLES (TRANSICIONES QUE VAN DEL MISMO NODO A SÍ MISMO)
        // -------------------------------------------------------------------
        if (source.id === target.id) {
          const nodeRadius = this.config.nodeRadius;
          const loopHeight = 80; // Altura del bucle arriba del nodo
          const loopWidth = 10; // Ancho del bucle

          // Crear un bucle arriba del nodo
          // Punto de inicio: arriba del nodo, hacia la derecha
          const startX = source.x + loopWidth;
          const startY = source.y - nodeRadius;

          // Punto de control para la curva (arriba del nodo)
          const controlX = source.x;
          const controlY = source.y - nodeRadius - loopHeight;

          // Punto final: arriba del nodo, hacia la izquierda
          const endX = source.x - loopWidth;
          const endY = source.y - nodeRadius;

          // Crear curva cuadrática que forma un arco arriba del nodo
          return `M ${startX} ${startY} Q ${controlX} ${controlY} ${endX} ${endY}`;
        }

        // -------------------------------------------------------------------
        // CALCULAR GEOMETRÍA DE ENLACES ENTRE NODOS DIFERENTES
        // -------------------------------------------------------------------
        const dx = target.x - source.x; // Diferencia en X
        const dy = target.y - source.y; // Diferencia en Y
        const distance = Math.sqrt(dx * dx + dy * dy); // Distancia euclidiana

        // Calcular puntos de conexión en el borde de los círculos (no desde el centro)
        const sourceRadius = this.config.nodeRadius;
        const targetRadius = this.config.nodeRadius;
        const sourceX = source.x + (dx / distance) * sourceRadius; // Punto de salida
        const sourceY = source.y + (dy / distance) * sourceRadius;
        const targetX = target.x - (dx / distance) * (targetRadius + 5); // Punto de llegada (ajustado para mejor conexión)
        const targetY = target.y - (dy / distance) * (targetRadius + 5);

        // -------------------------------------------------------------------
        // CREAR CURVA SUAVE PARA MEJOR ESTÉTICA
        // -------------------------------------------------------------------
        const midDistance = distance / 2; // Punto medio
        const curvature = Math.min(midDistance * 0.3, 50); // Curvatura limitada

        // Determinar dirección de la curva para evitar superposiciones
        const sweep = source.id < target.id ? 0 : 1; // Dirección basada en ID
        const midX = (source.x + target.x) / 2 + curvature * (sweep ? 1 : -1);
        const midY = (source.y + target.y) / 2 + curvature * (sweep ? -1 : 1);

        // Crear curva cuadrática SVG
        return `M ${sourceX} ${sourceY} Q ${midX} ${midY} ${targetX} ${targetY}`;
      });
      // ---------------------------------------------------------------------
      // ACTUALIZAR POSICIONES DE ETIQUETAS DE ENLACES
      // ---------------------------------------------------------------------
      linkLabels.attr("transform", (d) => {
        const source = d.source; // Nodo origen
        const target = d.target; // Nodo destino

        // Verificar posiciones válidas
        if (
          !source ||
          !target ||
          source.x === undefined ||
          source.y === undefined ||
          target.x === undefined ||
          target.y === undefined
        ) {
          return "translate(0, 0)"; // Posición por defecto si no hay datos
        }

        // -------------------------------------------------------------------
        // POSICIONAR ETIQUETA PARA BUCLES
        // -------------------------------------------------------------------
        if (source.id === target.id) {
          // Para bucles arriba del nodo, posicionar en la parte superior del arco
          return `translate(${source.x}, ${source.y - 110})`;
        }

        // -------------------------------------------------------------------
        // POSICIONAR ETIQUETA PARA ENLACES NORMALES
        // -------------------------------------------------------------------
        // Calcular punto medio de la curva (misma lógica que para el enlace)
        const distance = Math.sqrt(
          Math.pow(target.x - source.x, 2) + Math.pow(target.y - source.y, 2)
        );
        const midDistance = distance / 2;
        const curvature = Math.min(midDistance * 0.3, 50);
        const sweep = source.id < target.id ? 0 : 1;

        // Posición ligeramente ajustada para mejor legibilidad
        const x =
          (source.x + target.x) / 2 + curvature * 0.5 * (sweep ? 1 : -1);
        const y =
          (source.y + target.y) / 2 + curvature * 0.5 * (sweep ? -1 : 1);

        return `translate(${x}, ${y})`; // Aplicar transformación de posición
      });

      // ---------------------------------------------------------------------
      // ACTUALIZAR POSICIONES DE NODOS
      // ---------------------------------------------------------------------
      node.attr("transform", (d) => {
        // Verificar que el nodo tiene posición válida
        if (d.x === undefined || d.y === undefined) {
          return "translate(0, 0)"; // Posición por defecto
        }
        // Mover el nodo a su nueva posición calculada por la simulación
        return `translate(${d.x}, ${d.y})`;
      });

      // ---------------------------------------------------------------------
      // ACTUALIZAR POSICIÓN DE FLECHA DE ENTRADA (ESTADO INICIAL - HORIZONTAL)
      // ---------------------------------------------------------------------
      if (
        initialArrow &&
        initialNode &&
        initialNode.x !== undefined &&
        initialNode.y !== undefined
      ) {
        // Mover la flecha para que apunte al estado inicial desde la izquierda
        initialArrow.attr(
          "transform",
          `translate(${initialNode.x - 35}, ${initialNode.y})`
        );
      }
    });
  }
  // =========================================================================
  // CONFIGURAR COMPORTAMIENTO DE ARRASTRAR NODOS
  // =========================================================================
  // Esta función crea el comportamiento de arrastre para que los usuarios
  // puedan mover los nodos del autómata con el mouse
  drag() {
    return d3
      .drag() // Crear comportamiento de arrastre
      .on("start", (event, d) => {
        // Cuando se inicia el arrastre
        // Reiniciar simulación con energía para suavizar el movimiento
        if (!event.active && this.simulation) {
          this.simulation.alphaTarget(0.3).restart();
        }
        // Fijar posición inicial del nodo
        d.fx = d.x; // Posición X fija
        d.fy = d.y; // Posición Y fija
      })
      .on("drag", (event, d) => {
        // Durante el arrastre
        // Actualizar posición fija del nodo con la posición del mouse
        d.fx = event.x;
        d.fy = event.y;
      })
      .on("end", (event, d) => {
        // Cuando termina el arrastre
        // Detener la simulación gradualmente
        if (!event.active && this.simulation) {
          this.simulation.alphaTarget(0); // Reducir energía gradualmente
        }
        // Liberar posición fija para que la simulación tome control
        d.fx = null;
        d.fy = null;
      });
  }
  // =========================================================================
  // CARGAR EJEMPLOS DESDE EL SERVIDOR
  // =========================================================================
  // Obtiene una lista de ejemplos predefinidos de autómatas desde la API
  async loadExamples() {
    try {
      // Solicitar ejemplos al servidor
      const response = await fetch("/api/examples");
      const result = await response.json();

      // Verificar que la respuesta es exitosa
      if (result.success && result.data) {
        this.showExamplesModal(result.data.examples); // Mostrar modal con ejemplos
      } else {
        this.showError("Error cargando ejemplos");
      }
    } catch (error) {
      // Manejar errores de conexión
      const errorMessage =
        error instanceof Error ? error.message : "Error desconocido";
      this.showError("Error de conexión: " + errorMessage);
    }
  }
  showExamplesModal(examples) {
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
  loadExample(example) {
    const transitionTableEl = document.getElementById("transitionTable");
    const initialStateEl = document.getElementById("initialState");
    const acceptingStatesEl = document.getElementById("acceptingStates");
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
  loadDefaultExample() {
    const defaultExample = {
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
  clearForm() {
    const transitionTableEl = document.getElementById("transitionTable");
    const initialStateEl = document.getElementById("initialState");
    const acceptingStatesEl = document.getElementById("acceptingStates");
    const errorArea = document.getElementById("errorArea");
    const automataInfo = document.getElementById("automataInfo");
    const regularExpressionInfo = document.getElementById(
      "regularExpressionInfo"
    );
    const copyRegexBtn = document.getElementById("copyRegexBtn");
    const visualization = document.getElementById("visualization");
    const wordInput = document.getElementById("wordInput");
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

    // Detener animación y deshabilitar controles
    this.stopAnimation();
    this.updateAnimationControls(false);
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
  showError(message) {
    const errorArea = document.getElementById("errorArea");
    if (errorArea) {
      errorArea.innerHTML = `
        <div class="error-message">
          <strong>❌ Error:</strong> ${message}
        </div>
      `;
    }
  }
  showSuccess(message) {
    const errorArea = document.getElementById("errorArea");
    if (errorArea) {
      errorArea.innerHTML = `
        <div class="success-message">
          <strong>✅ Éxito:</strong> ${message}
        </div>
      `;
    }
  }
  showAutomataInfo(data) {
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
  zoomIn() {
    if (this.svg && this.zoom) {
      this.svg.transition().call(this.zoom.scaleBy, 1.5);
    }
  }
  zoomOut() {
    if (this.svg && this.zoom) {
      this.svg.transition().call(this.zoom.scaleBy, 1 / 1.5);
    }
  }
  resetZoom() {
    if (this.svg && this.zoom) {
      this.svg.transition().call(this.zoom.transform, d3.zoomIdentity);
    }
  }
  showRegularExpression(metadata) {
    const regexDiv = document.getElementById("regularExpressionInfo");
    const copyBtn = document.getElementById("copyRegexBtn");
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
  copyRegularExpression() {
    const copyBtn = document.getElementById("copyRegexBtn");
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
  fallbackCopyText(text) {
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
  showTemporaryMessage(button, message) {
    const originalText = button.innerHTML;
    button.innerHTML = message;
    button.disabled = true;
    setTimeout(() => {
      button.innerHTML = originalText;
      button.disabled = false;
    }, 2000);
  }
  // =========================================================================
  // SIMULAR UNA PALABRA EN EL AUTÓMATA ACTUAL
  // =========================================================================
  // Esta función toma una palabra ingresada por el usuario y simula paso a paso
  // cómo el autómata procesa esa palabra para determinar si la acepta o rechaza
  async simulateWord() {
    // -----------------------------------------------------------------------
    // OBTENER ELEMENTOS DE LA INTERFAZ
    // -----------------------------------------------------------------------
    const wordInput = document.getElementById("wordInput"); // Campo de entrada de palabra
    const simulationResult = document.getElementById("simulationResult"); // Área de resultados
    const simulateBtn = document.getElementById("simulateBtn"); // Botón de simulación

    // Verificar que todos los elementos existen
    if (!wordInput || !simulationResult || !simulateBtn) return;

    // -----------------------------------------------------------------------
    // OBTENER Y VALIDAR LA PALABRA INGRESADA
    // -----------------------------------------------------------------------
    const word = wordInput.value; // Obtener palabra del campo de entrada

    // Verificar que hay un autómata cargado para simular
    if (!this.currentAutomaton) {
      this.showError("Primero debes generar un autómata");
      return;
    }

    // -----------------------------------------------------------------------
    // MOSTRAR ESTADO DE CARGA EN LA INTERFAZ
    // -----------------------------------------------------------------------
    simulateBtn.disabled = true; // Deshabilitar botón
    simulateBtn.innerHTML = "⏳ Simulando..."; // Cambiar texto del botón

    try {
      // -----------------------------------------------------------------------
      // ENVIAR PETICIÓN AL SERVIDOR PARA SIMULAR
      // -----------------------------------------------------------------------
      const response = await fetch("/api/simulate-word", {
        method: "POST", // Método POST
        headers: {
          "Content-Type": "application/json", // Tipo de contenido JSON
        },
        body: JSON.stringify({
          // Datos a enviar
          ...this.currentAutomaton, // Datos del autómata actual
          word: word, // Palabra a simular
        }),
      });

      // -----------------------------------------------------------------------
      // PROCESAR RESULTADO DE LA SIMULACIÓN
      // -----------------------------------------------------------------------
      const result = await response.json();

      if (result.success) {
        // Simulación exitosa - mostrar resultados
        this.showSimulationResult(result);
        simulationResult.style.display = "block"; // Mostrar área de resultados
      } else {
        // Error en la simulación
        this.showError("Error en la simulación");
        simulationResult.style.display = "none"; // Ocultar área de resultados
      }
    } catch (error) {
      // -----------------------------------------------------------------------
      // MANEJAR ERRORES DE CONEXIÓN
      // -----------------------------------------------------------------------
      console.error("Error:", error);
      const errorMessage =
        error instanceof Error ? error.message : "Error desconocido";
      this.showError("Error de conexión con el servidor: " + errorMessage);
      simulationResult.style.display = "none"; // Ocultar resultados
    } finally {
      // -----------------------------------------------------------------------
      // RESTAURAR ESTADO DEL BOTÓN
      // -----------------------------------------------------------------------
      simulateBtn.disabled = false; // Rehabilitar botón
      simulateBtn.innerHTML = "▶️ Simular"; // Restaurar texto original
    }
  }
  // Mostrar el resultado de la simulación
  showSimulationResult(result) {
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
  // =========================================================================
  // OBTENER CONFIGURACIÓN DE COLORES PERSONALIZADOS
  // =========================================================================
  // Esta función lee los valores de los controles de color de la interfaz
  // y devuelve un objeto con los colores actuales para usar en la visualización
  getColorConfig() {
    // Obtener referencias a los elementos de color
    const stateColorEl = document.getElementById("stateColor"); // Color de estados normales
    const transitionColorEl = document.getElementById("transitionColor"); // Color de transiciones
    const initialStateColorEl = document.getElementById("initialStateColor"); // Color de estado inicial
    const acceptingStateColorEl = document.getElementById(
      "acceptingStateColor"
    ); // Color de estados de aceptación

    // Devolver objeto con colores actuales o valores por defecto
    return {
      stateColor: stateColorEl ? stateColorEl.value : "#6c757d", // Gris por defecto
      transitionColor: transitionColorEl ? transitionColorEl.value : "#0d6efd", // Azul por defecto
      initialStateColor: initialStateColorEl
        ? initialStateColorEl.value
        : "#28a745", // Verde por defecto
      acceptingStateColor: acceptingStateColorEl
        ? acceptingStateColorEl.value
        : "#dc3545", // Rojo por defecto
    };
  }

  // =========================================================================
  // SISTEMA DE ANIMACIÓN DE TRANSICIONES
  // =========================================================================

  // Actualizar estado de los controles de animación
  updateAnimationControls(enabled) {
    const startBtn = document.getElementById("startAnimationBtn");
    const stopBtn = document.getElementById("stopAnimationBtn");

    if (startBtn) startBtn.disabled = !enabled || this.animationActive;
    if (stopBtn) stopBtn.disabled = !enabled || !this.animationActive;
  }

  // Iniciar animación de transiciones
  startAnimation() {
    if (!this.currentData || this.animationActive) return;

    this.animationActive = true;
    this.animationStep = 0;
    this.updateAnimationControls(true);

    // Esperar a que la simulación termine de posicionar los nodos
    if (this.simulation) {
      // Forzar el final de la simulación si está activa
      this.simulation.stop();

      // Iniciar la animación después de un breve delay
      setTimeout(() => {
        this.startAnimationInternal();
      }, 100);
    } else {
      this.startAnimationInternal();
    }
  }

  // Iniciar animación internamente (después de posicionar nodos)
  startAnimationInternal() {
    // Crear ruta de animación basada en las transiciones disponibles
    this.createAnimationPath();

    // Crear elemento de animación (círculo que se mueve)
    this.createAnimationElement();

    // Iniciar el ciclo de animación
    this.animationInterval = setInterval(() => {
      this.animateStep();
    }, this.animationSpeed);
  }

  // Detener animación
  stopAnimation() {
    this.animationActive = false;
    if (this.animationInterval) {
      clearInterval(this.animationInterval);
      this.animationInterval = null;
    }

    // Remover elemento de animación
    if (this.g) {
      this.g.selectAll(".animation-element").remove();
    }

    this.updateAnimationControls(this.currentData !== null);
  }

  // Crear ruta de animación
  createAnimationPath() {
    if (!this.currentData) return;

    this.animationPath = [];
    const { edges } = this.currentData;

    // Obtener los nodos actuales con sus posiciones
    const currentNodes = this.simulation
      ? this.simulation.nodes()
      : this.currentData.nodes;

    // Crear secuencia de transiciones
    edges.forEach((edge, index) => {
      const sourceNode = currentNodes.find((n) => n.id === edge.from);
      const targetNode = currentNodes.find((n) => n.id === edge.to);

      if (
        sourceNode &&
        targetNode &&
        sourceNode.x !== undefined &&
        sourceNode.y !== undefined &&
        targetNode.x !== undefined &&
        targetNode.y !== undefined
      ) {
        this.animationPath.push({
          from: sourceNode,
          to: targetNode,
          label: edge.label,
          index: index,
        });
      }
    });
  }

  // Crear elemento de animación
  createAnimationElement() {
    if (!this.g) return;

    // Remover elemento anterior si existe
    this.g.selectAll(".animation-element").remove();

    // Crear círculo de animación
    this.animationCircle = this.g
      .append("circle")
      .attr("class", "animation-element")
      .attr("r", 8)
      .attr("fill", "#ff6b35")
      .attr("stroke", "white")
      .attr("stroke-width", 2)
      .style("opacity", 0);

    // Crear etiqueta de animación
    this.animationLabel = this.g
      .append("text")
      .attr("class", "animation-element")
      .attr("text-anchor", "middle")
      .attr("dominant-baseline", "central")
      .style("font-size", "10px")
      .style("font-weight", "bold")
      .style("fill", "white")
      .style("opacity", 0);
  }

  // Ejecutar un paso de la animación
  animateStep() {
    if (!this.animationPath.length || !this.animationCircle) return;

    const currentTransition = this.animationPath[this.animationStep];

    // Animar movimiento del círculo
    this.animateTransition(currentTransition);

    // Avanzar al siguiente paso
    this.animationStep = (this.animationStep + 1) % this.animationPath.length;
  }

  // Animar una transición específica
  animateTransition(transition) {
    if (!this.animationCircle || !this.animationLabel) return;

    const { from, to, label } = transition;

    // Verificar que los nodos tienen coordenadas válidas
    if (!from.x || !from.y || !to.x || !to.y) {
      console.log("Nodos sin coordenadas válidas:", { from, to });
      return;
    }

    // Calcular puntos de la línea
    const pathData = this.calculateTransitionPath(from, to);

    // Mostrar elementos de animación
    this.animationCircle.style("opacity", 1);
    this.animationLabel.style("opacity", 1).text(label);

    // Posicionar inicialmente en el punto de inicio
    const startPoint = this.getPointOnPath(pathData, 0);
    this.animationCircle.attr(
      "transform",
      `translate(${startPoint.x}, ${startPoint.y})`
    );
    this.animationLabel.attr(
      "transform",
      `translate(${startPoint.x}, ${startPoint.y - 20})`
    );

    // Animar movimiento a lo largo de la línea
    this.animationCircle
      .transition()
      .duration(this.animationSpeed)
      .ease(d3.easeLinear)
      .attrTween("transform", () => {
        return (t) => {
          const point = this.getPointOnPath(pathData, t);
          return `translate(${point.x}, ${point.y})`;
        };
      });

    // Animar etiqueta
    this.animationLabel
      .transition()
      .duration(this.animationSpeed)
      .ease(d3.easeLinear)
      .attrTween("transform", () => {
        return (t) => {
          const point = this.getPointOnPath(pathData, t);
          return `translate(${point.x}, ${point.y - 20})`;
        };
      });
  }

  // Calcular la ruta de una transición
  calculateTransitionPath(from, to) {
    if (from.id === to.id) {
      // Bucle
      const nodeRadius = this.config.nodeRadius;
      const loopHeight = 80;
      const loopWidth = 10;

      return {
        type: "loop",
        startX: from.x + loopWidth,
        startY: from.y - nodeRadius,
        controlX: from.x,
        controlY: from.y - nodeRadius - loopHeight,
        endX: from.x - loopWidth,
        endY: from.y - nodeRadius,
      };
    } else {
      // Transición normal
      const dx = to.x - from.x;
      const dy = to.y - from.y;
      const distance = Math.sqrt(dx * dx + dy * dy);

      const sourceRadius = this.config.nodeRadius;
      const targetRadius = this.config.nodeRadius;
      const sourceX = from.x + (dx / distance) * sourceRadius;
      const sourceY = from.y + (dy / distance) * sourceRadius;
      const targetX = to.x - (dx / distance) * (targetRadius + 5);
      const targetY = to.y - (dy / distance) * (targetRadius + 5);

      const midDistance = distance / 2;
      const curvature = Math.min(midDistance * 0.3, 50);
      const sweep = from.id < to.id ? 0 : 1;
      const midX = (from.x + to.x) / 2 + curvature * (sweep ? 1 : -1);
      const midY = (from.y + to.y) / 2 + curvature * (sweep ? -1 : 1);

      return {
        type: "curve",
        startX: sourceX,
        startY: sourceY,
        controlX: midX,
        controlY: midY,
        endX: targetX,
        endY: targetY,
      };
    }
  }

  // Obtener punto en la ruta según el progreso
  getPointOnPath(pathData, t) {
    if (pathData.type === "loop") {
      // Curva cuadrática para bucle
      const x =
        Math.pow(1 - t, 2) * pathData.startX +
        2 * (1 - t) * t * pathData.controlX +
        Math.pow(t, 2) * pathData.endX;
      const y =
        Math.pow(1 - t, 2) * pathData.startY +
        2 * (1 - t) * t * pathData.controlY +
        Math.pow(t, 2) * pathData.endY;
      return { x, y };
    } else {
      // Curva cuadrática para transición normal
      const x =
        Math.pow(1 - t, 2) * pathData.startX +
        2 * (1 - t) * t * pathData.controlX +
        Math.pow(t, 2) * pathData.endX;
      const y =
        Math.pow(1 - t, 2) * pathData.startY +
        2 * (1 - t) * t * pathData.controlY +
        Math.pow(t, 2) * pathData.endY;
      return { x, y };
    }
  }
}

// =============================================================================
// INICIALIZACIÓN DE LA APLICACIÓN
// =============================================================================
// Crear una instancia del visualizador cuando el DOM esté completamente cargado
// Esto asegura que todos los elementos HTML estén disponibles antes de inicializar
document.addEventListener("DOMContentLoaded", () => {
  new AutomataVisualizer(); // Crear nueva instancia de la clase principal
});
//# sourceMappingURL=script.js.map
