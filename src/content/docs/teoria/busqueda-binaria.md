---
title: Búsqueda binaria
description: Cómo encontrar un valor en una lista ordenada descartando la mitad en cada paso.
---

## La idea

Si una lista está **ordenada**, no hace falta revisarla elemento por elemento.
Mirás el del medio y te preguntás: ¿el valor que busco es mayor o menor?
Con esa respuesta descartás la mitad de la lista. Repetís hasta encontrarlo
o hasta que no quede nada por revisar.

## Paso a paso

1. Marcá el inicio (`izq`) y el final (`der`) de la parte que todavía puede contener el valor.
2. Calculá el medio: `medio = (izq + der) // 2`.
3. Si `lista[medio]` es el valor buscado, terminaste.
4. Si es menor, el valor solo puede estar a la derecha: `izq = medio + 1`.
5. Si es mayor, solo puede estar a la izquierda: `der = medio - 1`.
6. Si `izq` supera a `der`, el valor no está en la lista.

## En Python

```python
def busqueda_binaria(lista, objetivo):
    izq, der = 0, len(lista) - 1
    while izq <= der:
        medio = (izq + der) // 2
        if lista[medio] == objetivo:
            return medio          # posición donde está
        elif lista[medio] < objetivo:
            izq = medio + 1       # descartar la mitad izquierda
        else:
            der = medio - 1       # descartar la mitad derecha
    return -1                     # no está

print(busqueda_binaria([2, 5, 8, 12, 16, 23, 38], 23))  # 5
```

## ¿Por qué es rápida?

Cada paso parte la lista a la mitad. Con 1.000 elementos alcanzan unos
10 pasos; con un millón, unos 20. Por eso se dice que su complejidad es
**O(log n)**, frente a **O(n)** de la búsqueda lineal.

## Requisito clave

La lista **tiene que estar ordenada**. Si no lo está, el algoritmo puede
descartar justo la mitad donde estaba el valor.
