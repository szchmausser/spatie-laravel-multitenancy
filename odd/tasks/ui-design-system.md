# UI Design System Standardization

## Scope

Estandarizar la UI de toda la aplicación (landlord, admin, tenant, billing, settings, auth) sobre un sistema compartido de tokens, primitivas y componentes estructurales reutilizables, con un refresco visible controlado y colores semánticos tokenizados (success/info/attention/destructive).

## Batches

- [x] **F1 — Tokens y primitivas:** tokens semánticos en `resources/css/app.css` (`success`, `info`, `attention`, `destructive`, `overlay`, charts), `Button` con loading/active y alturas 36/40, `Card` con `variant`/`density`, `Badge` con variantes semánticas y tamaño count, `Input`/`Checkbox`/`Textarea`/`NativeSelect`, `Alert` semántico, `KpiCard`, `Spinner`, `Dialog`/`Sheet` con foco 3px y overlay token, `StatusBadge` + `lib/status-styles.ts`, `lib/focus-styles.ts`.
- [x] **F2 — Componentes compartidos:** `PageShell`, `PageHeader`, `SectionCard`, `EmptyState`, `TableCard`/helpers de tabla, `EntityGrid`/`EntityCard`, `RowActions`/`IconActionButton`/`LabeledActionButton`, `PollingIndicator`, `ConfirmDialog`, `Field`, `FormPage`/`FormActions`/`SubmitButton`, `Pagination` en `components/shared/`.
- [x] **F3 — Migración landlord:** panel, reconciliación (resumen/pendientes/conciliados/estadísticas/detalle), notificaciones bancarias, alertas, inquilinos, planes, recursos, suscripciones, dispositivos, configuración del sistema, notificaciones y formularios.
- [x] **F4 — Migración admin/settings/auth y billing/shop/resources:** migración paralela sobre shell/headers/cards/tablas/listas/formularios/diálogos y purga de colores crudos.
- [x] **F5 — Cierre y verificación:** limpieza de archivos muertos y primitivas sin uso, barrido final de colores crudos (0 coincidencias), `DESIGN.md` y `.impeccable/design.json` actualizados, `format:check`/`lint:check`/`types:check`/`build` en verde, Unit+Feature 893 passed / 3 skipped y Browser 180 passed / 917 assertions.

## Resultado

- **Tokens nuevos:** `success`, `info`, `attention` (surface/foreground/border), `destructive` (on/surface/border), `overlay`; charts light/dark alineados por rol.
- **Primitivas:** `Button` (loading, active, 36/40px), `Card` (variant/density/divider), `Badge` (attention/success/info/count), `Input`/`Checkbox`/`Textarea`/`NativeSelect`, `Alert` semántico, `KpiCard`, `Spinner`, `Dialog`/`Sheet` con overlay token y foco 3px, `StatusBadge` + `lib/status-styles`.
- **Componentes estructurales:** `PageShell`, `PageHeader`, `SectionCard`, `EmptyState`, `TableCard` + helpers, `EntityGrid`/`EntityCard`, `RowActions`/`IconActionButton`/`LabeledActionButton`, `PollingIndicator`, `ConfirmDialog`, `Field`, `FormPage`/`FormActions`/`SubmitButton`, `Pagination` compartido.
- **Iteración de listas:** sustituido el patrón de filas dentro de un único bloque (`ListCard`/`ListRow`) por grids de tarjetas independientes (`EntityGrid` + `EntityCard`) en inquilinos, planes, recursos, suscripciones, alertas, órdenes (tenant/admin/sales), pagos, usuarios, roles y notificaciones; Browser 180/180 tras el cambio.
- **Migración:** landlord completo, admin, settings, auth, billing, shop, resources, notificaciones, premium y dashboard; se conservaron copys y todos los `data-testid`; sin colores crudos Tailwind en producto.
- **Limpieza:** eliminados componentes muertos (`pago-movil-form`, `alert-error`, `app-header`, layouts auth sin uso, notificaciones antiguas, primitivas sin uso) y helpers de estado duplicados.
