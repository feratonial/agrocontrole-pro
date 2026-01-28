// Configuration file for AgroControle Pro

const CONFIG = {
    // API Configuration
    API: {
        // Your Google Apps Script Web App URL
        BASE_URL: 'https://script.google.com/macros/s/AKfycbx05GmIf9bMTaC_iy6rPEajcX_hKg8o5na6Kn481oqkCJinlsTp763ntqsUNClsj7az/exec',
        
        // Endpoints
        ENDPOINTS: {
            TEST: '/test',
            INIT: '/init',
            DATA: '/data',
            CRUD: '/crud',
            METRICS: '/metrics',
            ALERTS: '/alerts',
            REPORT: '/report',
            EXPORT: '/export'
        }
    },
    
    // App Configuration
    APP: {
        NAME: 'AgroControle Pro',
        VERSION: '3.0.0',
        AUTHOR: 'Sistema de Gestão Agrícola',
        COPYRIGHT: '© 2024 AgroControle Pro. Todos os direitos reservados.'
    },
    
    // Storage Keys
    STORAGE: {
        TOKEN: 'agro_token',
        USER: 'agro_user',
        SETTINGS: 'agro_settings',
        CACHE: 'agro_cache'
    },
    
    // Default Settings
    SETTINGS: {
        THEME: 'light',
        LANGUAGE: 'pt-BR',
        CURRENCY: 'BRL',
        DATE_FORMAT: 'dd/MM/yyyy',
        ITEMS_PER_PAGE: 20,
        AUTO_REFRESH: true,
        REFRESH_INTERVAL: 300000 // 5 minutes
    },
    
    // Chart Colors
    COLORS: {
        PRIMARY: '#2E7D32',
        SECONDARY: '#FF9800',
        SUCCESS: '#28a745',
        DANGER: '#dc3545',
        WARNING: '#ffc107',
        INFO: '#17a2b8',
        LIGHT: '#f8f9fa',
        DARK: '#343a40'
    },
    
    // Table Configuration
    TABLES: {
        FINANCEIRO: 'Financeiro',
        AREAS: 'Areas',
        INSUMOS: 'Insumos',
        VENDAS: 'Vendas',
        CLIENTES: 'Clientes',
        ATIVIDADES: 'Atividades',
        PRODUTOS: 'Produtos'
    }
};

// Formatter functions
const Formatter = {
    currency: new Intl.NumberFormat('pt-BR', {
        style: 'currency',
        currency: 'BRL'
    }),
    
    date: new Intl.DateTimeFormat('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
    }),
    
    number: new Intl.NumberFormat('pt-BR', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }),
    
    formatCurrency(value) {
        return this.currency.format(value || 0);
    },
    
    formatDate(date) {
        if (!date) return '--';
        return this.date.format(new Date(date));
    },
    
    formatNumber(value) {
        return this.number.format(value || 0);
    }
};

// Export configuration
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { CONFIG, Formatter };
}