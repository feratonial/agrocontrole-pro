/**
 * AgroControle Pro API Client
 * Handles all communication with Google Apps Script backend
 */

class AgroAPI {
    constructor() {
        this.baseUrl = CONFIG.API.BASE_URL;
        this.cache = new Map();
        this.pendingRequests = new Map();
    }

    /**
     * Test API connection
     */
    async testConnection() {
        try {
            const response = await this._request('GET', CONFIG.API.ENDPOINTS.TEST);
            return response;
        } catch (error) {
            console.error('API Connection Error:', error);
            throw error;
        }
    }

    /**
     * Initialize system
     */
    async initializeSystem() {
        return this._request('POST', CONFIG.API.ENDPOINTS.INIT);
    }

    /**
     * Load all data
     */
    async loadData() {
        const cacheKey = 'all_data';
        const cached = this._getCache(cacheKey);
        
        if (cached && this._isCacheValid(cached)) {
            return cached.data;
        }

        try {
            const response = await this._request('GET', CONFIG.API.ENDPOINTS.DATA);
            this._setCache(cacheKey, response, 300000); // 5 minutes cache
            return response;
        } catch (error) {
            console.error('Error loading data:', error);
            throw error;
        }
    }

    /**
     * CRUD Operations
     */
    async createRecord(table, data) {
        const response = await this._request('POST', CONFIG.API.ENDPOINTS.CRUD, {
            action: 'create',
            table,
            data
        });
        
        // Invalidate cache
        this._invalidateCache('all_data');
        this._invalidateCache(`table_${table}`);
        
        return response;
    }

    async readRecords(table, filters = {}) {
        const cacheKey = `table_${table}_${JSON.stringify(filters)}`;
        const cached = this._getCache(cacheKey);
        
        if (cached && this._isCacheValid(cached)) {
            return cached.data;
        }

        const response = await this._request('POST', CONFIG.API.ENDPOINTS.CRUD, {
            action: 'read',
            table,
            filters
        });
        
        this._setCache(cacheKey, response, 60000); // 1 minute cache
        return response;
    }

    async updateRecord(table, id, data) {
        const response = await this._request('POST', CONFIG.API.ENDPOINTS.CRUD, {
            action: 'update',
            table,
            id,
            data
        });
        
        this._invalidateCache('all_data');
        this._invalidateCache(`table_${table}`);
        
        return response;
    }

    async deleteRecord(table, id) {
        const response = await this._request('POST', CONFIG.API.ENDPOINTS.CRUD, {
            action: 'delete',
            table,
            id
        });
        
        this._invalidateCache('all_data');
        this._invalidateCache(`table_${table}`);
        
        return response;
    }

    /**
     * Get metrics
     */
    async getMetrics() {
        const cacheKey = 'metrics';
        const cached = this._getCache(cacheKey);
        
        if (cached && this._isCacheValid(cached)) {
            return cached.data;
        }

        const response = await this._request('GET', CONFIG.API.ENDPOINTS.METRICS);
        this._setCache(cacheKey, response, 120000); // 2 minutes cache
        return response;
    }

    /**
     * Get alerts
     */
    async getAlerts() {
        const cacheKey = 'alerts';
        const cached = this._getCache(cacheKey);
        
        if (cached && this._isCacheValid(cached)) {
            return cached.data;
        }

        const response = await this._request('GET', CONFIG.API.ENDPOINTS.ALERTS);
        this._setCache(cacheKey, response, 60000); // 1 minute cache
        return response;
    }

    /**
     * Generate report
     */
    async generateReport(type, filters = {}) {
        return this._request('POST', CONFIG.API.ENDPOINTS.REPORT, {
            type,
            filters
        });
    }

    /**
     * Export data
     */
    async exportData(table, format = 'csv') {
        const response = await this._request('POST', CONFIG.API.ENDPOINTS.EXPORT, {
            table,
            format
        });
        
        return response;
    }

    /**
     * Specialized operations
     */
    async registerSale(data) {
        return this._request('POST', '/sale', data);
    }

    async registerStockMovement(data) {
        return this._request('POST', '/stock', data);
    }

    async settleSale(id, amount) {
        return this._request('POST', '/settle', { id, amount });
    }

    /**
     * Utility methods
     */
    async _request(method, endpoint, data = null) {
        const url = `${this.baseUrl}${endpoint}`;
        const requestId = Date.now();
        
        // Check for duplicate requests
        if (this.pendingRequests.has(endpoint)) {
            return this.pendingRequests.get(endpoint);
        }

        const options = {
            method,
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            },
            mode: 'cors'
        };

        if (data && method !== 'GET') {
            options.body = JSON.stringify(data);
        }

        try {
            const promise = fetch(url, options)
                .then(async response => {
                    if (!response.ok) {
                        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
                    }
                    
                    const contentType = response.headers.get('content-type');
                    if (contentType && contentType.includes('application/json')) {
                        return response.json();
                    }
                    
                    return response.text();
                })
                .finally(() => {
                    this.pendingRequests.delete(endpoint);
                });

            this.pendingRequests.set(endpoint, promise);
            return await promise;
            
        } catch (error) {
            console.error(`API Request Error (${method} ${endpoint}):`, error);
            
            // Fallback to local storage if offline
            if (error.message.includes('Network') || error.message.includes('Failed to fetch')) {
                return this._getOfflineData(endpoint, data);
            }
            
            throw error;
        }
    }

    _getCache(key) {
        const cached = localStorage.getItem(`cache_${key}`);
        if (cached) {
            return JSON.parse(cached);
        }
        
        return this.cache.get(key);
    }

    _setCache(key, data, ttl = 60000) {
        const cacheItem = {
            data,
            timestamp: Date.now(),
            ttl
        };
        
        // Store in memory
        this.cache.set(key, cacheItem);
        
        // Also store in localStorage for persistence
        try {
            localStorage.setItem(`cache_${key}`, JSON.stringify(cacheItem));
        } catch (e) {
            console.warn('LocalStorage cache failed:', e);
        }
    }

    _invalidateCache(keyPattern) {
        // Invalidate memory cache
        for (const key of this.cache.keys()) {
            if (key.includes(keyPattern)) {
                this.cache.delete(key);
            }
        }
        
        // Invalidate localStorage cache
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && key.includes(`cache_${keyPattern}`)) {
                localStorage.removeItem(key);
            }
        }
    }

    _isCacheValid(cacheItem) {
        return Date.now() - cacheItem.timestamp < cacheItem.ttl;
    }

    _getOfflineData(endpoint, data) {
        // Implement offline data retrieval from localStorage
        console.log('Offline mode activated');
        
        const offlineData = {
            success: false,
            offline: true,
            message: 'Modo offline ativado. Algumas funcionalidades podem estar limitadas.',
            data: null,
            timestamp: new Date().toISOString()
        };
        
        // Try to get cached data
        const cacheKey = `offline_${endpoint}`;
        const cached = localStorage.getItem(cacheKey);
        
        if (cached) {
            const parsed = JSON.parse(cached);
            return {
                ...offlineData,
                success: true,
                data: parsed,
                cached: true
            };
        }
        
        return offlineData;
    }

    // Clear all cache
    clearCache() {
        this.cache.clear();
        
        // Clear localStorage cache
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && key.startsWith('cache_')) {
                localStorage.removeItem(key);
            }
        }
    }
}

// Create global API instance
window.AgroAPI = new AgroAPI();