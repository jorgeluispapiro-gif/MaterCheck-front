# MaterCheck Frontend

## Descrição

Frontend acadêmico do MaterCheck, uma SPA simples em HTML, CSS e JavaScript puro para consumir a API Flask do projeto.

Nesta versão, a tela mostra uma mensagem de apoio, permite selecionar checklists oficiais ou personalizados, inicia uma execução, registra status e anotações por item, consulta execuções já preenchidas e atualiza métricas de progresso.

Também existem áreas simples para usuárias demonstrativas, criação de checklist personalizado e histórico de execuções.

## Tecnologias

- HTML
- CSS
- JavaScript
- Fetch API

## Como Usar

1. Rode a API do backend em:

```text
http://127.0.0.1:5000
```

2. Garanta que o banco foi criado e populado no backend:

```bash
python dados_iniciais.py
```

3. Abra o arquivo `index.html` diretamente no navegador.

## Observação Sobre Usuário Demonstrativo

Nesta versão acadêmica, o frontend inicia com:

```text
usuario_id = 1
checklist_id = 1
```

Também é possível criar uma usuária demonstrativa pela própria interface. O usuário 1 é mantido como usuário inicial de teste e não é removido pelo frontend.

Se o usuário 1 não existir, crie um usuário pelo Swagger do backend antes de usar o fluxo principal:

```text
http://127.0.0.1:5000/docs
```

## Rotas Consumidas

O frontend consome as principais rotas da API:

- `GET /api/mensagens/apoio`
- `GET /api/usuarios`
- `POST /api/usuarios`
- `DELETE /api/usuarios/<id>`
- `GET /api/checklists`
- `POST /api/checklists`
- `DELETE /api/checklists/<id>`
- `GET /api/checklists/<id>/itens`
- `GET /api/execucoes`
- `POST /api/execucoes`
- `DELETE /api/execucoes/<id>`
- `GET /api/execucoes/<id>/respostas`
- `POST /api/execucoes/<id>/respostas`
- `GET /api/execucoes/<id>/metricas`

## Limitações

Este frontend é uma primeira versão funcional para o MVP. Ele não implementa login, autenticação, gráficos ou controle real de acesso.
