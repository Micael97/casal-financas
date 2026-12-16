# casal-financas — Conselheiro Financeiro (Micael & Adria)

Painel financeiro focado em eliminar dívidas (incluindo acordos do Serasa), controlar limites de gastos e alcançar a sobra mensal de **R$ 250/mês** para investir na conta conjunta do casal.

## Estrutura do Projeto (Subdividida para facilitar manutenção)

```text
casal-financas/
├── index.html          # Estrutura HTML das 4 abas e modais
├── css/
│   └── styles.css      # Estilos personalizados e animações
└── js/
    ├── finance.js      # Fórmulas: IOF Brasil 2026 (0,38% + 0,0082%/dia), juros compostos e projeção 12 meses
    ├── data.js         # Dados padrão de exemplo, localStorage e exportar/importar backup JSON
    ├── charts.js       # Gráficos (Chart.js): projeção de saldo/despesas e distribuição das saídas
    ├── ui.js           # Renderização das 4 abas (Saldo Casal, Despesas Casal, Compras Futuras, Negociações)
    └── app.js          # Eventos, filtros (Casal / Micael / Adria), formulários e simulador
```

## Como publicar no GitHub Pages

### Opção 1: Direto pelo site do GitHub
1. Crie um repositório público chamado `casal-financas` em [github.com/new](https://github.com/new).
2. Descompacte o `casal-financas.zip` no seu computador.
3. No repositório, clique em **uploading an existing file** e arraste **todos os arquivos e pastas** (`index.html`, `css/`, `js/`, `README.md`, `.gitignore`).
4. Clique em **Commit changes**.
5. Vá em **Settings** → **Pages** → em **Branch**, selecione `main` (`/ (root)`) e clique em **Save**.

### Opção 2: Pelo terminal (Git)
```bash
cd casal-financas
git init
git add .
git commit -m "Versão inicial do conselheiro financeiro do casal"
git branch -M main
git remote add origin https://github.com/SEU-USUARIO/casal-financas.git
git push -u origin main
```

## Sincronizando entre Micael e Adria
Os dados digitados ficam salvos no navegador de cada aparelho (`localStorage`), protegendo a privacidade mesmo em repositório público. Para atualizar o outro celular, clique em **Backup** no topo do painel, envie o arquivo `.json` pelo WhatsApp e clique em **Importar** no outro aparelho.
