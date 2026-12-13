# ERP MÚLTIPLE

ERP funcional del Grupo Múltiple: Cloudflare Workers + D1, español (es-MX), MXN, America/Hermosillo, responsive móvil y computadora.

## Módulos
- Organización multiempresa: empresas, marcas, unidades, sucursales, almacenes, centros de costo, usuarios y roles (SUPER_ADMIN, COMPANY_ADMIN, OPERATOR, VIEWER) con permisos verificados en backend por `company_id`.
- CRM: clientes con etapas, contactos, pipeline de oportunidades y actividades.
- Cotizaciones versionadas con folios, IVA configurable, aprobación y conversión a pedido (genera cuenta por cobrar).
- Ventas: pedidos. Compras: proveedores, órdenes, partidas y recepciones (entrada a inventario + cuenta por pagar).
- Inventario por almacén: kardex desde movimientos, reservas, traspasos y existencias/disponible.
- Finanzas: caja y bancos, ingresos/egresos, CxC, CxP, pagos/cobros que aplican saldos y flujo.
- Operación: órdenes de trabajo, BOM/recetas, producción (consume componentes y entra producto terminado), proyectos/obras y tareas.
- Personal y comisiones calculadas. Soluciones Express con comisión configurable (25% servicios, 10% mercancía). RADAR Múltiple con margen calculado y aprobaciones.
- Reportes: tablero por empresa, consolidado del grupo, exportación CSV por módulo y auditoría.

Marcas iniciales configurables creadas en el setup: Herrería del Puerto, Carpintería Múltiple, Puertas de Garage Elite, Vidriería Múltiple, Grupo Múltiple Construcciones, Soluciones Express Mexicali, Comercialización de plastitejas y materiales, Grupo Varela Inmobiliario, Varela Technologies, Mundo de Libros y RADAR Múltiple. Sin datos reales precargados.

## Seguridad
Login PBKDF2 (310k iteraciones), sesión HttpOnly/Secure/SameSite=Strict, rate-limit de login, CSRF por header propio + verificación de origen, aislamiento por empresa en cada consulta y auditoría de altas/cambios/bajas. El setup inicial exige `BOOTSTRAP_KEY` como secreto y se bloquea cuando ya existe un usuario; retira el secreto después de crear al propietario.

## Desarrollo local
```bash
npm install
cp .dev.vars.example .dev.vars   # pon una clave larga
npm run db:local
npm run dev
# setup una sola vez:
curl -X POST http://127.0.0.1:8787/api/v1/setup -H "content-type: application/json" -H "X-ERP-Request: 1" -H "x-bootstrap-key: TU_CLAVE" -d '{"full_name":"Propietario","email":"tu@correo.com","password":"minimo-14-caracteres"}'
npm run typecheck
BOOTSTRAP_KEY=TU_CLAVE npm test   # smoke test contra BASE (default http://127.0.0.1:8787), requiere BD limpia
```

## Staging (Cloudflare)
```bash
npx wrangler d1 create erp-multiple-staging   # copia database_id a wrangler.staging.toml
npm run db:staging
npx wrangler secret put BOOTSTRAP_KEY --config wrangler.staging.toml
npm run deploy:staging
```
No desplegar a producción sin autorización del propietario, revisión de backups y del ID de D1 correcto.

## Limitaciones honestas
No es sistema contable/fiscal certificado (sin CFDI). Folios por secuencia en D1; bajo concurrencia extrema reforzar atomicidad. MFA y recuperación de contraseña quedan como endurecimiento posterior.
