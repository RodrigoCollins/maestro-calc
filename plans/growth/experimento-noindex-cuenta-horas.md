# Experimento: noindex de las familias de plantilla en Cuenta Horas

Inicio: 2026-12-05 (día del deploy). Aprobado por el dueño. Sitio: cuentahoras.com (`apps/pay`).

## Hipótesis

El core update de Google de noviembre de 2026 (10 al 24 de noviembre) degradó los cinco sitios del portafolio a nivel de sitio: las páginas siguen indexadas, no hay acción manual ni falla técnica, pero las impresiones cayeron a casi cero. Cuenta Horas pasó de 7.436 impresiones el 13 de noviembre a 1-8 por día hasta el 3 de diciembre, y "Descubierta: actualmente sin indexar" subió de 33 a 106.

La hipótesis: cientos de páginas generadas desde una sola plantilla y una tabla, en un dominio joven, se leen como contenido escalado de poco valor y arrastran a todo el sitio. Si es así, sacar esas familias del índice debería permitir que el resto del sitio (calculadoras reales, guías escritas a mano, hubs) se recupere en el próximo core update, y los otros cuatro sitios, sin cambios, no.

## Inventario (build del 2026-12-05, 940 páginas en el sitemap antes del cambio)

Mediana de palabras únicas y porcentaje de plantilla según `npm run audit:content -- apps/pay/dist`. "Casi duplicados" son los pares del mismo idioma que el audit marca como casi iguales (17 en total).

| Familia                                                   | Rutas                                  | Páginas | EN  | ES  | Palabras únicas | Plantilla | Casi duplicados | Clase      |
| --------------------------------------------------------- | -------------------------------------- | ------- | --- | --- | --------------- | --------- | --------------- | ---------- |
| `convert` (por hora a anual y anual a por hora)           | `/pay/…`, `/es/pago/…`                 | 118     | 59  | 59  | 229-242         | 53-55 %   | 0               | PLANTILLA  |
| `overtime` (tiempo y medio de X)                          | `/pay/…`, `/es/pago/…`                 | 32      | 16  | 16  | 151             | 62 %      | 0               | PLANTILLA  |
| `shift` (cuántas horas son de X a Y)                      | `/pay/…`, `/es/pago/…`                 | 72      | 36  | 36  | 229             | 76 %      | 3               | PLANTILLA  |
| `pto`                                                     | `/pay/…`, `/es/pago/…`                 | 12      | 6   | 6   | 195             | 59 %      | 0               | PLANTILLA  |
| `minutes` (minutos a horas decimales)                     | `/pay/…`, `/es/pago/…`                 | 14      | 7   | 7   | 130             | 59 %      | 0               | PLANTILLA  |
| `double` (doble tiempo)                                   | `/pay/…`, `/es/pago/…`                 | 12      | 6   | 6   | 225             | 62 %      | 0               | PLANTILLA  |
| `differential` (diferencial de turno)                     | `/pay/…`, `/es/pago/…`                 | 26      | 13  | 13  | 182             | 58 %      | 0               | PLANTILLA  |
| `tipped` (salario con propinas)                           | `/pay/…`, `/es/pago/…`                 | 26      | 13  | 13  | 402             | 54 %      | 0               | PLANTILLA  |
| `days` (cuántos días son N horas)                         | `/pay/…`, `/es/pago/…`                 | 34      | 17  | 17  | 341             | 51 %      | 0               | PLANTILLA  |
| `time-offset` (hace N horas, dentro de N horas o minutos) | `/pay/…`, `/es/pago/…`                 | 128     | 64  | 64  | 214             | 56 %      | 0               | PLANTILLA  |
| `until` (cuánto falta para una hora)                      | `/pay/…`, `/es/pago/…`                 | 94      | 47  | 47  | 341             | 48 %      | 0               | PLANTILLA  |
| `days-from` (días y meses desde hoy)                      | `/pay/…`, `/es/pago/…`                 | 66      | 33  | 33  | 273             | 48 %      | 0               | PLANTILLA  |
| `weeks` (semanas)                                         | `/pay/…`, `/es/pago/…`                 | 26      | 13  | 13  | 356             | 22 %      | 0               | PLANTILLA  |
| `military-times` (cada hora y media hora)                 | `/military-time/…`, `/es/hora/…`       | 74      | 48  | 26  | 388             | 45 %      | 0               | PLANTILLA  |
| `countdowns` (cuántos días faltan para…)                  | `/es/fechas/…`                         | 8       | 0   | 8   | 488             | 41 %      | 0               | PLANTILLA  |
| `states` (una página por estado y DC)                     | `/states/…`, `/es/estados/…`           | 102     | 51  | 51  | 378             | 63 %      | 14              | PLANTILLA  |
| Calculadoras, guías, hubs, inicio, páginas de confianza   | varias                                 | 89      | 40  | 49  | 687             | 10 %      | 0               | SUSTANTIVA |
| Respuestas de México (aguinaldo, prima vacacional…)       | `/es/mexico/…`                         | 6       | 0   | 6   | 613             | 20 %      | 0               | SUSTANTIVA |
| Semanas del año escolar                                   | `/pay/how-many-weeks-in-a-school-year` | 1       | 1   | 0   | 1.541           | 3 %       | 0               | SUSTANTIVA |

