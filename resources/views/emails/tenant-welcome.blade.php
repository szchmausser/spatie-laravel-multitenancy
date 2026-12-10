<!doctype html>
<html lang="es">
<body style="font-family: Arial, Helvetica, sans-serif; color: #1f2937; line-height: 1.6;">
    <h1 style="font-size: 20px;">Te damos la bienvenida a {{ $tenantName }}</h1>

    <p>Hola {{ $ownerName }},</p>

    <p>La cuenta de propietario de tu espacio ya fue creada. Para empezar a usarlo, establece tu contraseña:</p>

    <p>
        <a href="{{ $welcomeUrl }}" style="display: inline-block; padding: 10px 18px; background-color: #2563eb; color: #ffffff; text-decoration: none; border-radius: 6px;">
            Establecer mi contraseña
        </a>
    </p>

    <p>Este enlace es personal y tiene vencimiento. Si no esperabas este correo, puedes ignorarlo.</p>
</body>
</html>
