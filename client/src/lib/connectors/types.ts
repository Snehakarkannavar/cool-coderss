// Universal data format - all connectors must output this
export interface Column {
  name: string;
  type: 'string' | 'number' | 'date' | 'boolean';
  nullable?: boolean;
  unique?: number; // percentage of unique values
  nullPercentage?: number;
  range?: {
    min?: number | Date;
    max?: number | Date;
  };
}

export interface NormalizedData {
  columns: Column[];
  rows: Record<string, any>[];
  metadata?: {
    source: string;
    sourceType: 'sql' | 'excel' | 'csv' | 'word' | 'mongodb';
    totalRows: number;
    loadedAt: Date;
  };
}

export interface DataConnector {
  connect(config: any): Promise<boolean>;
  query(options: any): Promise<NormalizedData>;
  disconnect(): Promise<void>;
  testConnection(): Promise<boolean>;
}

export interface SQLConnectionConfig {
  type: 'mysql' | 'postgresql' | 'sqlserver' | 'oracle';
  host: string;
  port: number;
  database: string;
  username: string;
  password: string;
  query?: string;
}
