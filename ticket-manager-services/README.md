# Ticket Manager Services (Bun + Fastify + Rascal)

Sistema de gestión de tickets basado en microservicios, utilizando Bun, Fastify, PostgreSQL y RabbitMQ (vía Rascal).

## 🏗️ Arquitectura

El sistema está compuesto por 4 servicios principales:

1.  **Web (`web`)**: API REST construida con Fastify. Gestiona el CRUD de tickets y publica eventos en RabbitMQ.
2.  **Worker (`worker`)**: Consumidor que procesa los tickets recién creados (`ticket_created`).
3.  **Notifier (`notifier`)**: Consumidor que escucha cuando un ticket se cierra (`ticket_closed`) y envía notificaciones (simuladas vía webhook).
4.  **Error Handler (`error_handler`)**: Consumidor de la Dead Letter Queue (`tickets_failed`) para registrar mensajes fallidos.

## 🚀 Ejecución con Docker

Para levantar todo el entorno (Base de datos, RabbitMQ y Servicios):

```bash
# Desde la raíz del workspace
docker-compose up --build
```

La API estará disponible en `http://localhost:5000`.

> **Nota**: Si es la primera vez que ejecutas con el nuevo esquema, asegúrate de limpiar volúmenes antiguos si tienes conflictos: `docker-compose down -v`.

## 📡 API Endpoints

Documentación detallada disponible en Postman: [Colección Postman ITSI](https://web.postman.co/workspace/My-Workspace~2860a696-5d93-41fe-87f4-fe527e39028a/collection/45210481-762f21ec-8b22-4a39-b9e4-0f68e82bf47a?action=share&source=copy-link&creator=45210481)

### 1. Listar Tickets

Obtiene todos los tickets registrados.

- **URL**: `GET /tickets`
- **Respuesta**:
  ```json
  {
    "tickets": [
      {
        "id": "uuid-...",
        "asunto": "Fallo en servidor",
        "estado": "nuevo",
        "prioridad": "alta",
        ...
      }
    ]
  }
  ```

### 2. Crear Ticket

Crea un nuevo ticket y dispara el evento `ticket_created`.

- **URL**: `POST /tickets`
- **Body**:
  ```json
  {
    "asunto": "Error en VPN",
    "descripcion": "No puedo conectarme a la VPN desde casa",
    "prioridad": "alta", // Opciones: baja, media, alta, critica
    "area": "IT", // Opciones: IT, RRHH, Finanzas, Legal, Ventas
    "solicitante_email": "usuario@empresa.com"
  }
  ```
- **Respuesta (201)**: Objeto del ticket creado.

### 3. Cerrar Ticket

Marca un ticket como cerrado y dispara el evento `ticket_closed` (que activa el Notifier).

- **URL**: `PUT /tickets/:id/close`
- **Respuesta**: Objeto del ticket actualizado.

### 4. Prueba de Errores

Envía un mensaje malformado a la cola para probar el `error_handler`.

- **URL**: `POST /tickets/test-malformed`

## 🛠️ Desarrollo Local

Si deseas ejecutar un servicio individualmente con Bun:

1.  Asegúrate de tener las dependencias instaladas:
    ```bash
    cd ticket-manager-services/web  # o worker, notifier, etc.
    bun install
    ```
2.  Configura las variables de entorno (puedes crear un `.env` o exportarlas):
    ```bash
    export DATABASE_URL="postgres://user:password@localhost:5432/taskdb"
    export RABBITMQ_URL="amqp://guest:guest@localhost:5672"
    ```
3.  Ejecuta el servicio:
    ```bash
    bun run index.ts
    ```

## 📊 Flujo de Mensajería

1.  **Creación**: API -> Publica en `ticket_created` -> `worker` procesa.
2.  **Cierre**: API -> Publica en `ticket_closed` -> `notifier` envía email.
3.  **Fallo**: Si `worker` o `notifier` fallan al procesar -> Mensaje va a `tickets_failed` -> `error_handler` lo registra.
