/**
 * AgroControle Pro Main Application
 */

class AgroApp {
    constructor() {
        this.api = window.AgroAPI;
        this.currentPage = 'dashboard';
        this.data = {};
        this.charts = {};
        this.settings = this.loadSettings();
        
        // Initialize
        this.init();
    }

    async init() {
        try {
            // Show loading
            this.showLoading();
            
            // Load user settings
            this.applySettings();
            
            // Test connection
            await this.testConnection();
            
            // Load initial data
            await this.loadInitialData();
            
            // Setup auto-refresh
            this.setupAutoRefresh();
            
            // Hide loading
            this.hideLoading();
            
        } catch (error) {
            console.error('App initialization error:', error);
            this.showError('Falha ao inicializar o sistema');
        }
    }

    async testConnection() {
        try {
            const response = await this.api.testConnection();
            
            if (!response.success) {
                throw new Error('API not responding');
            }
            
            console.log('API Connection successful:', response);
            return true;
            
        } catch (error) {
            console.error('Connection test failed:', error);
            
            // Try offline mode
            this.showWarning(
                'Modo offline ativado. ' +
                'Conecte-se à internet para recursos completos.'
            );
            
            return false;
        }
    }

    async loadInitialData() {
        try {
            // Load all data
            const response = await this.api.loadData();
            
            if (response.success) {
                this.data = response.dados;
                this.renderDashboard();
                this.updateQuickStats();
                this.updateLastUpdate();
            } else {
                throw new Error(response.error || 'Failed to load data');
            }
            
        } catch (error) {
            console.error('Error loading data:', error);
            this.showError('Erro ao carregar dados do sistema');
        }
    }

    async refreshData() {
        try {
            this.showLoading();
            
            // Clear cache and reload
            this.api.clearCache();
            await this.loadInitialData();
            
            this.showSuccess('Dados atualizados com sucesso!');
            
        } catch (error) {
            console.error('Refresh error:', error);
            this.showError('Erro ao atualizar dados');
        } finally {
            this.hideLoading();
        }
    }

    // Page navigation
    navigateTo(page) {
        this.currentPage = page;
        
        // Update active nav item
        document.querySelectorAll('.nav-link').forEach(link => {
            link.classList.remove('active');
        });
        
        const activeLink = document.querySelector(`[href="${page}.html"]`);
        if (activeLink) {
            activeLink.classList.add('active');
        }
        
        // Update breadcrumb
        this.updateBreadcrumb(page);
        
        // Load page content
        this.loadPageContent(page);
        
        // Update URL without reloading
        window.history.pushState({ page }, '', `${page}.html`);
    }

    loadPageContent(page) {
        const contentArea = document.getElementById('contentArea');
        
        switch(page) {
            case 'dashboard':
                this.renderDashboard();
                break;
            case 'areas':
                this.renderAreas();
                break;
            case 'estoque':
                this.renderEstoque();
                break;
            case 'vendas':
                this.renderVendas();
                break;
            case 'relatorios':
                this.renderRelatorios();
                break;
            default:
                contentArea.innerHTML = `
                    <div class="alert alert-info">
                        <h4>Página em desenvolvimento</h4>
                        <p>A página "${page}" está em construção.</p>
                    </div>
                `;
        }
    }

