## La idea

Un **bucle** repite un bloque de código. En vez de escribir diez veces
`print("hola")`, le decís al programa "hacé esto diez veces" o "seguí
mientras se cumpla esta condición".

Python tiene dos bucles: `for` y `while`.

## `for`: cuando sabés cuántas veces

`for` recorre una secuencia de valores. Con `range` generás números:

```python
for i in range(1, 6):
    print(i)        # 1, 2, 3, 4, 5
```

`range(inicio, fin)` empieza en `inicio` y **termina antes de `fin`**.
Algunas variantes:

| Llamada | Valores |
|---|---|
| `range(5)` | 0, 1, 2, 3, 4 |
| `range(2, 5)` | 2, 3, 4 |
| `range(0, 10, 3)` | 0, 3, 6, 9 |
| `range(5, 0, -1)` | 5, 4, 3, 2, 1 |

## `while`: mientras se cumpla una condición

`while` repite mientras la condición sea verdadera. Sirve cuando no sabés
de antemano cuántas vueltas hacen falta:

```python
n = 100
while n > 1:
    n = n // 2
    print(n)        # 50, 25, 12, 6, 3, 1
```

Ojo: si la condición nunca se vuelve falsa, el bucle no termina nunca
(un **bucle infinito**). Siempre revisá que algo dentro del bucle acerque
la condición a ser falsa.

## El patrón del acumulador

Muchos bucles van juntando un resultado en una variable que arranca vacía
o en cero:

```python
total = 0
for i in range(1, 11):
    total += i      # lo mismo que total = total + i
print(total)        # 55
```

## Cortar antes: `break`

`break` sale del bucle en el momento:

```python
for i in range(1, 100):
    if i * i > 50:
        print("El primero es", i)   # El primero es 8
        break
```

## Lo mismo en otros lenguajes

En JavaScript y en C el `for` clásico tiene tres partes: inicio,
condición y paso.

```javascript
for (let i = 1; i <= 5; i++) {
  console.log(i);
}
```

```c
for (int i = 1; i <= 5; i++) {
    printf("%d\n", i);
}
```
