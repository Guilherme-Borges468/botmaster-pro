# 🚀 Guia Completo: Upload do Projeto para GitHub

## 📋 **Passo 1: Preparar o Repositório no GitHub**

### **Criar Novo Repositório:**
1. Acesse: https://github.com
2. Clique em **"New repository"** (botão verde)
3. **Nome do repositório:** `botmaster-pro` ou `bot-captura-leads`
4. **Descrição:** "Sistema de Captura Automática 24h - SMS + WhatsApp para Afiliados"
5. **Visibilidade:** Público (para mostrar aos clientes)
6. ✅ **Marque:** "Add a README file"
7. ✅ **Marque:** "Add .gitignore" (Node)
8. Clique **"Create repository"**

---

## 💻 **Passo 2: Upload dos Arquivos (Método Fácil)**

### **Opção 1: Upload via Interface Web (Mais Fácil):**

1. **Abra o repositório** que acabou de criar
2. **Clique em "Add file"** > **"Upload files"**
3. **Arraste todos os arquivos** da pasta `boot/` para a área de upload:
   - `package.json`
   - `server.js`
   - `README.md`
   - Todos os arquivos da pasta `lib/`
   - `dashboard.html`
   - `sales-page.html`
   - `MARKETING.md`
   - `HOTMART_SETUP.md`
   - `FREE_HOSTING_GUIDE.md`
   - `TODO.md`

4. **Commit message:** "Initial commit - BotMaster Pro completo"
5. **Clique "Commit changes"**

### **Opção 2: Upload via Git (Mais Profissional):**

Se você tiver Git instalado no seu computador:

```bash
# Navegar para a pasta do projeto
cd Downloads/bot/boot

# Inicializar repositório Git
git init

# Adicionar todos os arquivos
git add .

# Primeiro commit
git commit -m "Initial commit - Sistema BotMaster Pro completo"

# Conectar com GitHub (substitua SEU-USUARIO)
git remote add origin https://github.com/SEU-USUARIO/botmaster-pro.git

# Enviar para GitHub
git push -u origin main
```

---

## 🔐 **Passo 3: Proteger Informações Sensíveis**

### **ANTES de fazer upload, edite estes arquivos:**

#### **1. Remover Chaves API do `server.js`:**
```javascript
// ANTES (não faça upload assim):
const SMS_API_URL = 'https://api.sms.com';
const SMS_API_TOKEN = 'sk-123456789';

// DEPOIS (faça upload assim):
const SMS_API_URL = process.env.SMS_API_URL;
const SMS_API_TOKEN = process.env.SMS_API_TOKEN;
```

#### **2. Criar arquivo `.env.example`:**
```
# Copie e renomeie para .env
SMS_API_URL=sua_api_url_aqui
SMS_API_TOKEN=seu_token_aqui
WHATSAPP_TOKEN=seu_whatsapp_token
WHATSAPP_PHONE_ID=seu_phone_id
PORT=8080
NODE_ENV=production
LOG_LEVEL=info
```

#### **3. Atualizar `.gitignore`:**
```
node_modules/
.env
logs/
*.log
data/leads.json
*.sqlite
*.db
```

---

## 📝 **Passo 4: Documentação para Clientes**

### **Atualizar README.md para Clientes:**

```markdown
# 🤖 BotMaster Pro - Sistema de Captura 24h

**Transforme leads em vendas automaticamente — sem tocar no celular.**

## ✅ Funcionalidades
- 📱 Monitoramento automático de respostas SMS
- 💬 Envio inteligente via WhatsApp
- 📊 Dashboard com analytics em tempo real
- 🔄 Follow-ups automáticos
- 📈 Relatórios de conversão

## 🚀 Instalação Rápida
1. Clone o repositório
2. `npm install`
3. Configure variáveis em `.env`
4. `npm start`

## 📞 Suporte
- Email: suporte@botmaster.com.br
- WhatsApp: (11) 99999-9999

## 💰 Preços
- **Plano Mensal:** R$ 497/mês
- **Plano Anual:** R$ 4.997/ano
- **Licença Vitalícia:** R$ 9.997

[Comprar Agora](https://botmaster.go.hotmart.com/)
```