    // Dashboard rendering
    renderDashboard() {
        const content = `
            <!-- Alertas -->
            ${this.renderAlerts()}
            
            <!-- Métricas -->
            <div class="row mb-4">
                <div class="col-xl-3 col-md-6 mb-3">
                    <div class="stat-card">
                        <div class="icon" style="background: rgba(46, 125, 50, 0.1); color: var(--primary-color);">
                            <i class="bi bi-cash-stack"></i>
                        </div>
                        <div class="value text-success" id="metricSaldo">R$ 0,00</div>
                        <div class="label">Saldo Disponível</div>
                    </div>
                </div>
                
                <div class="col-xl-3 col-md-6 mb-3">
                    <div class="stat-card">
                        <div class="icon" style="background: rgba(56, 142, 60, 0.1); color: var(--success-color);">
                            <i class="bi bi-graph-up-arrow"></i>
                        </div>
                        <div class="value" id="metricRentabilidade">0.00%</div>
                        <div class="label">Rentabilidade</div>
                    </div>
                </div>
                
                <div class="col-xl-3 col-md-6 mb-3">
                    <div class="stat-card">
                        <div class="icon" style="background: rgba(255, 152, 0, 0.1); color: var(--warning-color);">
                            <i class="bi bi-geo-alt"></i>
                        </div>
                        <div class="value" id="metricAreas">0</div>
                        <div class="label">Áreas Ativas</div>
                    </div>
                </div>
                
                <div class="col-xl-3 col-md-6 mb-3">
                    <div class="stat-card">
                        <div class="icon" style="background: rgba(211, 47, 47, 0.1); color: var(--danger-color);">
                            <i class="bi bi-exclamation-triangle"></i>
                        </div>
                        <div class="value" id="metricAlertas">0</div>
                        <div class="label">Alertas Críticos</div>
                    </div>
                </div>
            </div>
            
            <!-- Gráficos -->
            <div class="row mb-4">
                <div class="col-lg-6 mb-3">
                    <div class="card">
                        <div class="card-header">
                            <h5 class="mb-0">Financeiro - Receitas vs Despesas</h5>
                        </div>
                        <div class="card-body">
                            <div class="chart-container">
                                <canvas id="chartFinanceiro"></canvas>
                            </div>
                        </div>
                    </div>
                </div>
                
                <div class="col-lg-6 mb-3">
                    <div class="card">
                        <div class="card-header">
                            <h5 class="mb-0">Status das Áreas</h5>
                        </div>
                        <div class="card-body">
                            <div class="chart-container">
                                <canvas id="chartAreas"></canvas>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            
            <!-- Áreas em Destaque -->
            <div class="card">
                <div class="card-header d-flex justify-content-between align-items-center">
                    <h5 class="mb-0">
                        <i class="bi bi-geo-alt text-success me-2"></i>
                        Áreas em Produção
                    </h5>
                    <button class="btn btn-sm btn-success" onclick="app.openModal('nova-area')">
                        <i class="bi bi-plus"></i> Nova Área
                    </button>
                </div>
                <div class="card-body" id="areasDestaque">
                    <!-- Áreas serão carregadas aqui -->
                </div>
            </div>
        `;
        
        document.getElementById('contentArea').innerHTML = content;
        
        // Update metrics
        this.updateDashboardMetrics();
        
        // Load areas
        this.loadAreasDestaque();
        
        // Initialize charts
        setTimeout(() => {
            this.initCharts();
        }, 500);
    }

    async updateDashboardMetrics() {
        try {
            const metrics = await this.api.getMetrics();
            
            if (metrics.success) {
                document.getElementById('metricSaldo').textContent = 
                    Formatter.formatCurrency(metrics.financeiro?.saldo || 0);
                
                document.getElementById('metricRentabilidade').textContent = 
                    `${(metrics.financeiro?.rentabilidade || 0)}%`;
                
                document.getElementById('metricAreas').textContent = 
                    metrics.areas?.ativas || 0;
                
                // Count critical alerts
                const alerts = await this.api.getAlerts();
                const criticalAlerts = alerts.success ? 
                    alerts.data.filter(a => a.nivel === 'CRÍTICO').length : 0;
                
                document.getElementById('metricAlertas').textContent = criticalAlerts;
            }
            
        } catch (error) {
            console.error('Error updating metrics:', error);
        }
    }

