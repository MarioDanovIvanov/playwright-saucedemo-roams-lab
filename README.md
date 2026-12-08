# Automatización E2E de compra en Sauce Demo con Playwright

## Resumen

<!-- Escribe aquí el resumen del proyecto -->

Este repositorio contiene la tarea 3 de la prueba práctica de Business Quality Engineer: la automatización de escenarios de compra críticos en [saucedemo.com](https://www.saucedemo.com/) con [Playwright](https://playwright.dev/).

| Escenario | Tipo | Fichero |
|---|---|---|
| Compra completa con importe correcto | Positivo | [tests/compra-ok.spec.js](tests/compra-ok.spec.js) |
| Compra sin código postal | Negativo | [tests/compra-sin-cp.spec.js](tests/compra-sin-cp.spec.js) |

**Compra completa con importe correcto.** El test inicia sesión con `standard_user`, añade 2 productos y comprueba el carrito. Después rellena los datos del cliente y, en el resumen, verifica que el subtotal es la suma de los precios y que el total es el subtotal más los impuestos. Al final confirma la compra y comprueba el mensaje de confirmación y que el carrito ha quedado vacío.

**Compra incompleta sin codigo postal.** El test inicia sesión con `standard_user`, añade 1 producto y comprueba el carrito. Después rellena los datos del cliente pero deja vacio el codigo postal. Se comprueba que aparece el error "Postal Code is required", que la aplicacion no avanza al resumen de compra y que el producto sigue en el carrito.

Este escenario protege lo más importante para el negocio: que el cliente pueda comprar y que pague exactamente lo que ha elegido.

## Tutorial para ejecutarlo

### Requisitos

- [Node.js](https://nodejs.org/) en versión LTS (incluye `npm`)
- Git

### Instalación

```bash
git clone https://github.com/MarioDanovIvanov/playwright-saucedemo-roams-lab.git playwright-saucedemo
cd playwright-saucedemo
npm install
npx playwright install
```

- El último argumento de `git clone` indica el nombre de la carpeta donde se descarga el proyecto (`playwright-saucedemo`).
- `npm install` instala Playwright y las dependencias del proyecto.
- `npx playwright install` descarga los navegadores que usa Playwright: Chromium, Firefox y WebKit.

Todos los comandos siguientes se ejecutan desde la carpeta `playwright-saucedemo`.

### Ejecución

```bash
# Ejecutar los 2 escenarios en los 3 navegadores
npx playwright test tests/compra-ok.spec.js tests/compra-sin-cp.spec.js

# Ejecutar solo el escenario negativo
npx playwright test tests/compra-sin-cp.spec.js

# Ejecutar solo en Chromium
npx playwright test tests/compra-ok.spec.js --project=chromium

# Ver el navegador mientras se ejecuta
npx playwright test tests/compra-ok.spec.js --project=chromium --headed

# Modo interactivo, paso a paso
npx playwright test --ui
```

### Ver el informe

Al terminar se genera un informe HTML en `playwright-report/`. Para abrirlo:

```bash
npx playwright show-report
```

## Uso de IA

He usado **Claude** (Claude Code, dentro de VS Code) como asistente durante el desarrollo:

- **Contexto:** le pasé el enunciado de la prueba y le describí los escenarios paso a paso: login, añadir productos, comprobar el carrito y las acciones especificas de cada escenario: 
    - Rellenar los datos, verificar los importes, finalizar y comprobar que el carrito queda vacío en     elprimero.
    - Oviar el codigo postal al rellenar los datos y comprobar que la venta no ha procedido.
- **Generación del test:** la IA propuso la estructura de los tests y los selectores basados en los atributos `data-test` de la web. También propuso convertir los importes a céntimos para compararlos sin errores de decimales.
- **Ejecución y verificación:** la IA ejecutó el test en Chromium, Firefox y WebKit para confirmar que pasaba en los tres navegadores.

## Correcciones

- **Configuración global → fichero autocontenido.** La IA propuso añadir `baseURL` y `testIdAttribute` en `playwright.config.js`. Lo rechacé: preferí dejarlo todo en un único fichero (`compra-ok.spec.js`) para que el escenario se entienda y se pueda revisar sin abrir otros archivos. La configuración pasó al propio test con `test.use({ testIdAttribute: 'data-test' })`.
- **Errores de tipos con `@ts-check`.** El primer código generado daba errores de tipos implícitos (`any`) en el editor. Se corrigieron añadiendo anotaciones JSDoc (`@param`, `@type`).
- **Conflicto de nombres.** La constante `URL` chocaba con el objeto global `URL` de JavaScript, así que la renombré a `BASE_URL`.
- **Comprobacion de URLs.** La IA obvio la comprobacion de que se ha cambiado de URL al entrar a un link, lo que corregí. Me parecio indicado ya se asi se comprueba que los enlaces de la aplicacion funcionen correctamente.


## Cómo evitaría que las pruebas fallen sin que haya un error real

Un test que falla sin que haya un error real hace que el equipo deje de fiarse de la suite. Estas son las medidas que aplico o aplicaría:

**Ya aplicadas en el código**

- **Selectores estables.** Uso los atributos `data-test`, pensados para pruebas, en lugar de clases CSS o rutas XPath, que cambian con cualquier rediseño.
- **Sin esperas fijas.** No uso `waitForTimeout`. Las aserciones `expect(...)` de Playwright reintentan solas hasta que se cumplen o se agota el tiempo, así que el test no depende de lo rápida que vaya la web en cada ejecución.
- **Importes en céntimos.** Comparo los importes como números enteros. Si los comparara con decimales, una suma como `29.99 + 9.99` podría dar un resultado inexacto y el test fallaría aunque la web calculara bien.
- **Datos leídos de la propia página.** Los precios se leen del catálogo, no se escriben fijos en el test. Si la tienda cambia sus precios, el test sigue siendo válido, porque comprueba la regla de cálculo y no un número concreto.
- **Tests independientes.** Cada test hace su propio login y empieza con una sesión nueva, sin depender del estado que deje otro test.
- **Mensajes claros en las aserciones.** Cada comprobación de importes indica qué regla de negocio se incumple, para diagnosticar rápido si el fallo es real.

**Aplicaría en un proyecto real**

- **Reintentos solo en integración continua (CI)**, con traza de la ejecución (`trace: 'on-first-retry'`, ya configurado). Si un test pasa al reintentarlo, no lo daría por bueno sin más: lo marcaría como inestable y lo investigaría.
- **Separar los fallos del entorno de los fallos del producto.** Antes de la suite, una comprobación rápida de que la web responde. Si el entorno está caído, se informa como incidencia del entorno y no como un error de la aplicación.
- **Datos de prueba controlados.** Usuarios y productos propios para pruebas, creados o reiniciados antes de cada ejecución, en lugar de depender de datos compartidos que otros pueden modificar.
- **Revisar las pruebas inestables.** Llevar un registro de los tests que fallan de forma intermitente y corregir la causa en lugar de desactivarlos.
