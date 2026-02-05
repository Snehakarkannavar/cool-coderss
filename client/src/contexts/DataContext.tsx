import { createContext, useContext, useState, ReactNode } from 'react';
import { DataConnectorFactory, type NormalizedData } from '@/lib/connectors';

interface Column {
  id: string;
  name: string;
  type: 'string' | 'number' | 'date';
}

interface DataContextType {
  data: any[];
  columns: Column[];
  fileName: string | null;
  sourceType: 'excel' | 'csv' | 'sql' | 'word' | 'mongodb' | null;
  setData: (data: any[]) => void;
  setColumns: (columns: Column[]) => void;
  setFileName: (name: string | null) => void;
  loadFromFile: (file: File) => Promise<void>;
  loadFromNormalizedData: (normalizedData: NormalizedData) => void;
  detectAndSetColumns: (data: any[]) => void;
}

const DataContext = createContext<DataContextType | undefined>(undefined);

function detectColumnType(values: any[]): 'string' | 'number' | 'date' {
  const sampleValues = values.slice(0, 100).filter(v => v !== null && v !== undefined && v !== '');
  if (sampleValues.length === 0) return 'string';
  
  const numericCount = sampleValues.filter(v => !isNaN(Number(v)) && v !== '').length;
  if (numericCount / sampleValues.length > 0.8) return 'number';
  
  const dateCount = sampleValues.filter(v => {
    const str = String(v);
    return /^\d{4}-\d{2}-\d{2}/.test(str) || 
           /^\d{1,2}\/\d{1,2}\/\d{4}/.test(str) ||
           /^\d{1,2}-\d{1,2}-\d{4}/.test(str);
  }).length;
  if (dateCount / sampleValues.length > 0.8) return 'date';
  
  return 'string';
}

export function DataProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<any[]>([]);
  const [columns, setColumns] = useState<Column[]>([]);
  const [fileName, setFileName] = useState<string | null>(null);
  const [sourceType, setSourceType] = useState<'excel' | 'csv' | 'sql' | 'word' | 'mongodb' | null>(null);

  const detectAndSetColumns = (loadedData: any[]) => {
    if (!loadedData || loadedData.length === 0) {
      setColumns([]);
      return;
    }

    const columnNames = Object.keys(loadedData[0] || {});
    const detectedColumns: Column[] = columnNames.map(colName => ({
      id: colName,
      name: colName,
      type: detectColumnType(loadedData.map(row => row[colName]))
    }));
    
    setColumns(detectedColumns);
  };

  const loadFromFile = async (file: File) => {
    try {
      const normalizedData = await DataConnectorFactory.loadFromFile(file);
      loadFromNormalizedData(normalizedData);
      setFileName(file.name);
    } catch (error) {
      console.error('Error loading file:', error);
      throw error;
    }
  };

  const loadFromNormalizedData = (normalizedData: NormalizedData) => {
    setData(normalizedData.rows);
    setSourceType(normalizedData.metadata?.sourceType || null);
    
    // Convert connector columns to our Column format
    const convertedColumns: Column[] = normalizedData.columns.map(col => ({
      id: col.name,
      name: col.name,
      type: col.type === 'boolean' ? 'string' : col.type
    }));
    
    setColumns(convertedColumns);
    
    if (normalizedData.metadata?.source) {
      setFileName(normalizedData.metadata.source);
    }
  };

  return (
    <DataContext.Provider value={{
      data,
      columns,
      fileName,
      sourceType,
      setData,
      setColumns,
      setFileName,
      loadFromFile,
      loadFromNormalizedData,
      detectAndSetColumns
    }}>
      {children}
    </DataContext.Provider>
  );
}

export function useData() {
  const context = useContext(DataContext);
  if (!context) {
    throw new Error('useData must be used within DataProvider');
  }
  return context;
}