    async loadAreasDestaque() {
        try {
            const areas = await this.api.readRecords('Areas');
            
            if (areas && areas.length > 0) {
                const html = `
                    <div class="row">
                        ${areas.slice(0, 4).map(area => `
                            <div class="col-md-6 col-lg-3 mb-3">
                                <div class="card h-100 border-start border-${area.Status === 'Ativa' ? 'success' : 'warning'} border-4">
                                    <div class="card-body">
                                        <h6 class="card-title">${area.Nome || 'Sem nome'}</h6>
                                        <div class="d-flex justify-content-between mb-2">
                                            <small class="text-muted">Cultura:</small>
                                            <small class="fw-bold">${area.Cultura || '-'}</small>
                                        </div>
                                        <div class="d-flex justify-content-between mb-2">
                                            <small class="text-muted">Tamanho:</small>
                                            <small>${area.Tamanho || '0'} ${area.Unidade || ''}</small>
                                        </div>
                                        <div class="d-flex justify-content-between mb-3">
                                            <small class="text-muted">Status:</small>
                                            <span class="badge bg-${area.Status === 'Ativa' ? 'success' : 'secondary'}">
                                                ${area.Status || 'Indefinido'}
                                            </span>
                                        </div>
                                        <button class="btn btn-sm btn-outline-primary w-100" 
                                                onclick="app.openAreaDetails('${area.ID}')">
                                            Ver detalhes
                                        </button>
                                    </div>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                    
                    ${areas.length > 4 ? `
                        <div class="text-center mt-3">
                            <button class="btn btn-outline-primary" onclick="app.navigateTo('areas')">
                                Ver todas as ${areas.length} áreas
                            </button>
                        </div>
                    ` : ''}
                `;
                
                document.getElementById('areasDestaque').innerHTML = html;
            } else {
                document.getElementById('areasDestaque').innerHTML = `
                    <div class="text-center py-4">
                        <i class="bi bi-geo-alt fs-1 text-muted mb-3"></i>
                        <p class="text-muted">Nenhuma área cadastrada</p>
                        <button class="btn btn-success" onclick="app.openModal('nova-area')">
                            <i class="bi bi-plus"></i> Criar Primeira Área
                        </button>
                    </div>
                `;
            }
            
        } catch (error) {
            console.error('Error loading areas:', error);
        }
    }

    renderAlerts() {
        // This would be populated from API
        return `
            <div class="alert alert-warning alert-dismissible fade show mb-4" role="alert">
                <i class="bi bi-exclamation-triangle me-2"></i>
                <strong>Atenção!</strong> Você tem 3 alertas críticos que precisam de atenção.
                <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
            </div>
        `;
    }

    initCharts() {
        // Initialize Chart.js charts
        const financeiroCtx = document.getElementById('chartFinanceiro');
        const areasCtx = document.getElementById('chartAreas');
        
        if (financeiroCtx) {
            this.charts.financeiro = new Chart(financeiroCtx, {
                type: 'doughnut',
                data: {
                    labels: ['Receitas', 'Despesas'],
                    datasets: [{
                        data: [65000, 45000], // Example data
                        backgroundColor: ['#4CAF50', '#D32F2F'],
                        borderWidth: 1
                    }]
                },
                options: {
                    responsive: true,
                    plugins: {
                        legend: {
                            position: 'bottom'
                        }
                    }
                }
            });
        }
        
        if (areasCtx) {
            this.charts.areas = new Chart(areasCtx, {
                type: 'pie',
                data: {
                    labels: ['Ativas', 'Inativas'],
                    datasets: [{
                        data: [8, 2], // Example data
                        backgroundColor: ['#4CAF50', '#757575'],
                        borderWidth: 1
                    }]
                },
                options: {
                    responsive: true,
                    plugins: {
                        legend: {
                            position: 'bottom'
                        }
                    }
                }
            });
        }
    }

    // Other page render methods would go here...
    renderAreas() {
        document.getElementById('contentArea').innerHTML = `
            <div class="fade-in">
                <h3>Gestão de Áreas</h3>
                <p>Conteúdo das áreas será carregado aqui...</p>
            </div>
        `;
    }

    renderEstoque() {
        document.getElementById('contentArea').innerHTML = `
            <div class="fade-in">
                <h3>Gestão de Estoque</h3>
                <p>Conteúdo do estoque será carregado aqui...</p>
            </div>
        `;
    }

    renderVendas() {
        document.getElementById('contentArea').innerHTML = `
            <div class="fade-in">
                <h3>Gestão de Vendas</h3>
                <p>Conteúdo das vendas será carregado aqui...</p>
            </div>
        `;
    }

    renderRelatorios() {
        document.getElementById('contentArea').innerHTML = `
            <div class="fade-in">
                <h3>Relatórios</h3>
                <p>Conteúdo dos relatórios será carregado aqui...</p>
            </div>
        `;
    }

    // Modal methods
    openModal(type, data = null) {
        let title = '';
        let content = '';
        
        switch(type) {
            case 'nova-area':
                title = 'Nova Área';
                content = this.getAreaForm();
                break;
            case 'nova-venda':
                title = 'Nova Venda';
                content = this.getVendaForm();
                break;
            case 'configuracoes':
                title = 'Configurações';
                content = this.getSettingsForm();
                break;
            default:
                title = 'Informações';
                content = '<p>Modal não configurado.</p>';
        }
        
        document.getElementById('modalTitle').textContent = title;
        document.getElementById('modalBody').innerHTML = content;
        
        const modal = new bootstrap.Modal(document.getElementById('mainModal'));
        modal.show();
    }

    getAreaForm() {
        return `
            <form id="formArea" onsubmit="app.saveArea(event)">
                <div class="mb-3">
                    <label class="form-label">Nome da Área *</label>
                    <input type="text" class="form-control" name="nome" required>
                </div>
                
                <div class="row mb-3">
                    <div class="col-md-6">
                        <label class="form-label">Tamanho *</label>
                        <input type="number" class="form-control" name="tamanho" step="0.01" required>
                    </div>
                    <div class="col-md-6">
                        <label class="form-label">Unidade *</label>
                        <select class="form-select" name="unidade" required>
                            <option value="hectares">Hectares</option>
                            <option value="metros">Metros Quadrados</option>
                            <option value="alqueires">Alqueires</option>
                        </select>
                    </div>
                </div>
                
                <div class="mb-3">
                    <label class="form-label">Cultura *</label>
                    <input type="text" class="form-control" name="cultura" required>
                </div>
                
                <div class="mb-3">
                    <label class="form-label">Status *</label>
                    <select class="form-select" name="status" required>
                        <option value="Ativa">Ativa</option>
                        <option value="Inativa">Inativa</option>
                        <option value="Em Preparação">Em Preparação</option>
                    </select>
                </div>
                
                <div class="d-grid gap-2">
                    <button type="submit" class="btn btn-success">
                        <i class="bi bi-save me-2"></i> Salvar Área
                    </button>
                    <button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal">
                        Cancelar
                    </button>
                </div>
            </form>
        `;
    }

    async saveArea(event) {
        event.preventDefault();
        
        const formData = new FormData(event.target);
        const data = {
            nome: formData.get('nome'),
            tamanho: formData.get('tamanho'),
            unidade: formData.get('unidade'),
            cultura: formData.get('cultura'),
            status: formData.get('status')
        };
        
        try {
            this.showLoading();
            
            const response = await this.api.createRecord('Areas', Object.values(data));
            
            if (response.success) {
                this.showSuccess('Área criada com sucesso!');
                
                // Close modal
                const modal = bootstrap.Modal.getInstance(document.getElementById('mainModal'));
                modal.hide();
                
                // Refresh data
                await this.refreshData();
                
            } else {
                throw new Error(response.error || 'Erro ao salvar área');
            }
            
        } catch (error) {
            console.error('Error saving area:', error);
            this.showError('Erro ao salvar área: ' + error.message);
        } finally {
            this.hideLoading();
        }
    }

    // Utility methods
    showLoading() {
        document.getElementById('loading').style.display = 'flex';
    }

    hideLoading() {
        document.getElementById('loading').style.display = 'none';
    }

    showSuccess(message) {
        this.showAlert(message, 'success');
    }

    showError(message) {
        this.showAlert(message, 'danger');
    }

    showWarning(message) {
        this.showAlert(message, 'warning');
    }

    showInfo(message) {
        this.showAlert(message, 'info');
    }

    showAlert(message, type) {
        const alertHtml = `
            <div class="alert alert-${type} alert-dismissible fade show position-fixed top-0 end-0 m-3" 
                 style="z-index: 9999; min-width: 300px;" role="alert">
                ${message}
                <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
            </div>
        `;
        
        document.body.insertAdjacentHTML('beforeend', alertHtml);
        
        // Auto remove after 5 seconds
        setTimeout(() => {
            const alerts = document.querySelectorAll('.alert');
            alerts.forEach(alert => {
                if (alert.textContent.includes(message)) {
                    const bsAlert = new bootstrap.Alert(alert);
                    bsAlert.close();
                }
            });
        }, 5000);
    }

    updateQuickStats() {
        // Update sidebar quick stats
        const areasAtivas = this.data.areas?.filter(a => a.Status === 'Ativa').length || 0;
        const estoqueCritico = 2; // This would come from API
        const vendasPendentes = this.data.vendas?.filter(v => v.StatusPagamento === 'Pendente').length || 0;
        
        document.getElementById('quickAreas').textContent = areasAtivas;
        document.getElementById('quickEstoque').textContent = estoqueCritico;
        document.getElementById('quickVendas').textContent = vendasPendentes;
    }

    updateLastUpdate() {
        const now = new Date();
        document.getElementById('lastUpdate').textContent = 
            `Última atualização: ${now.toLocaleTimeString('pt-BR')}`;
    }

    updateBreadcrumb(page) {
        const pageTitles = {
            'dashboard': 'Dashboard',
            'areas': 'Áreas',
            'estoque': 'Estoque',
            'vendas': 'Vendas',
            'relatorios': 'Relatórios'
        };
        
        document.getElementById('pageTitle').textContent = pageTitles[page] || page;
        document.getElementById('currentPage').textContent = pageTitles[page] || page;
    }

    loadSettings() {
        const saved = localStorage.getItem(CONFIG.STORAGE.SETTINGS);
        if (saved) {
            return JSON.parse(saved);
        }
        return CONFIG.SETTINGS;
    }

    saveSettings() {
        localStorage.setItem(CONFIG.STORAGE.SETTINGS, JSON.stringify(this.settings));
    }

    applySettings() {
        // Apply theme
        if (this.settings.THEME === 'dark') {
            document.body.classList.add('dark-theme');
        }
        
        // Apply auto-refresh
        this.setupAutoRefresh();
    }

    setupAutoRefresh() {
        if (this.settings.AUTO_REFRESH) {
            if (this.refreshInterval) {
                clearInterval(this.refreshInterval);
            }
            
            this.refreshInterval = setInterval(() => {
                this.refreshData();
            }, this.settings.REFRESH_INTERVAL);
        }
    }

    logout() {
        if (confirm('Deseja sair do sistema?')) {
            localStorage.clear();
            window.location.href = 'index.html';
        }
    }
}

// Initialize app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.app = new AgroApp();
});