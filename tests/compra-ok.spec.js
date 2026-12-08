// @ts-check
import { test, expect } from '@playwright/test';

/**
 * Escenario positivo: compra completa con importe correcto.
 *
 * Protege: que el cliente paga exactamente lo que ha elegido
 * (subtotal = suma de precios, total = subtotal + impuestos)
 * y que el pedido se cierra correctamente.
 */

// saucedemo expone atributos data-test estables: getByTestId los usará en este fichero
test.use({ testIdAttribute: 'data-test' });

const BASE_URL = 'https://www.saucedemo.com/';
const USUARIO = { username: 'standard_user', password: 'secret_sauce' };
const CLIENTE = { firstName: 'Ana', lastName: 'García', postalCode: '28001' };
const PRODUCTOS = ['Sauce Labs Backpack', 'Sauce Labs Bike Light'];

/**
 * Convierte un texto como "Item total: $39.98" a céntimos (3998) para evitar errores de coma flotante.
 * @param {string} texto
 * @returns {number}
 */
function aCentimos(texto) {
  const match = texto.match(/\$(\d+(?:\.\d{1,2})?)/);
  if (!match) throw new Error(`No se encontró un importe en: "${texto}"`);
  return Math.round(parseFloat(match[1]) * 100);
}

test('compra completa de 2 productos con importe correcto', async ({ page }) => {
  // 1. Login
  await page.goto(BASE_URL);
  await page.getByTestId('username').fill(USUARIO.username);
  await page.getByTestId('password').fill(USUARIO.password);
  await page.getByTestId('login-button').click();
  await expect(page).toHaveURL(/inventory\.html/);

  // 2. Añadir 2 productos, guardando el precio que muestra el catálogo
  /** @type {Record<string, number>} */
  const preciosCatalogo = {};
  for (const nombre of PRODUCTOS) {
    const tarjeta = page.getByTestId('inventory-item').filter({ hasText: nombre });
    preciosCatalogo[nombre] = aCentimos(await tarjeta.getByTestId('inventory-item-price').innerText());
    await tarjeta.getByRole('button', { name: 'Add to cart' }).click();
  }
  await expect(page.getByTestId('shopping-cart-badge')).toHaveText(String(PRODUCTOS.length));

  // 3. Comprobar el carrito: están los 2 productos con el mismo precio que en el catálogo
  await page.getByTestId('shopping-cart-link').click();
  await expect(page).toHaveURL(/cart\.html/); // Añadida comprobacion de la pagina de carrito
  const lineasCarrito = page.getByTestId('inventory-item');
  await expect(lineasCarrito).toHaveCount(PRODUCTOS.length);
  for (const nombre of PRODUCTOS) {
    const linea = lineasCarrito.filter({ hasText: nombre });
    await expect(linea).toHaveCount(1);
    expect(aCentimos(await linea.getByTestId('inventory-item-price').innerText())).toBe(preciosCatalogo[nombre]);
  }

  // 4. Datos del cliente
  await page.getByTestId('checkout').click();
  await expect(page).toHaveURL(/checkout-step-one\.html/);
  await page.getByTestId('firstName').fill(CLIENTE.firstName);
  await page.getByTestId('lastName').fill(CLIENTE.lastName);
  await page.getByTestId('postalCode').fill(CLIENTE.postalCode);
  await page.getByTestId('continue').click();

  // 5. Resumen: subtotal = suma de precios y total = subtotal + impuestos
  await expect(page).toHaveURL(/checkout-step-two\.html/);
  const sumaPrecios = Object.values(preciosCatalogo).reduce((a, b) => a + b, 0);
  const subtotal = aCentimos(await page.getByTestId('subtotal-label').innerText());
  const impuestos = aCentimos(await page.getByTestId('tax-label').innerText());
  const total = aCentimos(await page.getByTestId('total-label').innerText());

  expect(subtotal, 'El subtotal debe ser la suma de los precios').toBe(sumaPrecios);
  expect(impuestos, 'Los impuestos deben ser mayores que 0').toBeGreaterThan(0);
  expect(total, 'El total debe ser subtotal + impuestos').toBe(subtotal + impuestos);

  // 6. Finalizar y comprobar confirmación
  await page.getByTestId('finish').click();
  await expect(page).toHaveURL(/checkout-complete\.html/);
  await expect(page.getByTestId('complete-header')).toHaveText('Thank you for your order!');

  // 7. El carrito ha quedado vacío
  await expect(page.getByTestId('shopping-cart-badge')).toHaveCount(0);
  await page.getByTestId('shopping-cart-link').click();
  await expect(page.getByTestId('inventory-item')).toHaveCount(0);
});
