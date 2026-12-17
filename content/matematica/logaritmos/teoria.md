## La idea

El **logaritmo** responde una pregunta: ¿a qué número hay que elevar la
base para obtener cierto valor?

```text
log₂(8) = 3      porque 2³ = 8
log₁₀(1000) = 3  porque 10³ = 1000
log₂(1) = 0      porque 2⁰ = 1
```

En general: **log_b(x) = y significa lo mismo que b^y = x**. El logaritmo
es la operación inversa de la potencia, como la resta lo es de la suma.

## Otra forma de verlo: contar divisiones

log₂(x) también dice **cuántas veces podés dividir x por 2 hasta llegar a
1**:

```text
16 → 8 → 4 → 2 → 1     4 divisiones, y log₂(16) = 4
```

Si x no es una potencia de 2, el logaritmo no da entero: log₂(10) ≈ 3,32.
Con división entera (`//` en Python) contás las divisiones completas, que
son la parte entera del logaritmo:

```text
10 → 5 → 2 → 1         3 divisiones, y log₂(10) ≈ 3,32
```

## Crece muy despacio

Esta es la propiedad más útil en programación:

| x | log₂(x) aproximado |
|---|---|
| 1.000 | 10 |
| 1.000.000 | 20 |
| 1.000.000.000 | 30 |

Multiplicar x por mil apenas le suma 10 al logaritmo. Por eso un algoritmo
que en cada paso descarta la mitad de los datos termina rapidísimo: con mil
millones de elementos le alcanzan unos 30 pasos.

## Propiedades básicas

Para cualquier base válida (positiva y distinta de 1):

- log_b(1) = 0 y log_b(b) = 1.
- **Producto:** log_b(x · y) = log_b(x) + log_b(y).
- **Cociente:** log_b(x / y) = log_b(x) − log_b(y).
- **Potencia:** log_b(xⁿ) = n · log_b(x).

Solo existe el logaritmo de números **positivos**: no hay potencia de 2 que
dé 0 o un número negativo.

## En Python

El módulo `math` trae las funciones:

```python
import math

print(math.log2(8))        # 3.0
print(math.log10(1000))    # 3.0
print(math.log(81, 3))     # logaritmo en base 3 (da 4.0 o un valor muy cercano)
```

Los resultados son números con decimales (`float`), y pueden tener pequeños
errores de redondeo.
