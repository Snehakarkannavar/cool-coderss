import Papa from 'papaparse';
import type { NormalizedData, Column } from './types';

export class CSVConnector {
  async loadFile(file: File): Promise<NormalizedData> {
    return new Promise((resolve, reject) => {
      Papa.parse(file, {
        header: true,
        dynamicTyping: true,
        skipEmptyLines: true,
        complete: (results) => {
          try {
            if (results.errors.length > 0) {
              console.warn('CSV parsing warnings:', results.errors);
            }
            
            const rows = results.data as Record<string, any>[];
            
            if (rows.length === 0) {
              reject(new Error('Empty CSV file'));
              return;
            }
            
            // Discover schema
            const columns = this.discoverSchema(rows);
            
            const normalizedData: NormalizedData = {
              columns,
              rows,
              metadata: {
                source: file.name,
                sourceType: 'csv',
                totalRows: rows.length,
                loadedAt: new Date()
              }
            };
            
            resolve(normalizedData);
          } catch (error) {
            reject(error);
          }
        },
        error: (error) => {
          reject(error);
        }
      });
    });
  }

  private discoverSchema(rows: Record<string, any>[]): Column[] {
    if (rows.length === 0) return [];
    
    const columns: Column[] = [];
    const sampleSize = Math.min(100, rows.length);
    const sample = rows.slice(0, sampleSize);
    
    Object.keys(rows[0]).forEach(colName => {
      const values = sample.map(row => row[colName]).filter(v => v !== null && v !== undefined && v !== '');
      
      if (values.length === 0) {
        columns.push({
          name: colName,
          type: 'string',
          nullable: true,
          nullPercentage: 100
        });
        return;
      }
      
      // Detect type
      const numericCount = values.filter(v => typeof v === 'number' || !isNaN(Number(v))).length;
      const dateCount = values.filter(v => this.isDate(v)).length;
      
      let type: Column['type'] = 'string';
      let range: any = undefined;
      
      if (numericCount / values.length > 0.8) {
        type = 'number';
        const numValues = values.map(v => Number(v)).filter(v => !isNaN(v));
        range = {
          min: Math.min(...numValues),
          max: Math.max(...numValues)
        };
      } else if (dateCount / values.length > 0.8) {
        type = 'date';
        const dateValues = values.map(v => new Date(v)).filter(d => !isNaN(d.getTime()));
        if (dateValues.length > 0) {
          range = {
            min: new Date(Math.min(...dateValues.map(d => d.getTime()))),
            max: new Date(Math.max(...dateValues.map(d => d.getTime())))
          };
        }
      }
      
      // Calculate statistics
      const uniqueValues = new Set(values).size;
      const nullCount = sample.length - values.length;
      
      columns.push({
        name: colName,
        type,
        nullable: nullCount > 0,
        nullPercentage: (nullCount / sample.length) * 100,
        unique: (uniqueValues / values.length) * 100,
        range
      });
    });
    
    return columns;
  }

  private isDate(value: any): boolean {
    if (value instanceof Date) return true;
    if (typeof value !== 'string' && typeof value !== 'number') return false;
    
    const date = new Date(value);
    return !isNaN(date.getTime());
  }
}
