import { ExcelConnector } from './excelConnector';
import { CSVConnector } from './csvConnector';
import { SQLConnector } from './sqlConnector';
import { WordConnector } from './wordConnector';
import type { NormalizedData, SQLConnectionConfig } from './types';

export class DataConnectorFactory {
  static async loadFromFile(file: File): Promise<NormalizedData> {
    const extension = file.name.split('.').pop()?.toLowerCase();
    
    switch (extension) {
      case 'xlsx':
      case 'xls':
        const excelConnector = new ExcelConnector();
        return await excelConnector.loadFile(file);
      
      case 'csv':
        const csvConnector = new CSVConnector();
        return await csvConnector.loadFile(file);
      
      case 'docx':
      case 'doc':
        const wordConnector = new WordConnector();
        return await wordConnector.loadFile(file);
      
      default:
        throw new Error(`Unsupported file type: ${extension}`);
    }
  }

  static createSQLConnector(): SQLConnector {
    return new SQLConnector();
  }

  static async connectToSQL(config: SQLConnectionConfig): Promise<{ connector: SQLConnector; data: NormalizedData }> {
    const connector = new SQLConnector();
    const connected = await connector.connect(config);
    
    if (!connected) {
      throw new Error('Failed to connect to SQL database');
    }
    
    // Execute query or get table data
    const data = config.query 
      ? await connector.query({ query: config.query })
      : await connector.simulateQuery('SELECT * FROM table LIMIT 1000');
    
    return { connector, data };
  }
}

export * from './types';
export { ExcelConnector } from './excelConnector';
export { CSVConnector } from './csvConnector';
export { SQLConnector } from './sqlConnector';
export { WordConnector } from './wordConnector';
