## La idea

Un modelo de lenguaje no lee letras ni palabras: trabaja con **números**.
Antes de procesar un texto, lo corta en pedazos llamados **tokens** y
reemplaza cada uno por un número. Ese proceso es la **tokenización**.

```text
"el gato come"  →  ["el", "gato", "come"]  →  [1, 2, 3]
```

## El vocabulario

El **vocabulario** es la lista de todos los tokens que el modelo conoce.
El número de cada token es su posición en esa lista (su **id**):

```python
vocabulario = ["<desc>", "el", "gato", "come", "pescado"]
#                 0        1      2       3        4
```

¿Qué pasa con una palabra que no está en el vocabulario? Se reemplaza por
un token especial de "desconocido", acá `<desc>`, con id 0.

## Un tokenizador por palabras

La versión más simple corta el texto en los espacios con `split()` y busca
cada palabra en el vocabulario:

```python
def tokenizar(texto, vocabulario):
    ids = []
    for palabra in texto.split():
        if palabra in vocabulario:
            ids.append(vocabulario.index(palabra))
        else:
            ids.append(0)    # token desconocido
    return ids

print(tokenizar("el gato come pescado", vocabulario))   # [1, 2, 3, 4]
```

El camino inverso, de ids a texto, se llama **detokenizar**: buscás cada id
en el vocabulario y unís las palabras con `" ".join(...)`.

## Tres formas de cortar

| Por… | Ejemplo con "gatitos" | Ventaja | Problema |
|---|---|---|---|
| palabras | `gatitos` | pocos tokens por texto | el vocabulario es enorme y siempre falta alguna palabra |
| caracteres | `g a t i t o s` | vocabulario chico, nada es desconocido | los textos se vuelven larguísimos |
| subpalabras | `gat itos` | equilibrio entre las dos | hay que aprender cómo cortar |

Los modelos actuales usan **subpalabras**. Algoritmos como *Byte Pair
Encoding* (BPE) arrancan con caracteres y van uniendo los pares que más se
repiten en muchísimo texto, hasta armar un vocabulario de decenas de miles
de tokens. Las palabras comunes quedan como un solo token y las raras se
arman con varios pedazos.

## Por qué importa

- Los modelos tienen un límite de **contexto** que se mide en tokens, no en
  palabras ni en caracteres.
- Los servicios de IA suelen cobrar por token.
- Como los vocabularios se arman sobre todo con texto en inglés, un mismo
  mensaje en español suele ocupar más tokens que su traducción al inglés.
