# Manual de Usuario — TEKHSTORE

Bienvenido a **TEKHSTORE**, tienda digital de videojuegos en línea. Este manual describe cómo navegar por el sitio como visitante o cliente y cómo gestionar la tienda desde el Panel de Administrador.

---

## 1. Guía para Usuarios y Clientes

### 1.1 Página Principal (`index.html`)
- **Barra de búsqueda**: Escribe el nombre, género o estudio desarrollador de un videojuego para filtrar el catálogo en tiempo real.
- **Filtros y ordenamiento**:
  - Filtra por **Género** usando la lista desplegable.
  - Ordena por **Destacados**, **Precio (menor a mayor / mayor a menor)** o **Nombre (A-Z)**.
  - Usa **🔥 Solo ofertas** para ver únicamente títulos con descuento.
  - Usa **❤️ (Favoritos)** en la barra superior para mostrar tus títulos guardados.
  - Usa **Mostrar todos** para restablecer todos los filtros.
- **Tema Claro / Oscuro**: Pulsa el botón `🌙` / `☀️` en la parte superior derecha para alternar entre modo claro y modo oscuro. Tu preferencia se conserva automáticamente.

### 1.2 Página de Detalles del Videojuego (`pages/detalle.html`)
Al hacer clic en la portada, título o botón **Ver detalle** de cualquier videojuego accederás a su ficha completa:
- Muestra portada, precio original, porcentaje de descuento y precio final.
- Indica género, plataforma, desarrollador, fecha de lanzamiento, disponibilidad (stock digital) y descripción completa.
- Permite seleccionar la **cantidad** y pulsar **🛒 Agregar al carrito** o **🤍 Favorito**.
- En la parte inferior muestra videojuegos relacionados del mismo género y el enlace **← Volver al catálogo**.

### 1.3 Secciones Adicionales
- **OFERTAS (`pages/offers.html`)**: Muestra exclusivamente videojuegos con descuento activo, ordenables por mayor descuento o menor precio.
- **RECOMENDACIONES (`pages/recomendations.html`)**: Presenta los títulos destacados y los artículos completos de **Noticias Gamer**.
- **TABLA (`pages/tables.html`)**: Vista comparativa en formato de tabla con búsqueda rápida y acciones directas.

### 1.4 Registro e Inicio de Sesión (`pages/registration.html`)
1. Haz clic en **Iniciar Sesión** en la barra superior.
2. En la pestaña **Iniciar sesión**, ingresa tu correo y contraseña. (Puedes mostrar u ocultar la contraseña con el botón `👁`).
3. Si aún no tienes cuenta, cambia a la pestaña **Crear cuenta**, completa tu nombre (mínimo 3 caracteres), correo, teléfono opcional (10 dígitos), edad opcional (18-99 años), contraseña (mínimo 8 caracteres), confirmación y acepta los términos y condiciones.

### 1.5 Carrito de Compras y Compra de Claves Digitales
1. Pulsa el botón **🛒** en la barra superior para abrir el panel del carrito.
2. Ajusta cantidades con `+` / `−`, quita artículos o vacía el carrito (el sistema solicita confirmación antes de vaciar).
3. Si aún no iniciaste sesión, pulsa **Iniciar sesión para comprar**; tus artículos se conservarán al volver.
4. Con sesión iniciada, selecciona el **método de pago**, ingresa al menos los **últimos 4 dígitos** de referencia (opcionalmente tu RFC) y pulsa **Confirmar y pagar**.
5. Al finalizar la compra se descontará el stock automáticamente y recibirás tus **claves digitales de activación**.

### 1.6 Mi Perfil y Pedidos (`pages/profile.html`)
Al iniciar sesión, haz clic en tu nombre de usuario en la barra superior para:
- Actualizar tu nombre, teléfono, edad o cambiar tu contraseña.
- Consultar el historial completo de tus compras, la referencia de pago cifrada y las **claves digitales** de tus videojuegos adquiridos.

---

## 2. Guía del Panel de Administrador (`pages/admin.html`)

El panel administrativo está protegido mediante autenticación de sesión y verificación de rol (`rol = 'admin'`). Al iniciar sesión con una cuenta administradora aparecerá el enlace **PANEL ADMIN** en la barra de navegación.

### 2.1 Resumen Ejecutivo
En la parte superior se muestran tarjetas con métricas calculadas directamente desde la vista SQL `vista_resumen_admin`: total de videojuegos, juegos en oferta, juegos sin stock, usuarios activos, pedidos realizados e ingresos acumulados.

### 2.2 Gestión de Videojuegos (Pestaña 🎮 Videojuegos)
- **Agregar videojuego**: Llena el formulario (título, género, plataforma, desarrollador, precio, descuento %, stock, fecha, imagen y descripción) y pulsa **Guardar videojuego**.
- **Editar videojuego**: En la tabla inferior pulsa **Editar** junto al título; el formulario superior se precargará automáticamente. Modifica los campos y pulsa **Actualizar videojuego** (o **Cancelar edición** para descartar).
- **Eliminar videojuego**: Pulsa **Eliminar** y confirma la acción en el cuadro de diálogo. Si el juego ya pertenece a un pedido registrado, el sistema protegerá la integridad referencial informándolo con un mensaje claro.
- **Promoción masiva por género**: Selecciona un género y porcentaje de descuento (0-90%) para actualizar varios títulos a la vez mediante el procedimiento almacenado `sp_aplicar_descuento_genero`.

### 2.3 Gestión de Noticias (Pestaña 📰 Noticias)
Permite crear, editar, publicar o pasar a borrador y eliminar noticias mostradas en la página principal y en la sección de Recomendaciones, vinculándolas opcionalmente a un videojuego del catálogo.

### 2.4 Gestión de Usuarios (Pestaña 👥 Usuarios)
Permite consultar las cuentas registradas, cambiar su rol (`cliente` / `admin`), activar o desactivar cuentas y eliminar usuarios (el sistema impide eliminar o desactivar la propia cuenta del administrador en sesión).

### 2.5 Gestión de Pedidos (Pestaña 📦 Pedidos)
Muestra todos los pedidos de los clientes con método de pago, referencia enmascarada y permite actualizar su estado (`pagado`, `entregado`, `cancelado`).

### 2.6 Bitácora de Auditoría (Pestaña 📜 Bitácora)
Muestra el historial automático de altas (`INSERT`), modificaciones (`UPDATE`) y bajas (`DELETE`) de videojuegos generado en tiempo real por los disparadores (**triggers**) de la base de datos.
