import * as XLSX from 'xlsx';
import type { NormalizedData, Column } from './types';

export class ExcelConnector {
  private data: any[][] = [];
  private headers: string[] = [];

  async loadFile(file: File): Promise<NormalizedData> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      
      reader.onload = (e) => {
        try {
          const data = e.target?.result;
          const workbook = XLSX.read(data, { type: 'binary', cellDates: true });
          
          // Get first sheet
          const sheetName = workbook.SheetNames[0];
          const worksheet = workbook.Sheets[sheetName];
          
          // Convert to JSON with headers
          const jsonData = XLSX.utils.sheet_to_json(worksheet, { 
            header: 1,
            raw: false,
            dateNF: 'yyyy-mm-dd'
          });
          
          if (jsonData.length === 0) {
            reject(new Error('Empty Excel file'));
            return;
          }
          
          // First row as headers
          this.headers = (jsonData[0] as any[]).map((h: any) => String(h || '').trim());
          
          // Rest as data rows
          const dataRows = jsonData.slice(1) as any[][];
          
          // Convert to normalized format
          const rows = dataRows
            .filter(row => row.some(cell => cell !== null && cell !== undefined && cell !== ''))
            .map(row => {
              const obj: Record<string, any> = {};
              this.headers.forEach((header, idx) => {
                obj[header] = row[idx] !== undefined ? row[idx] : null;
              });
              return obj;
            });
          
          // Discover schema
          const columns = this.discoverSchema(rows);
          
          const normalizedData: NormalizedData = {
            columns,
            rows,
            metadata: {
              source: file.name,
              sourceType: 'excel',
              totalRows: rows.length,
              loadedAt: new Date()
            }
          };
          
          resolve(normalizedData);
        } catch (error) {
          reject(error);
        }
      };
      
      reader.onerror = () => reject(new Error('Failed to read Excel file'));
      reader.readAsBinaryString(file);
    });
  }

  private discoverSchema(rows: Record<string, any>[]): Column[] {
    if (rows.length === 0) return [];
    
    const columns: Column[] = [];
    const sampleSize = Math.min(100, rows.length);
    const sample = rows.slice(0, sampleSize);
    
    Object.keys(rows[0]).forEach(colName => {
      const values = sample.map(row => row[colName]).filter(v => v !== null && v !== undefined);
      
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
      const numericCount = values.filter(v => !isNaN(Number(v))).length;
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
    if (typeof value !== 'string') return false;
    
    const date = new Date(value);
    return !isNaN(date.getTime()) && (
      /^\d{4}-\d{2}-\d{2}/.test(value) ||
      /^\d{1,2}\/\d{1,2}\/\d{4}/.test(value) ||
      /^\d{1,2}-\d{1,2}-\d{4}/.test(value)
    );
  }
}
