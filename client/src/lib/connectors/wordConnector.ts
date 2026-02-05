import * as mammoth from 'mammoth';
import type { NormalizedData } from './types';

export class WordConnector {
  async loadFile(file: File): Promise<NormalizedData> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      
      reader.onload = async (e) => {
        try {
          const arrayBuffer = e.target?.result as ArrayBuffer;
          
          // Extract text from Word document
          const result = await mammoth.extractRawText({ arrayBuffer });
          const text = result.value;
          
          // Try to parse tables from the text
          const tables = this.extractTables(text);
          
          if (tables.length === 0) {
            // If no tables found, create a simple text-based data structure
            const lines = text.split('\n').filter(line => line.trim());
            const rows = lines.map((line, idx) => ({
              line_number: idx + 1,
              content: line.trim()
            }));
            
            const normalizedData: NormalizedData = {
              columns: [
                { name: 'line_number', type: 'number', nullable: false },
                { name: 'content', type: 'string', nullable: false }
              ],
              rows,
              metadata: {
                source: file.name,
                sourceType: 'word',
                totalRows: rows.length,
                loadedAt: new Date()
              }
            };
            
            resolve(normalizedData);
          } else {
            // Use the first table found
            resolve(tables[0]);
          }
        } catch (error) {
          reject(error);
        }
      };
      
      reader.onerror = () => reject(new Error('Failed to read Word file'));
      reader.readAsArrayBuffer(file);
    });
  }

  private extractTables(text: string): NormalizedData[] {
    const tables: NormalizedData[] = [];
    
    // Look for tab-separated or pipe-separated tables
    const lines = text.split('\n').filter(line => line.trim());
    
    // Try to detect table patterns
    const tableLines: string[][] = [];
    let currentTable: string[] = [];
    
    for (const line of lines) {
      // Check if line looks like a table row (has tabs or multiple pipes)
      if (line.includes('\t') || (line.match(/\|/g) || []).length > 2) {
        currentTable.push(line);
      } else if (currentTable.length > 0) {
        tableLines.push([...currentTable]);
        currentTable = [];
      }
    }
    
    if (currentTable.length > 0) {
      tableLines.push(currentTable);
    }
    
    // Process each detected table
    tableLines.forEach((tableText, idx) => {
      if (tableText.length < 2) return; // Need at least header + 1 row
      
      const delimiter = tableText[0].includes('\t') ? '\t' : '|';
      const headers = tableText[0]
        .split(delimiter)
        .map(h => h.trim())
        .filter(h => h);
      
      if (headers.length === 0) return;
      
      const rows = tableText.slice(1).map(row => {
        const values = row.split(delimiter).map(v => v.trim());
        const obj: Record<string, any> = {};
        headers.forEach((header, i) => {
          obj[header] = values[i] || null;
        });
        return obj;
      });
      
      // Discover schema
      const columns = headers.map(header => ({
        name: header,
        type: 'string' as const,
        nullable: true
      }));
      
      tables.push({
        columns,
        rows,
        metadata: {
          source: `Table ${idx + 1}`,
          sourceType: 'word',
          totalRows: rows.length,
          loadedAt: new Date()
        }
      });
    });
    
    return tables;
  }
}
