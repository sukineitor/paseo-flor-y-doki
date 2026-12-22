# El paseo de Flor y Doki

Tarjeta navideña animada en 3D. Flor sale a pasear con su perrito Doki por un parque nevado, el cielo se oscurece, el árbol de Navidad se enciende con sus lucecitas musicales y en el cielo aparece "Feliz Navidad" entre nieve y fuegos artificiales.

## Cómo verla

Abre `index.html` en un navegador actualizado, con conexión a internet (Three.js y las tipografías se cargan desde una CDN). No hay que instalar ni compilar nada.

Para servirla en local:

```
python3 -m http.server 8000
```

Luego entra a `http://localhost:8000`.

## Cómo jugar

- Desliza para girar la vista y pellizca (o usa la rueda) para acercarte.
- Toca el cielo para lanzar cohetes, a Doki para que ladre y salte, a Flor para que salude y el árbol para cambiar las luces.

## Archivos

| Archivo | Contenido |
| --- | --- |
| `index.html` | Portada, botones y estilos |
| `figuras.js` | Modelos 3D de Flor y Doki |
| `parque.js` | Cielo, nieve, camino, árbol, luces, cohetes y letras |
| `sonido.js` | Villancicos y efectos, sintetizados en el navegador |
| `paseo.js` | Animación, cámara, tiempos e interacción |

La dedicatoria y los textos que salen durante el paseo están en la lista `CAP` de `paseo.js`.
