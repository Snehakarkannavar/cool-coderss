import { useCallback, useState } from 'react';
import { Upload, FileSpreadsheet, X, Loader2, Database, FileText } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from './button';
import { SQLConnectionDialog } from '../sql-connection-dialog';
import { useData } from '@/contexts/DataContext';

interface FileUploaderProps {
  onDataLoaded: (data: any[], fileName: string) => void;
}

export function FileUploader({ onDataLoaded }: FileUploaderProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showSQLDialog, setShowSQLDialog] = useState(false);
  const { loadFromFile, loadFromNormalizedData } = useData();

  const processFile = async (file: File) => {
    setIsLoading(true);
    setError(null);

    try {
      await loadFromFile(file);
      setIsLoading(false);
    } catch (err: any) {
      setError(err.message || 'Failed to load file');
      setIsLoading(false);
    }
  };

  const handleSQLConnect = (data: any) => {
    loadFromNormalizedData(data);
    onDataLoaded(data.rows, data.metadata?.source || 'SQL Query');
  };

  const onDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const onDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      processFile(files[0]);
    }
  }, []);

  const onFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processFile(e.target.files[0]);
    }
  };

  return (
    <>
      <div className="space-y-4">
        <div 
          className={cn(
            "relative group cursor-pointer overflow-hidden rounded-2xl border-2 border-dashed transition-all duration-300 ease-out",
            isDragging 
              ? "border-primary bg-primary/5 scale-[1.01] shadow-lg" 
              : "border-border hover:border-primary/50 hover:bg-slate-50",
            isLoading && "pointer-events-none opacity-80"
          )}
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
          onDrop={onDrop}
        >
          <input
            type="file"
            className="absolute inset-0 opacity-0 cursor-pointer z-10"
            accept=".csv, .xls, .xlsx, .doc, .docx"
            onChange={onFileSelect}
            disabled={isLoading}
          />
          
          <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
            <div className={cn(
              "w-16 h-16 rounded-full flex items-center justify-center mb-4 transition-colors duration-300",
              isDragging ? "bg-primary text-white" : "bg-primary/10 text-primary"
            )}>
              {isLoading ? (
                <Loader2 className="w-8 h-8 animate-spin" />
              ) : (
                <Upload className="w-8 h-8" />
              )}
            </div>
            
            <h3 className="text-lg font-semibold mb-2 text-slate-900">
              {isLoading ? 'Processing file...' : isDragging ? 'Drop file here' : 'Upload data file'}
            </h3>
            
            <p className="text-sm text-slate-500 mb-4 max-w-sm">
              Drag and drop or click to browse
            </p>
            
            <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-slate-400">
              <div className="flex items-center gap-1 px-3 py-1 bg-slate-100 rounded-full">
                <FileSpreadsheet className="w-3 h-3" />
                <span>CSV</span>
              </div>
              <div className="flex items-center gap-1 px-3 py-1 bg-slate-100 rounded-full">
                <FileSpreadsheet className="w-3 h-3" />
                <span>Excel (.xlsx, .xls)</span>
              </div>
              <div className="flex items-center gap-1 px-3 py-1 bg-slate-100 rounded-full">
                <FileText className="w-3 h-3" />
                <span>Word (.docx)</span>
              </div>
            </div>
          </div>
          
          {error && (
            <div className="absolute bottom-0 left-0 right-0 bg-red-50 border-t border-red-200 px-4 py-2">
              <div className="flex items-center gap-2 text-red-600">
                <X className="w-4 h-4" />
                <span className="text-xs">{error}</span>
              </div>
            </div>
          )}
        </div>

        {/* SQL Connection Button */}
        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-background px-2 text-muted-foreground">Or connect to</span>
          </div>
        </div>

        <Button
          onClick={() => setShowSQLDialog(true)}
          variant="outline"
          className="w-full h-auto py-4 flex items-center justify-center gap-3 hover:bg-primary/5 hover:border-primary transition-colors"
        >
          <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
            <Database className="w-5 h-5 text-blue-600" />
          </div>
          <div className="text-left">
            <div className="font-semibold text-sm">SQL Database</div>
            <div className="text-xs text-muted-foreground">MySQL, PostgreSQL, SQL Server, Oracle</div>
          </div>
        </Button>
      </div>

      <SQLConnectionDialog
        open={showSQLDialog}
        onOpenChange={setShowSQLDialog}
        onConnect={handleSQLConnect}
      />
    </>
  );
}
