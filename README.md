# 🤖 Visualizador de Autómatas Finitos

Una aplicación web que convierte tablas de transición de estados en diagramas interactivos de autómatas finitos.

## 🔄 Conversión a TypeScript

Este proyecto ha sido completamente convertido de JavaScript a TypeScript, incluyendo:

- ✅ Servidor Express con tipado completo
- ✅ Frontend con tipos para D3.js
- ✅ Definiciones de tipos personalizadas
- ✅ Configuración de TypeScript optimizada
- ✅ Scripts de compilación y desarrollo

## ✨ Características

- 📝 **Interfaz intuitiva** para ingresar tablas de transición en formato JSON
- 🎨 **Visualización interactiva** con D3.js
- 🔍 **Controles de zoom** y navegación
- 📚 **Ejemplos predefinidos** para aprender
- ✅ **Validación automática** de la entrada
- 📊 **Información detallada** del autómata generado
- 🎯 **Arrastrar y soltar** nodos para reorganizar el diagrama

## 🚀 Instalación y Uso

### Prerrequisitos

- Node.js (versión 14 o superior)
- npm

### Pasos de instalación

1. **Clonar o descargar el proyecto**

   ```bash
   cd compiladores-tarea-15
   ```

2. **Instalar dependencias**

   ```bash
   npm install
   ```

3. **Ejecutar la aplicación**

   **Desarrollo (TypeScript directo):**

   ```bash
   npm run dev
   ```

   **Compilación y producción:**

   ```bash
   npm run build
   npm start
   ```

   **Desarrollo directo con ts-node:**

   ```bash
   npm run start:ts
   ```

4. **Abrir en el navegador**
   ```
   http://localhost:3000
   ```

## 📖 Formato de Entrada

### Tabla de Transición

La tabla debe estar en formato JSON con la siguiente estructura:

```json
{
  "estado1": {
    "símbolo1": "estado_destino1",
    "símbolo2": "estado_destino2"
  },
  "estado2": {
    "símbolo1": "estado_destino3",
    "símbolo2": "estado_destino4"
  }
}
```

### Ejemplo Completo

```json
{
  "q0": { "0": "q1", "1": "q0" },
  "q1": { "0": "q1", "1": "q2" },
  "q2": { "0": "q1", "1": "q0" }
}
```

- **Estado inicial**: `q0`
- **Estados de aceptación**: `q2`

Este autómata acepta cadenas binarias que terminan en "01".

## 🎯 Ejemplos Incluidos

1. **Cadenas terminadas en '01'**: Autómata que acepta cadenas binarias terminadas en "01"
2. **Números binarios pares**: Autómata que acepta números binarios con valor par
3. **Número par de 'a's**: Autómata que acepta cadenas con número par de caracteres 'a'

## 🔧 API Endpoints

### `POST /api/generate-automata`

Genera un autómata a partir de una tabla de transición.

**Entrada:**

```json
{
  "transitionTable": { ... },
  "initialState": "q0",
  "acceptingStates": ["q2"]
}
```

**Salida:**

```json
{
  "success": true,
  "data": {
    "nodes": [...],
    "edges": [...],
    "metadata": { ... }
  }
}
```

### `GET /api/examples`

Obtiene ejemplos predefinidos de autómatas.

## 🎨 Características Visuales

- **Estados iniciales**: Círculo verde con flecha de entrada
- **Estados de aceptación**: Círculo rojo con doble borde
- **Estados inicial y de aceptación**: Círculo naranja
- **Transiciones**: Flechas curvas con etiquetas
- **Interactividad**: Arrastrar nodos, zoom, hover effects

## 🛠️ Tecnologías Utilizadas

- **Backend**: Node.js + Express + **TypeScript**
- **Frontend**: HTML5 + CSS3 + **TypeScript**
- **Visualización**: D3.js v7 (con tipos TypeScript)
- **UI Framework**: Bootstrap 5
- **Estilos**: CSS personalizado con animaciones
- **Compilación**: TypeScript Compiler (tsc)
- **Desarrollo**: ts-node + nodemon

## 📁 Estructura del Proyecto

```
├── src/
│   └── types/
│       ├── automata.ts      # Tipos para autómatas y API
│       └── frontend.ts      # Tipos específicos del frontend
├── public/
│   ├── index.html          # Interfaz principal
│   ├── script.ts           # Lógica frontend (TypeScript)
│   ├── script.js           # Lógica frontend compilada
│   └── styles.css          # Estilos personalizados
├── dist/                   # Archivos TypeScript compilados
├── server.ts              # Servidor Express (TypeScript)
├── tsconfig.json          # Configuración TypeScript
├── package.json           # Configuración de npm
└── README.md              # Este archivo
```

## 🔧 Scripts Disponibles

- `npm run build` - Compila TypeScript a JavaScript y copia el frontend
- `npm run build:watch` - Compilación en modo watch
- `npm run copy-frontend` - Copia el script compilado a la carpeta public
- `npm run start` - Ejecuta el servidor compilado
- `npm run start:ts` - Ejecuta directamente con ts-node
- `npm run dev` - Desarrollo con recarga automática (TypeScript)
- `npm run clean` - Limpia el directorio dist

## 📝 Tipos TypeScript

### Tipos principales definidos:

- `TransitionTable` - Tabla de transiciones del autómata
- `AutomataData` - Datos completos del autómata
- `SimulationResult` - Resultado de simulación de palabras
- `D3Node` y `D3Edge` - Tipos para visualización D3.js
- Interfaces para todas las respuestas de API

### Beneficios de TypeScript:

- 🔍 Detección de errores en tiempo de compilación
- 📝 IntelliSense y autocompletado mejorado
- 🛡️ Mayor seguridad de tipos
- 📖 Mejor documentación del código
- 🔧 Refactoring más seguro

## 🔍 Validaciones

- Formato JSON válido en la tabla de transición
- Existencia del estado inicial en la tabla
- Existencia de todos los estados de aceptación en la tabla
- Estructura correcta de la tabla de transición

## 🎓 Uso Académico

Esta herramienta es ideal para:

- **Cursos de compiladores** y teoría de autómatas
- **Visualización educativa** de conceptos teóricos
- **Prototipado rápido** de autómatas finitos
- **Verificación visual** de diseños de autómatas

## 🤝 Contribuciones

Las contribuciones son bienvenidas. Para cambios importantes:

1. Fork del proyecto
2. Crear una rama para la característica
3. Commit de los cambios
4. Push a la rama
5. Abrir un Pull Request

## 📝 Licencia

MIT License - ver archivo LICENSE para detalles.

## 👨‍💻 Autor

Desarrollado para el curso de Compiladores por Santiago Muñoz.

---

¡Disfruta visualizando tus autómatas! 🚀