---

## 🌐 **Passo 5: Configurar GitHub Pages (Opcional)**

Para hospedar a página de vendas gratuitamente:

1. **No repositório,** vá em **Settings** > **Pages**
2. **Source:** "Deploy from a branch"
3. **Branch:** "main"
4. **Folder:** "/ (root)"
5. **Salve**

**URL da página:** `https://SEU-USUARIO.github.io/botmaster-pro/`

---

## 🔧 **Passo 6: Configurar para Desenvolvimento**

### **Clonando em outro computador:**

```bash
# Clonar repositório
git clone https://github.com/SEU-USUARIO/botmaster-pro.git

# Entrar na pasta
cd botmaster-pro

# Instalar dependências
npm install

# Configurar .env
cp .env.example .env
# Edite o .env com suas chaves

# Rodar o sistema
npm start
```

---

## 📊 **Passo 7: Manutenção do Repositório**

### **Atualizações futuras:**
```bash
# Fazer mudanças
git add .
git commit -m "Descrição da mudança"
git push origin main
```

### **Branches para desenvolvimento:**
```bash
# Criar branch para nova feature
git checkout -b nova-feature

# Depois de testar, merge
git checkout main
git merge nova-feature
git push origin main
```

---

## 🛡️ **Segurança e Privacidade**

### **Informações que NUNCA devem ir para GitHub:**
- ❌ Chaves API reais
- ❌ Tokens de produção
- ❌ Senhas de banco de dados
- ❌ Dados reais de clientes
- ❌ Informações pessoais

### **Use sempre:**
- ✅ Variáveis de ambiente (`.env`)
- ✅ `.gitignore` configurado
- ✅ Branches separados para desenvolvimento

---

## 🎯 **Estrutura Final do Repositório**

```
botmaster-pro/
├── README.md                 # Documentação para clientes
├── package.json             # Dependências Node.js
├── server.js                # Servidor principal
├── dashboard.html           # Dashboard do sistema
├── sales-page.html          # Página de vendas
├── .env.example             # Exemplo de configuração
├── .gitignore              # Arquivos ignorados
├── lib/
│   ├── database.js         # SQLite database
│   ├── analytics.js        # Sistema de métricas
│   ├── smsClient.js        # Cliente SMS
│   ├── whatsappClient.js   # Cliente WhatsApp
│   ├── logger.js           # Sistema de logs
│   ├── config.js           # Configurações
│   └── followup.js         # Sistema de follow-up
├── data/
│   └── leads.json          # Dados de exemplo
├── logs/                   # Logs do sistema
├── MARKETING.md            # Estratégia de vendas
├── HOTMART_SETUP.md        # Guia Hotmart
├── FREE_HOSTING_GUIDE.md   # Hospedagem gratuita
└── TODO.md                 # Lista de tarefas
```

---

## 🚀 **Próximos Passos Após Upload**

1. ✅ **Testar clone** em outro computador
2. ✅ **Configurar variáveis** `.env`
3. ✅ **Rodar sistema** localmente
4. ✅ **Hospedar** em Railway/Render
5. ✅ **Conectar dashboard** com produção
6. ✅ **Atualizar página de vendas** com URL real

**Seu projeto estará seguro no GitHub e você poderá trabalhar de qualquer lugar!** 🎉

---

## ❓ **Dúvidas Frequentes**

**Posso deixar o repositório privado?**
- Sim, mas público ajuda na credibilidade com clientes

**Como faço backup automático?**
- Use GitHub Actions para backup diário

**Posso colaborar com outros devs?**
- Sim, convide como colaboradores no repositório

**E se eu perder acesso ao GitHub?**
- Tenha backup local dos arquivos importantes
