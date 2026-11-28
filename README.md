# Backend PHP para comentarios

API REST sencilla en PHP para recibir y guardar comentarios en una base de datos MySQL.

## Requisitos

- PHP 8.0 o superior
- Extensión PDO MySQL
- MySQL o MariaDB

## Instalación

1. Configura las variables de conexión en `db.php` o mediante variables de entorno.
2. Ejecuta el contenido de `schema.sql` en tu base de datos.
3. Inicia el servidor:

```bash
php -S localhost:8000
```

El endpoint estará disponible en `http://localhost:8000/api/comments.php`.

## Endpoint

### Crear comentario

`POST /api/comments.php`

```json
{
  "name": "Ana",
  "email": "ana@example.com",
  "comment": "Hola, este es mi comentario."
}
```

## Seguridad

- Usa consultas preparadas con PDO.
- Define las credenciales mediante variables de entorno.
- Agrega HTTPS, límites de solicitudes y protección contra spam antes de publicar.
