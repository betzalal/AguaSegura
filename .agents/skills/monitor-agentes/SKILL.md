---
name: monitor-agentes
description: Modo de revision y monitoreo en tiempo real del avance de multiples subagentes en Antigravity. Usalo siempre que el usuario pida trabajar con multiples agentes para mostrar una tabla/tablero persistente del progreso de cada agente antes, durante y despues de su ejecucion, sin tener que recrear el sistema desde cero.
---

# Modo de Revisión de Avance de Agentes (`monitor-agentes`)

Este skill define el protocolo estándar y el tablero reutilizable para que **Antigravity** coordine, supervise y muestre al usuario el avance de múltiples subagentes trabajando en paralelo o en cadena.

##Uso
1. Antes de lanzar los agentes, inicializa o actualiza el artefacto `monitor_agentes.md` con las tareas y estados de cada agente.
2. En cada transición (inicio de agente, reporte de subagente, auditoría de código del coordinador), actualiza `monitor_agentes.md` para que el usuario vea el progreso exacto en tiempo real.
