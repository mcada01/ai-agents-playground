# Qué es RAG

RAG (Retrieval-Augmented Generation) es una técnica en la que, antes de pedirle una respuesta al modelo, se buscan fragmentos relevantes en una base de conocimiento propia y se le entregan como contexto.

Así el modelo puede responder sobre información privada o reciente que no aprendió durante su entrenamiento, y se reduce el riesgo de que invente datos.

## Embeddings y pgvector

Un embedding es un vector numérico que representa el significado de un texto. Textos con significado parecido quedan cerca en el espacio vectorial.

pgvector es una extensión de PostgreSQL que permite guardar esos vectores en una columna y buscar los más cercanos con operadores como la distancia coseno, usando índices como HNSW.