## Qué sale del índice

Las 16 familias de plantilla: **844 páginas** (EN 429, ES 415). Cada una:

- lleva `<meta name="robots" content="noindex, follow">` (follow: Google sigue sus enlaces y la autoridad sigue fluyendo);
- sale de `sitemap.xml`;
- sigue respondiendo 200, con su canonical apuntando a sí misma, sus hreflang y sus enlaces internos (son útiles para el usuario). No hay 404, 410 ni `Disallow` en `robots.txt`: Google tiene que volver a rastrearlas para ver el `noindex`.

## Qué queda indexado

**96 páginas** (EN 41, ES 55), todas en el sitemap: las dos portadas, todas las calculadoras (incluidas las de México y la de días entre fechas), todas las guías, los índices (`/states`, `/data`), metodología, acerca de, política editorial, privacidad, embebibles, las 6 respuestas de México y la página del año escolar. Tras el cambio el audit da 0 páginas finas y 0 pares casi duplicados entre las indexables.

Los hubs no quedan dominados por páginas noindex: la portada en inglés no enlaza ninguna y la española 8 de 59. El índice de estados enlaza las 51 páginas de estado (es su función), pero su tabla tiene el dato de cada estado y se queda indexado.

## El interruptor

`apps/pay/src/seo/noindex.ts`, constante `NOINDEX_FAMILIES`. El head (`seo/head.ts`), el sitemap (`seo/sitemap.ts`, `pages/sitemap.xml.ts`), el contrato de crecimiento (`src/growth.ts`), `check:site:pay` y la suite e2e de pay leen de ahí. `check:site:pay` exige que cada página noindex diga `noindex, follow` y no esté en el sitemap, y que cada página restante sea indexable y esté en el sitemap.

## Grupo de control

Maestro Calc, Pool Figures, Lawn Figures y Bowl Figures, sin ningún cambio. Ninguno toca `apps/pay`, y el cambio no toca código compartido (`packages/site-kit` queda igual).

## Métricas

En Google Search Console de cada sitio:

1. Impresiones, clics y posición media diarios del sitio entero (los cinco sitios).
2. En Cuenta Horas, las mismas métricas por grupo de páginas: las 96 indexadas (filtro de página por URL) frente a las familias noindex (deberían bajar a cero a medida que Google las vuelve a rastrear).
3. Informe de indexación: páginas indexadas (hoy 851 en Cuenta Horas; debería bajar hacia ~96), "Excluida por la etiqueta noindex" (debería subir hacia 844) y "Descubierta: actualmente sin indexar" (hoy 106).
4. Estadísticas de rastreo: que Google siga rastreando el sitio (necesario para que vea los noindex).

## Cuándo leer

- Semanal, cada lunes, junto con la lectura del dashboard: progreso de la desindexación y si las páginas indexadas ganan impresiones.
- Primera lectura: lunes 2026-12-14 (Google tarda días o semanas en volver a rastrear 844 URLs).
- Lectura decisiva: 2 a 3 semanas después de que Google confirme el fin del próximo core update (status dashboard de Google Search). Hasta entonces no hay conclusión.

## Criterios

- **Éxito:** tras el próximo core update, las 96 páginas indexadas de Cuenta Horas recuperan impresiones (al menos 100 por día sostenidas durante una semana, o posición media de esas URLs en los primeros 20) mientras los cuatro sitios de control siguen cerca de cero. Entonces se aplica lo mismo a los otros sitios y las familias vuelven solo si se reescriben con contenido propio.
- **Fracaso:** Cuenta Horas sigue cerca de cero igual que los controles, o los controles se recuperan igual que Cuenta Horas. En ambos casos las páginas de plantilla no eran la causa (o no la única): se revierte y se investiga la hipótesis de portafolio (mismo dueño, misma plantilla, dominios jóvenes).
- **No concluyente:** no hay core update confirmado en 3 meses. Se mantiene el experimento y se sigue leyendo semanalmente.

Mientras dure: no crear nuevas familias de plantilla en Cuenta Horas y no tocar el SEO de los sitios de control.

## Cómo revertir

Un commit de una línea en `apps/pay/src/seo/noindex.ts`: `NOINDEX_FAMILIES` pasa a un `Set` vacío (todo vuelve al índice y al sitemap), o se quita solo la familia que se quiere devolver. Ajustar los conteos de `apps/pay/src/seo/noindex.test.ts` en el mismo commit. Después del deploy, reenviar el sitemap en Search Console.
