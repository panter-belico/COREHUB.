// =========================================================================
// 1. CONFIGURACIÓN GLOBAL Y CONTADORES DE PRODUCTOS (PÁGINAS INDIVIDUALES Y TIENDAS)
// =========================================================================
document.addEventListener("DOMContentLoaded", () => {
    
    // --- LÓGICA PARA PÁGINAS DE UN SOLO KIT (kit1, kit2, kit3) ---
    const btnMinus = document.getElementById("btn-minus");
    const btnPlus = document.getElementById("btn-plus");
    const quantityVal = document.getElementById("quantity-val");

    if (btnMinus && quantityVal) {
        btnMinus.addEventListener("click", () => {
            let currentVal = parseInt(quantityVal.textContent);
            if (currentVal > 1) quantityVal.textContent = currentVal - 1;
        });
    }
    if (btnPlus && quantityVal) {
        btnPlus.addEventListener("click", () => {
            let currentVal = parseInt(quantityVal.textContent);
            quantityVal.textContent = currentVal + 1;
        });
    }

    // --- LÓGICA MULTI-CONTADOR PARA LAS CARDS DE LA TIENDA (tienda.html) ---
    document.querySelectorAll(".shop-card").forEach(card => {
        const btnCardMinus = card.querySelector(".btn-card-minus");
        const btnCardPlus = card.querySelector(".btn-card-plus");
        const cardQuantityVal = card.querySelector(".card-quantity-val");

        if (btnCardMinus && cardQuantityVal) {
            btnCardMinus.addEventListener("click", () => {
                let currentVal = parseInt(cardQuantityVal.textContent);
                if (currentVal > 1) cardQuantityVal.textContent = currentVal - 1;
            });
        }

        if (btnCardPlus && cardQuantityVal) {
            btnCardPlus.addEventListener("click", () => {
                let currentVal = parseInt(cardQuantityVal.textContent);
                cardQuantityVal.textContent = currentVal + 1;
            });
        }
    });

    // =========================================================================
    // 2. FUNCIÓN GLOBAL: ACTUALIZAR LA BURBUJA DEL MENÚ DE NAVEGACIÓN
    // =========================================================================
    function actualizarContadorCarrito() {
        const cartCountElement = document.getElementById("cart-count");
        if (!cartCountElement) return;

        let carrito = JSON.parse(localStorage.getItem("corehub_cart")) || [];
        let totalPiezas = carrito.reduce((acumulador, item) => acumulador + item.cantidad, 0);
        
        cartCountElement.textContent = totalPiezas;
    }

    // =========================================================================
    // 3. LÓGICA DE AGREGAR PRODUCTOS EN CUALQUIER PÁGINA CON AVISO MINIMALISTA
    // =========================================================================
    
    // Función creadora del anuncio corto en el medio de la pantalla
    function mostrarAvisoMinimalista(mensaje) {
        // Creamos el elemento en el HTML de forma dinámica
        const toast = document.createElement("div");
        toast.classList.add("toast-notificacion");
        toast.textContent = mensaje;
        document.body.appendChild(toast);

        // Pequeño delay para que la transición CSS de entrada funcione
        setTimeout(() => {
            toast.classList.add("mostrar");
        }, 50);

        // Se desvanece y se elimina por completo después de 2 segundos
        setTimeout(() => {
            toast.classList.remove("mostrar");
            setTimeout(() => {
                toast.remove();
            }, 300); // Espera que termine la animación de salida
        }, 2000);
    }

    document.querySelectorAll(".btn-add-to-cart").forEach(boton => {
        boton.addEventListener("click", (e) => {
            let idProducto = e.target.getAttribute("data-id");
            let nombreProducto = e.target.getAttribute("data-name");

            if (!idProducto) return;

            let cantidadAnadir = 1;
            
            const contenedorCard = e.target.closest(".shop-card");
            if (contenedorCard) {
                const cardCounter = contenedorCard.querySelector(".card-quantity-val");
                if (cardCounter) cantidadAnadir = parseInt(cardCounter.textContent);
            } else if (quantityVal) {
                cantidadAnadir = parseInt(quantityVal.textContent);
            }

            let carrito = JSON.parse(localStorage.getItem("corehub_cart")) || [];
            let productoExistente = carrito.find(item => item.id === idProducto);
            
            if (productoExistente) {
                productoExistente.cantidad += cantidadAnadir;
            } else {
                carrito.push({ id: idProducto, nombre: nombreProducto, cantidad: cantidadAnadir });
            }

            localStorage.setItem("corehub_cart", JSON.stringify(carrito));
            
            // --- AQUÍ SE LANZA EL ANUNCIO CORTO EN EL MEDIO ---
            mostrarAvisoMinimalista(`+${cantidadAnadir} Agregado`);
            
            if (contenedorCard) {
                const cardCounter = contenedorCard.querySelector(".card-quantity-val");
                if (cardCounter) cardCounter.textContent = 1;
            } else if (quantityVal) {
                quantityVal.textContent = 1;
            }

            actualizarContadorCarrito();
        });
    });


// =========================================================================
// 4. LÓGICA DE LA PÁGINA DE CONSULTA Y PAGOS (CARRITO.HTML)
// =========================================================================
const cartItemsContainer = document.getElementById("cart-items-container");
const summaryQty = document.getElementById("summary-qty");
const summaryTotal = document.getElementById("summary-total");

const paymentArea = document.getElementById("payment-area");
const btnCheckout = document.getElementById("btn-checkout");
const btnShowForm = document.getElementById("btn-show-form");
const cardForm = document.getElementById("card-form");
const btnCancelCard = document.getElementById("btn-cancel-card");
const savedCardsContainer = document.getElementById("saved-cards-container");
const editCardIndexInput = document.getElementById("edit-card-index");

// Catálogo de precios internos (¡Ahora incluye tus prendas de ropa de mujer!)
const preciosProductos = {
    "kit-1": 49.99,
    "kit-2": 79.99,
    "kit-3": 99.99,
    "mujer-1": 3590.00,
    "mujer-2": 1499.00,
    "mujer-3": 1099.00,
    "mujer-4": 3590.00,
    "mujer-5": 1499.00,
    "mujer-6": 1099.00,
    "hombre-1": 2899.00,
    "hombre-2": 699.00,
    "hombre-3": 579.00
};

let pasoActual = 1;

function renderizarCarrito() {
    if (!cartItemsContainer) return;
    let carrito = JSON.parse(localStorage.getItem("corehub_cart")) || [];
    
    if (carrito.length === 0) {
        cartItemsContainer.innerHTML = '<p class="empty-message">Tu carrito está vacío. ¡Explora nuestros kits para empezar!</p>';
        if(summaryQty) summaryQty.textContent = "0";
        if(summaryTotal) summaryTotal.textContent = "$0.00";
        if(paymentArea) paymentArea.style.display = "none";
        return;
    }

    cartItemsContainer.innerHTML = "";
    let totalPrecioAcumulado = 0;
    let totalPiezas = 0;

    carrito.forEach((item, index) => {
        // --- FUNCIÓN AGREGADA PARA LA EXTRACCIÓN DE TALLA ---
        let idBase = item.id;
        if (item.id.includes("-")) {
            const partes = item.id.split("-");
            const posibleTalla = partes[partes.length - 1];
            if (["S", "M", "L", "XL"].includes(posibleTalla)) {
                idBase = partes.slice(0, -1).join("-");
            }
        }
        // ---------------------------------------------------

        let precioUnitario = preciosProductos[idBase] || 0.00;
        let subtotalItem = precioUnitario * item.cantidad;
        totalPrecioAcumulado += subtotalItem;
        totalPiezas += item.cantidad;

        const itemHTML = `
            <div class="cart-item">
                <div class="cart-item-info">
                    <h4>${item.nombre}</h4>
                    <p>Precio unitario: $${precioUnitario.toFixed(2)}</p>
                </div>
                <div class="cart-item-actions">
                    <span>Cantidad: <strong>${item.cantidad}</strong></span>
                    <button class="btn-remove" data-index="${index}">Eliminar</button>
                </div>
            </div>
        `;
        cartItemsContainer.insertAdjacentHTML("beforeend", itemHTML);
    });

    if(summaryQty) summaryQty.textContent = totalPiezas;
    if(summaryTotal) summaryTotal.textContent = `$${totalPrecioAcumulado.toFixed(2)}`;

    document.querySelectorAll(".btn-remove").forEach(boton => {
        boton.addEventListener("click", (e) => {
            let indice = e.target.getAttribute("data-index");
            let car = JSON.parse(localStorage.getItem("corehub_cart")) || [];
            car.splice(indice, 1);
            localStorage.setItem("corehub_cart", JSON.stringify(car));
            renderizarCarrito();
            actualizarContadorCarrito();
        });
    });
}

function renderizarTarjetas() {
    if (!savedCardsContainer) return;
    let tarjetas = JSON.parse(localStorage.getItem("corehub_cards")) || [];

    if (tarjetas.length === 0) {
        savedCardsContainer.innerHTML = '<p class="no-cards">No tienes tarjetas guardadas.</p>';
        return;
    }

    savedCardsContainer.innerHTML = "";
    tarjetas.forEach((tarjeta, index) => {
        let ultimosDigitos = tarjeta.numero.replace(/\s/g, '').slice(-4);
        
        const tarjetaHTML = `
            <div class="saved-card-option ${index === 0 ? 'selected' : ''}" data-index="${index}">
                <div class="card-left-side">
                    <input type="radio" name="selected-card" value="${index}" ${index === 0 ? 'checked' : ''}>
                    <div class="card-icon-info">
                        💳 Tarjeta terminada en •••• ${ultimosDigitos} (${tarjeta.titular})
                    </div>
                </div>
                <div class="card-management-actions">
                    <button type="button" class="btn-card-edit" data-index="${index}">Modificar</button>
                    <button type="button" class="btn-card-delete" data-index="${index}">Eliminar</button>
                </div>
            </div>
        `;
        savedCardsContainer.insertAdjacentHTML("beforeend", tarjetaHTML);
    });

    document.querySelectorAll(".card-left-side").forEach(ladoIzquierdo => {
        ladoIzquierdo.addEventListener("click", function() {
            document.querySelectorAll(".saved-card-option").forEach(el => el.classList.remove("selected"));
            const parent = this.closest('.saved-card-option');
            parent.classList.add("selected");
            parent.querySelector('input[type="radio"]').checked = true;
        });
    });

    document.querySelectorAll(".btn-card-delete").forEach(btn => {
        btn.addEventListener("click", function(e) {
            e.preventDefault();
            e.stopPropagation(); 
            let indexBorrar = this.getAttribute("data-index");
            if(confirm("¿Estás seguro de que deseas eliminar esta tarjeta?")) {
                let listaTarjetas = JSON.parse(localStorage.getItem("corehub_cards")) || [];
                listaTarjetas.splice(indexBorrar, 1);
                localStorage.setItem("corehub_cards", JSON.stringify(listaTarjetas));
                renderizarTarjetas(); 
            }
        });
    });

    document.querySelectorAll(".btn-card-edit").forEach(btn => {
        btn.addEventListener("click", function(e) {
            e.preventDefault();
            e.stopPropagation(); 
            let indexEditar = this.getAttribute("data-index");
            let listaTarjetas = JSON.parse(localStorage.getItem("corehub_cards")) || [];
            let t = listaTarjetas[indexEditar];

            document.getElementById("card-number").value = t.numero;
            document.getElementById("card-name").value = t.titular;
            document.getElementById("card-expiry").value = t.vence;
            
            if (editCardIndexInput) editCardIndexInput.value = indexEditar;
            if (cardForm) cardForm.style.display = "block";
            if (btnShowForm) btnShowForm.style.display = "none";
            
            const btnSave = document.querySelector(".btn-save-card");
            if (btnSave) btnSave.textContent = "Actualizar Cambios";
            if (cardForm) cardForm.scrollIntoView({ behavior: 'smooth' });
        });
    });
}

if (btnShowForm) {
    btnShowForm.addEventListener("click", () => {
        if (editCardIndexInput) editCardIndexInput.value = "-1";
        const btnSave = document.querySelector(".btn-save-card");
        if (btnSave) btnSave.textContent = "Guardar Tarjeta";
        if (cardForm) cardForm.style.display = "block"; 
        if (btnShowForm) btnShowForm.style.display = "none";
    });
}

if (btnCancelCard) {
    btnCancelCard.addEventListener("click", () => {
        if (cardForm) cardForm.style.display = "none";
        if (btnShowForm) btnShowForm.style.display = "block";
        if (cardForm) cardForm.reset();
    });
}

const formularioTarjeta = document.getElementById("card-form");
if (formularioTarjeta) {
    formularioTarjeta.addEventListener("submit", (e) => {
        e.preventDefault();
        let datosTarjeta = {
            numero: document.getElementById("card-number").value,
            titular: document.getElementById("card-name").value,
            vence: document.getElementById("card-expiry").value
        };

        let tarjetas = JSON.parse(localStorage.getItem("corehub_cards")) || [];
        let indiceEdicion = editCardIndexInput ? parseInt(editCardIndexInput.value) : -0;

        if (indiceEdicion === -0) {
            tarjetas.push(datosTarjeta);
            alert("¡Tarjeta agregada con éxito!");
        } else {
            tarjetas[indiceEdicion] = datosTarjeta;
            alert("¡Tarjeta modificada correctamente!");
        }

        localStorage.setItem("corehub_cards", JSON.stringify(tarjetas));
        formularioTarjeta.reset();
        if (cardForm) cardForm.style.display = "none";
        if (btnShowForm) btnShowForm.style.display = "block";
        renderizarTarjetas(); 
    });
}

if (btnCheckout) {
    btnCheckout.addEventListener("click", () => {
        let carrito = JSON.parse(localStorage.getItem("corehub_cart")) || [];
        if (carrito.length === 0) return;

        if (pasoActual === 1) {
            pasoActual = 2;
            if (paymentArea) paymentArea.style.display = "block";
            renderizarTarjetas(); 
            btnCheckout.textContent = "Confirmar y Pagar";
            btnCheckout.style.backgroundColor = "#558a83";
            if (paymentArea) paymentArea.scrollIntoView({ behavior: 'smooth' });
        } else if (pasoActual === 2) {
            let tarjetas = JSON.parse(localStorage.getItem("corehub_cards")) || [];
            let seleccionada = document.querySelector('input[name="selected-card"]:checked');

            if (tarjetas.length === 0 || !seleccionada) {
                alert("Por favor, agrega y selecciona una tarjeta válida para realizar el cobro.");
                return;
            }

            let infoTarjeta = tarjetas[seleccionada.value];
            let ultimos4 = infoTarjeta.numero.replace(/\s/g, '').slice(-4);

            // =========================================================================
            // CREACIÓN DEL MENSAJE ESTILO MERCADO LIBRE CORREGIDO
            // =========================================================================
            const overlay = document.createElement("div");
            overlay.classList.add("payment-overlay-success");
            
            overlay.innerHTML = `
                <div class="success-card-ml">
                    <div class="icon-circle-green">✓</div>
                    <h3>¡Listo! Tu pago fue procesado</h3>
                    <p>Muchas gracias por comprar en <strong>Core Hub</strong>.<br>Cobro exitoso con tu tarjeta terminada en <strong>(${ultimos4})</strong>.</p>
                </div>
            `;
            
            document.body.appendChild(overlay);

            // Activar animación de entrada suave
            setTimeout(() => {
                overlay.classList.add("mostrar-pago");
            }, 50);

            // Vaciar carrito y redirigir automáticamente tras 3.5 segundos
            setTimeout(() => {
                overlay.classList.remove("mostrar-pago");
                setTimeout(() => {
                    overlay.remove();
                    localStorage.removeItem("corehub_cart");
                    window.location.href = "index.html";
                }, 400); // Espera a que termine la animación de salida de CSS
            }, 3500);
        }
    });
}

    // =========================================================================
    // 5. AJUSTES COMPLEMENTARIOS DE DISEÑO (RESPONSIVIDAD Y ALINEACIÓN DE CARDS)
    // =========================================================================
    const estilosCardsTienda = document.createElement("style");
    estilosCardsTienda.innerHTML = `
        /* Estilos para ordenar el contador y botón dentro de las tarjetas */
        .shop-card {
            display: flex !important;
            flex-direction: column !important;
            justify-content: space-between !important;
            padding: 15px !important;
            border: 1px solid #eee !important;
            border-radius: 8px !important;
            background: #fff !important;
        }

        .shop-card-actions {
            margin-top: 15px !important;
            display: flex !important;
            flex-direction: column !important;
            gap: 10px !important;
            width: 100% !important;
        }

        .shop-card-actions .quantity-selector {
            display: flex !important;
            justify-content: space-between !important;
            align-items: center !important;
            border: 1px solid #ccc !important;
            border-radius: 4px !important;
            padding: 5px 10px !important;
            background: #f9f9f9 !important;
        }

        .shop-card-actions .quantity-selector button {
            background: none !important;
            border: none !important;
            font-size: 16px !important;
            cursor: pointer !important;
            padding: 0 10px !important;
            font-weight: bold !important;
        }

        .shop-card-actions .btn-primary {
            width: 100% !important;
            padding: 10px !important;
            font-size: 14px !important;
            font-weight: 600 !important;
            text-align: center !important;
            cursor: pointer !important;
        }
    `;
    document.head.appendChild(estilosCardsTienda);

    actualizarContadorCarrito();
    renderizarCarrito();
    renderizarTarjetas();
});
// =========================================================================
// CONTROLADOR ÚNICO DE TIENDA (EVITA DUPLICADOS Y ELIMINA CUALQUIER OTRO SCRIPT)
// =========================================================================
(function() {
    function registrarEventosGlobalesTienda() {
        
        // Sincronizar el Nav superior inmediatamente al cargar la página
        actualizarContadorNavGlobal();

        // 1. SELECCIÓN VISUAL DE TALLAS (Vuelve negro el botón presionado)
        document.body.addEventListener("click", function(e) {
            if (e.target.classList.contains("size-btn")) {
                e.preventDefault();
                e.stopPropagation();
                
                const contenedorTallas = e.target.closest(".card-size-selector");
                if (contenedorTallas) {
                    // Limpiar todos los botones de esta tarjeta
                    contenedorTallas.querySelectorAll(".size-btn").forEach(btn => {
                        btn.classList.remove("active");
                        btn.style.backgroundColor = "#ffffff"; 
                        btn.style.color = "#000000";           
                        btn.style.borderColor = "#e0e0e0";     
                    });
                    
                    // Activar el botón que el usuario tocó
                    e.target.classList.add("active");
                    e.target.style.backgroundColor = "#222222"; 
                    e.target.style.color = "#ffffff";           
                    e.target.style.borderColor = "#222222";     
                }
            }
        });

        // 2. CONTROL DE BOTONES MÁS (+) Y MENOS (-)
        document.body.addEventListener("click", function(e) {
            if (e.target.classList.contains("btn-card-plus") || e.target.classList.contains("btn-card-minus")) {
                e.preventDefault();
                e.stopPropagation();

                const tarjeta = e.target.closest(".shop-card");
                if (!tarjeta) return;
                
                const contadorTexto = tarjeta.querySelector(".card-quantity-val");
                if (contadorTexto) {
                    let cantidad = parseInt(contadorTexto.textContent) || 1;
                    if (e.target.classList.contains("btn-card-plus")) {
                        cantidad++;
                    } else if (e.target.classList.contains("btn-card-minus") && cantidad > 1) {
                        cantidad--;
                    }
                    contadorTexto.textContent = cantidad;
                }
            }
        });

        // 3. UNICO BOTÓN DE AGREGAR AL CARRITO (Bloquea cualquier duplicado)
        document.body.addEventListener("click", function(e) {
            if (e.target.classList.contains("btn-add-to-cart")) {
                if (e.target.disabled) return;

                // DETENER CUALQUIER OTRO SCRIPT DUPLICADO QUE INTENTE CORRER AL MISMO TIEMPO
                e.preventDefault();
                e.stopPropagation();
                e.stopImmediatePropagation(); 

                const boton = e.target;
                const tarjeta = boton.closest(".shop-card");
                let tallaSeleccionada = ""; 

                if (tarjeta) {
                    let botonTallaActiva = tarjeta.querySelector(".card-size-selector .size-btn.active");
                    
                    // Si el usuario no ha elegido talla, obligamos a marcar la "S" para que no quede vacía
                    if (!botonTallaActiva) {
                        const primerBotonTalla = tarjeta.querySelector(".card-size-selector .size-btn");
                        if (primerBotonTalla) {
                            primerBotonTalla.click(); 
                            botonTallaActiva = primerBotonTalla;
                        }
                    }
                    
                    if (botonTallaActiva) {
                        tallaSeleccionada = botonTallaActiva.textContent.trim();
                    }
                }

                if (!tallaSeleccionada) tallaSeleccionada = "S";

                const idBase = boton.getAttribute("data-id");
                const nombreBase = boton.getAttribute("data-name");
                if (!idBase) return;

                // Leer cantidad del contador (- 1 +)
                let cantidadAAgregar = 1;
                if (tarjeta) {
                    const selectorCant = tarjeta.querySelector(".card-quantity-val");
                    if (selectorCant) cantidadAAgregar = parseInt(selectorCant.textContent) || 1;
                }

                // Guardar de manera controlada en LocalStorage
                let carrito = JSON.parse(localStorage.getItem("corehub_cart")) || [];
                
                const idCombinado = `${idBase.trim()}-${tallaSeleccionada}`;
                const nombreCombinado = `${nombreBase.trim()} (${tallaSeleccionada})`;

                // Comprobación matemática exacta de duplicados
                const itemExistente = carrito.find(item => item.id === idCombinado);
                
                if (itemExistente) {
                    itemExistente.cantidad += cantidadAAgregar;
                } else {
                    carrito.push({
                        id: idCombinado,
                        nombre: nombreCombinado,
                        cantidad: cantidadAAgregar
                    });
                }

                localStorage.setItem("corehub_cart", JSON.stringify(carrito));

                // Actualizar número en el Nav
                actualizarContadorNavGlobal();

                // Disparar sincronización por si tienes una ventana de carrito abierta
                if (typeof actualizarContadorCarrito === "function") { actualizarContadorCarrito(); }
                if (typeof renderizarCarrito === "function") { renderizarCarrito(); }
                window.dispatchEvent(new Event("storage"));

                // Animación visual del botón (Cambia a verde)
                const textoOriginal = boton.textContent;
                boton.textContent = "¡Agregado! ✓";
                boton.style.backgroundColor = "#558a83"; 
                boton.style.borderColor = "#558a83";
                boton.style.color = "#ffffff";
                boton.disabled = true;

                setTimeout(() => {
                    boton.textContent = textoOriginal;
                    boton.style.backgroundColor = ""; 
                    boton.style.borderColor = "";
                    boton.style.color = "";
                    boton.disabled = false;
                }, 1200);
            }
        }, true); // El 'true' hace que este script se ejecute antes que cualquier otro
    }

    function actualizarContadorNavGlobal() {
        const carrito = JSON.parse(localStorage.getItem("corehub_cart")) || [];
        const totalItems = carrito.reduce((sum, item) => sum + item.cantidad, 0);
        
        const badgeNav = document.querySelector(".cart-count") || 
                         document.querySelector("[class*='cart'] span") || 
                         document.querySelector(".btn-cart span");
        if (badgeNav) {
            badgeNav.textContent = totalItems;
        }
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", registrarEventosGlobalesTienda);
    } else {
        registrarEventosGlobalesTienda();
    }
})();
document.addEventListener('DOMContentLoaded', () => {
    const menuToggle = document.querySelector('.menu-toggle');
    const navMenu = document.querySelector('.nav-menu');

    if (menuToggle && navMenu) {
        menuToggle.addEventListener('click', () => {
            navMenu.classList.toggle('active');
            menuToggle.classList.toggle('open'); // Por si quieres animar las barras después
        });
    }
});