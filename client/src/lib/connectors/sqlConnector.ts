import type { NormalizedData, DataConnector, SQLConnectionConfig } from './types';

export class SQLConnector implements DataConnector {
  private config: SQLConnectionConfig | null = null;
  private isConnected: boolean = false;

  async connect(config: SQLConnectionConfig): Promise<boolean> {
    this.config = config;
    
    try {
      // In a real implementation, this would connect to the backend API
      // which then connects to the SQL database
      const response = await fetch('/api/sql/connect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config)
      });
      
      if (!response.ok) {
        throw new Error('Failed to connect to SQL database');
      }
      
      this.isConnected = true;
      return true;
    } catch (error) {
      console.error('SQL connection error:', error);
      this.isConnected = false;
      return false;
    }
  }

  async testConnection(): Promise<boolean> {
    if (!this.config) return false;
    
    try {
      const response = await fetch('/api/sql/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(this.config)
      });
      
      return response.ok;
    } catch (error) {
      return false;
    }
  }

  async query(options: { query?: string; table?: string }): Promise<NormalizedData> {
    if (!this.isConnected || !this.config) {
      throw new Error('Not connected to SQL database');
    }
    
    try {
      const response = await fetch('/api/sql/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...this.config,
          query: options.query,
          table: options.table
        })
      });
      
      if (!response.ok) {
        throw new Error('Query execution failed');
      }
      
      const result = await response.json();
      
      return {
        columns: result.columns,
        rows: result.rows,
        metadata: {
          source: `${this.config.type}://${this.config.host}/${this.config.database}`,
          sourceType: 'sql',
          totalRows: result.rows.length,
          loadedAt: new Date()
        }
      };
    } catch (error) {
      console.error('SQL query error:', error);
      throw error;
    }
  }

  async disconnect(): Promise<void> {
    this.isConnected = false;
    this.config = null;
  }

  // Client-side simulation for demo purposes
  async simulateQuery(query: string): Promise<NormalizedData> {
    // This is a demo implementation
    // In production, this should go through the backend
    const mockData = {
      columns: [
        { name: 'id', type: 'number' as const, nullable: false },
        { name: 'name', type: 'string' as const, nullable: false },
        { name: 'revenue', type: 'number' as const, nullable: true },
        { name: 'created_at', type: 'date' as const, nullable: false }
      ],
      rows: [
        { id: 1, name: 'Product A', revenue: 15000, created_at: '2025-01-01' },
        { id: 2, name: 'Product B', revenue: 22000, created_at: '2025-01-02' },
        { id: 3, name: 'Product C', revenue: 18500, created_at: '2025-01-03' }
      ],
      metadata: {
        source: 'SQL Query',
        sourceType: 'sql' as const,
        totalRows: 3,
        loadedAt: new Date()
      }
    };
    
    return mockData;
  }
}
