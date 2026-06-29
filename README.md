# MaterCheck Frontend

## Descrição

Frontend acadêmico do MaterCheck, uma SPA simples em HTML, CSS e JavaScript puro para consumir a API Flask do projeto.

Nesta versão, a tela mostra uma mensagem de apoio, inicia o checklist oficial "Primeiros passos após descobrir a gravidez", permite registrar status e anotações por item e atualiza métricas de progresso.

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

Nesta versão acadêmica, o frontend utiliza:

```text
usuario_id = 1
checklist_id = 1
```

Se o usuário 1 não existir, crie um usuário pelo Swagger do backend antes de usar o frontend:

```text
http://127.0.0.1:5000/docs
```

## Limitações

Este frontend é uma primeira versão funcional para o MVP. Ele não implementa login, cadastro completo de usuário, exclusão, seleção de múltiplos checklists ou gráficos.
