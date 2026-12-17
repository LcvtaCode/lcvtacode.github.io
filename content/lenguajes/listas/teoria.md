## La idea

Una **lista** guarda varios valores, uno detrás del otro, en una sola
variable:

```python
notas = [7, 9, 4, 10]
nombres = ["Ana", "Luis", "Sofi"]
vacia = []
```

## Índices: cada elemento tiene una posición

Las posiciones se cuentan **desde 0**. Con índices negativos contás desde
el final:

```python
notas = [7, 9, 4, 10]
print(notas[0])     # 7   (el primero)
print(notas[2])     # 4
print(notas[-1])    # 10  (el último)
print(len(notas))   # 4   (cantidad de elementos)
```

Pedir una posición que no existe (`notas[4]` en una lista de 4) da el error
`IndexError`. Las posiciones válidas van de `0` a `len(notas) - 1`.

## Cambiar una lista

Las listas se pueden modificar:

```python
notas[2] = 6        # reemplaza el 4 por un 6
notas.append(8)     # agrega al final: [7, 9, 6, 10, 8]
notas.pop()         # saca el último:  [7, 9, 6, 10]
```

## Porciones (slicing)

`lista[inicio:fin]` devuelve una lista nueva desde `inicio` hasta **antes
de** `fin`, igual que `range`:

```python
letras = ["a", "b", "c", "d", "e"]
print(letras[1:3])  # ['b', 'c']
print(letras[:2])   # ['a', 'b']
print(letras[3:])   # ['d', 'e']
```

## Recorrer una lista

Con `for` pasás por cada elemento. Si además necesitás la posición, usá
`range(len(...))`:

```python
for nombre in nombres:
    print("Hola,", nombre)

for i in range(len(nombres)):
    print(i, nombres[i])
```

Combinado con el patrón del acumulador, podés calcular cosas sobre toda la
lista:

```python
suma = 0
for nota in notas:
    suma += nota
print(suma / len(notas))   # promedio
```

## Listas ordenadas

`sorted(lista)` devuelve una copia ordenada de menor a mayor, y
`lista.sort()` ordena la misma lista. Algunos algoritmos, como la búsqueda
binaria, solo funcionan sobre listas ordenadas.

## Lo mismo en otros lenguajes

En JavaScript se llaman **arreglos** (arrays) y se usan casi igual:
`notas.length`, `notas.push(8)`. En C los arreglos tienen un tamaño fijo
que se decide al crearlos: `int notas[4] = {7, 9, 4, 10};`. Más abajo, en **Comparar
lenguajes**, ves los mismos programas en los tres lenguajes.
